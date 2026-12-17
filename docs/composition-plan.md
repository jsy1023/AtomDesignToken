# Composition plan — conversational design under registered rules

Roadmap step 4. The end goal is conversational design in Figma: the user
talks with AI, and the AI designs **only** with registered tokens,
components and templates — never freeform layers, invented components, or
hardcoded values. This slice is the contract that makes that enforceable.

```text
AI conversation
  -> structured design request (JSON, template-shaped)
  -> validateCompositionRequest (packages/figma-plugin/src/compositionPlan.ts)
       manifest schemaVersion + contentHash recomputed first
       every component id / prop / variant / type / status / token ref
       checked against atom.manifest.json; raw values rejected
  -> validated composition plan + validation report
  -> planCompositionAssembly (dry-run: which synced Figma set per node)
  -> plugin adapter instantiates synced component sets
       (ASSEMBLE_COMPOSITION_PLAN message in packages/figma-plugin/src/code.ts)
```

## Request format

The request is the template format (`templates/*.template.json`), so a
validated plan can be saved as a template unchanged, and an existing
template is already a valid request:

```json
{
  "id": "login-card",
  "name": "Login card",
  "layout": { "backgroundToken": "--atom-color-primary-subtle", "gapToken": "--atom-space-4" },
  "root": {
    "component": "container",
    "props": { "componentType": "boxed", "variant": "standard" },
    "layout": { "direction": "vertical", "gapToken": "--atom-space-4" },
    "children": [
      {
        "component": "card",
        "props": { "componentType": "outlined", "variant": "elevated" },
        "children": [
          { "component": "badge", "props": { "children": "Active", "variant": "success" } },
          { "component": "button",
            "props": { "children": "저장하기", "componentType": "solid", "size": "md", "variant": "primary" },
            "tokenRefs": ["--atom-color-primary"] }
        ]
      }
    ]
  }
}
```

A bare root node (without `id`/`root`) is also accepted. Node keys are
only `component`, `props`, `layout`, `tokenRefs`, `children`, `slots`
(plus `text`, mapped to `props.children`). There is no `style` key: styling
comes from variant/type/status props and token references.

## What the AI must emit — and what is rejected

- **Components**: manifest ids only (`button`, `card`, …). PascalCase,
  Figma set names (`Button`, `AtomSystem / Button`), typed forms
  (`dropdownMenu`, `button.tsx`, `bottomnav`) and the unambiguous
  synonyms `atomsystem add` also accepts (`dialog` → `modal`,
  `tag`/`chip` → `badge`, `dropdown` → `dropdown-menu`,
  `drawer` → `offcanvas`, `divider` → `separator`,
  `text-field` → `input`, `stack`/`grid` → `layout`; single table in
  `packages/figma-plugin/src/componentAliases.ts`) are mapped to the id
  and reported in `report.mappings` — the normalized plan always
  carries the registered id. Unknown components are rejected with
  `unknown-component` — the AI must pick a registered component or ask for
  a new one to be registered first (Component-First), never invent one.
- **Props**: registered props plus the common set (`variant`, `variable`,
  `componentType`, `type`, `size`, `status`, `children`). Variant/type/
  status values must exist in the manifest; case-only differences are
  mapped and reported. `className` styling is rejected as off-system.
  Choice controls (select/combobox/radio/toggle-group) take their
  choices as one `options` string, `"ko:한국어, ja:일본어"` (a bare
  segment uses the label as its value); malformed or duplicate values
  are rejected, and `plan --code` emits the real options array.
- **Tokens**: token-reference fields (`tokenRefs`, layout `*Token`) must
  hold known CSS variable ids. `var(--atom-space-4)` is mapped to
  `--atom-space-4`. Unknown or malformed refs are rejected.
- **Raw values are rejected**: hex/rgb/hsl colors, `16px`-style lengths,
  numeric layout values and arbitrary-value classes produce `raw-value`
  errors that name the token-reference field to use instead
  (e.g. `"gapToken": "--atom-space-4"`).
- Layout enums are `direction` (vertical/horizontal), `align`,
  `justify`; everything else in `layout` must be a `*Token` reference.
- Plans are capped at 200 nodes / 12 nesting levels.

Every rejection is a structured issue `{ path, code, message, suggestion }`
so the AI can repair its request and resubmit; `report.usedComponents`,
`report.usedTokens`, `report.nodeCount` and `report.mappings` summarize a
valid plan. A tampered or stale manifest is rejected before the request is
even looked at (same contentHash recomputation as component sync).

## Assembly semantics

`planCompositionAssembly` is a dry run: each plan node is matched to an
already-synced Figma component set/component by pluginData manifest id,
then by the explicit legacy name mapping. Nodes whose component has not
been synced yet are `missing-report`; the adapter then refuses atomically
(creates nothing) and names the components to sync first. Assembly never
draws a substitute layer for a missing component.

When every component is present, the adapter instantiates the synced set,
selecting the variant component whose name matches the plan's
variant/type/status/size (falling back to the default variant with a
warning), sets the first text node from `props.children`, and wraps nodes
that have children in an auto-layout frame (instances cannot host
arbitrary children) whose gap/padding bind to the plan's layout token
variables when they exist in the file.

## Plugin UI flow

The plugin's **Plan** tab is the entry point:

1. Pull from the local studio first (Sync tab) so the UI holds the current
   `atom.manifest.json` from `GET /api/studio/manifest`; the tab badge
   shows whether a manifest is loaded.
2. Paste a plan JSON (or press **예시 불러오기** for the built-in
   dashboard-like example, registered components/tokens only), then
   **검증하기**. The UI sends `VALIDATE_COMPOSITION_PLAN`
   (`{ manifest, requestText }`); the sandbox parses the JSON
   (`parseCompositionPlanJson`), validates against the manifest, and
   dry-run plans assembly against the components already synced in the
   file. Nothing is created.
3. The report area shows the formatted result
   (`formatCompositionReportLines`): errors with path/code/suggestion,
   applied mappings, used components/tokens, and components that still
   need syncing.
4. **조립하기** is enabled only when validation passes and nothing is
   missing (`compositionCanAssemble`), and editing the JSON after
   validation disables it again until re-validated. Assembly sends
   `ASSEMBLE_COMPOSITION_PLAN` with the same text; the adapter re-parses
   and re-validates, so refusal stays atomic even if the UI gate is
   bypassed. API callers may still send a parsed `request` object instead
   of `requestText`.

## Known limits / next slices
- Variant selection matches variant component names; exact variant-axis
  property setting (`setProperties`) needs captured scenes to carry axis
  names first.
- Slot metadata is in the manifest (`slots`, default slot on
  container-like components); plan/template validation rejects child
  nodes under leaf components and unknown slot names. Assembly places
  children into a `slot:<name>` host frame inside the synced instance
  when present, otherwise falls back to a wrapper frame with a warning.
  Component sync now emits those host frames: every registered slot gets
  an empty auto-layout `slot:<name>` frame inside each variant component
  (create, update, and unchanged-refresh paths; legacy spellings count as
  present and are never duplicated), and slot changes alter the sync
  fingerprint so existing components pick hosts up on re-sync.
- Real in-Figma assembly verification is still manual; the core and
  dry-run planner are unit-tested in `tests/figmaCompositionPlan.test.ts`.

## CLI check

The same validation runs outside Figma, so an AI or CI can check a design
request before it reaches the plugin:

```bash
npx atomsystem plan --check plan.json            # human-readable report
npx atomsystem plan --check plan.json --json     # structured report (errors/mappings/usedComponents/usedTokens)
npx atomsystem plan --check plan.json --manifest=path/to/atom.manifest.json
npx atomsystem plan --fix plan.json              # safe mappings + unique did-you-mean fixes, writes fixed plan
npx atomsystem plan --fix plan.json --out=fixed.json --json
```

Exit codes: `0` valid, `1` validation errors (including invalid JSON),
`2` usage or unreadable plan/manifest. Errors are structured
`{ path, code, message, suggestion }` so the AI can fix and resubmit.

## Conversational pipeline (simulator)

The conversational loop — user prompt → AI plan → validate → safe
auto-fix → React code + Figma readiness — is regression-tested end to
end over scripted turns in `lib/services/conversationSimulator.ts`
(`tests/conversationSimulator.test.ts`). A turn that still fails after
auto-fix stops the conversation with structured errors for the AI to
resubmit; no code is generated from an invalid plan.
