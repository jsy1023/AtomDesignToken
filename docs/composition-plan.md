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

A bare root node (without `id`/`root`) is also accepted. Top-level request
keys are only `$schema`, `id`, `name`, `description`, `layout`,
`tokenRefs`, `root` (plus `title`, mapped to the plan name and reported;
setting both `title` and `name` is rejected) — unknown keys and
non-string/empty `$schema`/`id`/`name`/`title`/`description` are rejected
(`plan --fix` renames a uniquely-near typo key and reports removing the
rest) instead of being silently dropped by normalization. Node keys are
only `component`, `props`, `layout`, `tokenRefs`, `children`, `slots`
(plus `text`, mapped to `props.children`, and `componentId`, an alias for
`component`). A non-string `text`, `text` next to `props.children`, or a
`componentId` naming a different component is rejected instead of being
silently dropped (`plan --fix` removes the alias and reports it). The same
applies to the design-axis spellings: `type` next to a different
`componentType`, or `variable` next to a different `variant`, is rejected
(`conflicting-type`/`conflicting-variant`); a matching alias is normalized
to `componentType`/`variant` only. There is
no `style` key: styling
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
  `componentType`, `type`, `size`, `status`, `children`) and lowercase
  `data-*` hooks (`data-testid`, analytics) on any component —
  `data-atom-component` is reserved for the HTML emitter's marker.
  Exception: a custom component dropped into `components/ui` (auto-
  discovered by `sync`, no declared propsSpec) registers the prop
  signature read from its own source (`exactProps` in the manifest),
  so the common set is not assumed for it — a plan must use its real
  props, and omitting a required one (no `?`/default in the source)
  is rejected as `missing-required-prop` instead of generating a
  call that does not compile. Components that spread HTML attributes
  keep the common set.
  A node `id` is the anchor/label target codegen emits verbatim, so ids
  must be unique across the plan (`duplicate-id` otherwise, including
  the derived `<id>-message` field message element and the
  `<id>-options` token-select datalist; generated field/datalist ids
  skip ids the plan already claims). A form control's `name` is its
  submission key, so two controls in the same form may not share one
  (`duplicate-name` otherwise — `FormData.get` would return only the
  first value; a checkbox group, a `tags[]` array name, submit
  buttons, and the same name under different `form` props may share).
  Wrap fields and their submit button in a container/layout with
  `as: "form"` so the generated screen is a real form (submit/Enter
  and `required` validation work); a form nested inside another form
  is rejected (`nested-form` — browsers drop the inner element), and
  the duplicate-name scope is the enclosing form unless a control's
  own `form` prop names another one. A `submit`/`reset` button must
  belong to a form — nested in that wrapper, or associated through its
  `form` prop naming the form's `id`; otherwise it renders outside any
  `<form>` and clicking it does nothing (`orphan-submit-button`).
  A link card (`card` with `href`) renders an `<a>` around its
  children, so an interactive descendant — a button, form control,
  another link surface, or a widget with its own buttons — is rejected
  (`nested-interactive`): clicking it would navigate instead of acting.
  Plain content (text, a label badge) is fine, and a `disabled` link
  card drops its `href`, so its children may be interactive.
  A `required` control the user cannot reach or edit — `hidden`/`inert`
  on itself or an ancestor, or `readOnly` — must start satisfied
  (`defaultValue`/`defaultChecked`/`selected`); otherwise submission
  stays blocked on a field nobody can fill (`unfillable-required`).
  A `disabled` required control is rejected outright (disabled controls
  skip required validation and native values are not submitted, so the
  form would silently submit without the required value), as is a
  required choice control whose options are all `disabled:` or a
  required calendar whose whole `min`..`max` range is in
  `disabledDates`. `autoComplete` must be a known WHATWG autofill
  token (`email`, `one-time-code`, `section-* shipping street-address`,
  `mobile tel-national`, `username webauthn`, or a lone `on`/`off`);
  browsers ignore unknown tokens, so a typo would silently lose the
  declared autofill.
  Variant/type/
  status values must exist in the manifest; case-only differences are
  mapped and reported. `size` must be a value the component really
  takes (e.g. container `sm`–`2xl`/`full`, modal up to `2xl`,
  offcanvas `full`, most others `sm`/`md`/`lg`); a size on a component
  without a size prop is rejected instead of being silently dropped
  (`plan --fix` removes it). The same applies to the other axes:
  `status` is rejected on components with no registered statuses
  (`plan --fix` removes it too), and `variable` only exists on
  alert/badge/button/card/input/navbar/sheet/sidebar — everywhere else
  the design axis is `variant` (`plan --fix` renames it when `variant`
  is absent). `componentType`/`type` likewise only exist on
  alert/badge/button/card/chart/container/input/layout/offcanvas/sheet/
  sidebar/theme-switcher/toast/token-select/tree, and the generic
  placeholder values `default-type`/`outlined-type` are rejected
  everywhere (`plan --fix` removes them).
  `className` styling is rejected as off-system.
  Choice controls (select/combobox/radio/toggle-group/token-select) take their
  choices as one `options` string, `"ko:한국어, ja:일본어"` (a bare
  segment uses the label as its value, and a bare clock time such as
  `"10:00,11:00"` stays one choice per time instead of splitting at
  the colon — a labelled time keeps the whole clock as its value too
  (`"13:00:오후 1시,disabled:16:00:마감"`, so `defaultValue: "13:00"`
  names it); a comma inside a label is escaped, so a priced room
  choice is `"standard:스탠다드 ₩120\,000"` — the same `\,` escape
  works in `items`, chart `data`, tree `data`, and footer `columns`);
  malformed or duplicate values
  are rejected, and `plan --code` emits the real options array
  (token-select entries are token ids, `"--atom-color-primary:Primary"`,
  emitted as TokenOption objects in React and a native datalist in
  HTML/Vue). The
  same spelling carries `items` for accordion
  (`"edit:수정, delete:삭제"`, id:label), command-palette
  (`"settings:설정:/settings, theme:테마 전환"`, id:label with an
  optional href so page-jump commands are real links), bottom-nav and dropdown-menu
  (`"home:홈:/, search:검색:/search"`, id:label with an optional third
  href segment so tabs and account-menu items are real links; a
  bottom-nav label may carry an unread-count badge in brackets,
  `"alerts:알림[3]:/alerts"`, empty brackets rejected), stepper
  (`"cart:장바구니:/cart, pay:결제:/pay, done:완료"`, id:label with an
  optional href so done steps link back to earlier pages; slash children
  stay the label-only spelling) and
  breadcrumb (`"홈:/, 프로필"`,
  label:href). Tree takes `data` as comma-separated paths
  (`"src:/src > lib:/src/lib, README"`); a segment may carry
  `label:/href` so explorer/docs nodes are real links (the colon only
  starts an href when what follows looks like one, so labels like
  `"회의 12:30"` keep their meaning), and node ids stay label paths for
  `selectedId`. References must name a real, enabled entry:
  `selectedId` a node path in `data`, bottom-nav `active` an item id,
  and accordion `openIds` generated ids (1-based `"item-1"`..`"item-N"`,
  never `"item-0"`) naming enabled items — more than one only with
  `"mode": "multiple"`. A `disabled:` segment
  prefix (`"home:홈, disabled:search:검색"`) marks that item/option
  disabled everywhere except breadcrumb and token-select, which reject it. Tabs labels
  are slash-separated children (`"전체 / 진행 중 / disabled:완료"`); the
  same `disabled:` prefix marks a tab unavailable, generated code opens
  on the first enabled tab, and an all-disabled tablist is rejected.
  Labels must be distinct — `defaultValue` names a tab by its label, so
  a repeated label would open the first match ambiguously. A
  trailing bracket carries a tab href (`"프로필[/settings/profile] /
  보안[/settings/security]"`) so settings/account tabs are real links;
  an empty bracket is rejected and a disabled link tab drops its href.
  A slash inside a slash-separated label itself is escaped (`"입실\/퇴실 /
  예약"` for tabs, and the same in breadcrumb/stepper/bottom-nav
  children), so the label stays one entry instead of splitting in two. Calendar
  dates are real `YYYY-MM-DD` strings: `selected`, `min` and `max` name
  one day each and `disabledDates` is a comma list of unavailable days
  (`"2026-12-13,2026-12-14"`); an inverted range or a selected day the
  range/disabled list forbids is rejected. Table takes `columns`
  (`"이름, 상태, 가입일"`) and `rows` with `;` between rows
  (`"홍길동, 활성, 2026-01-01; 김영희, 대기, 2026-02-01"`), plus
  `caption`, `emptyText` (shown when `rows` is absent), `striped` and
  `hoverable`; a row whose cell count disagrees with `columns` is
  rejected. A comma or semicolon inside a cell is escaped (`"₩120\,000"`
  in a payment summary, `"메모\; 확인"`), so prices keep their thousand
  separators instead of splitting the cell. A `sort:` column prefix (`"이름, sort:가입일"`) makes that
  header a sort button, and `sort-asc:`/`sort-desc:` marks the sorted
  column (at most one — two directions are rejected). Separator takes `label` (horizontal only — label with
  `orientation: "vertical"` is rejected) and `orientation`
  (`horizontal`/`vertical`); skeleton takes `circle` plus numeric
  pixel `width`/`height`. Theme-switcher takes `defaultThemeId` and
  `label` (non-empty strings), `showModeBadge` (boolean) and
  `persistKey` (a storage-key string, or `false` to opt out of
  localStorage persistence); `allowInProduction` is not a plan prop —
  the floating editor stays local-only. Sidebar takes `width` and
  `collapsedWidth` as CSS length strings (`"20rem"`, `"4.5rem"`, or a
  token variable like `"var(--atom-container-sm)"`); a collapsed
  width wider than the expanded width (same unit) is rejected. Chart
  takes `strokeColor`, `fillColor` and `gridColor` as token variables
  only (`"var(--atom-color-primary)"`); raw hex or named colors are
  rejected so the theme stays in control. A `var(--atom-*)` value in
  either place must name a registered token of the right family
  (color for chart, length for sidebar) — a typo or wrong-family
  token is rejected instead of silently reverting; external
  (non-atom) variables stay legal.
  Numeric props must be numbers (`slider`
  `min`/`step`, `textarea` `rows`/`maxLength`, `input` `maxLength`
  included) and coherent together:
  `currentPage` within `totalPages` (default 5), progress `value`
  within `max` (default 100), slider `min` below `max` (defaults
  0/100) with `step` above 0, and stepper `current` within the step
  count (`current` equal to the count means every step is done).
  A growing comment field is `textarea` with `autoResize: true` and
  `maxRows` (whole number, at least the `rows` floor, default 2);
  `maxRows` alone implies auto-resize, so `autoResize: false` with
  `maxRows` is rejected. HTML/Vue output carries
  `data-auto-resize`/`data-max-rows` for the wiring step.
  An upload field is `input` with `inputType: "file"` plus `accept`
  (comma list of extensions/MIME types, e.g. `".json,application/json"`)
  and `multiple` (boolean); `accept`/`multiple` without the file type,
  and a preset `defaultValue` on a file input, are rejected. A preset
  `defaultValue` must also obey the field's own constraints —
  `minLength`/`maxLength`, `pattern` (itself a valid regex), and the
  `inputType` format/range (`number` within `min`/`max`/`step`, real
  `date`/`time`/`month`/`week` values, `email`/`url` shapes) — so a
  guest count preset past its cap cannot validate clean. Trailing
  field actions are `clearable` (one-click clear button on text-like
  inputs and `textarea`, and on
  `select`/`combobox`/`date-picker`/`rating`/`toggle-group`/`token-select`
  to return a filter to the empty state) and `passwordToggle` (show/hide on
  `inputType: "password"`); `passwordToggle` on a non-password type and
  `clearable` on a non-text-like input type (file, date, …) are rejected.
  Constraints must also apply to the declared type: `pattern`/
  `minLength`/`maxLength` only on text-like types
  (text/search/url/tel/email/password), numeric `min`/`max` only on
  `number` (a bounded date is `date-picker` with date-string bounds),
  and `step` only on number/date/time types — browsers ignore the
  rest, so the declared constraint would never happen.
  A navigation CTA is `button` with `href` (plus optional `target`/`rel`/`download` — `download: true` saves the linked file, a string sets the filename; `button`/`card`/`badge`/`avatar` all accept it and it requires `href`);
  it renders an anchor with button styling, `_blank` merges
  `noopener noreferrer`, and combining `href` with a submit/reset
  `buttonType`, `name`, `value`, or `form` — or `target`/`rel` without `href` —
  is rejected. A submit button distinguishes itself with the
  `name`/`value` pair (`"name": "action", "value": "draft"` submits
  `action=draft`, so 저장/임시저장 buttons differ server-side);
  `value` without `name` is rejected. A navigation card is `card` with `href` (plus optional
  `target`/`rel`/`disabled`); it renders an anchor with card styling
  instead of a dead surface, and `target`/`rel` without `href` is
  rejected the same way. A tag/topic chip is `badge` with `href` (plus
  optional `target`/`rel`/`disabled`); it renders an anchor with badge
  styling, `_blank` merges `noopener noreferrer`, a disabled badge drops
  its href, and `target`/`rel` without `href` is rejected the same way.
  A filter chip is `badge` with `removable: true` (plus optional
  `removeLabel`/`locale` naming the × button; React codegen emits an
  `onRemove` stub to wire to filter state, HTML emits the button beside
  the label — or beside the anchor when `href` is also set, never nested
  inside it); `removeLabel` without `removable` is rejected.
  A profile avatar is `avatar` with `href` (plus optional
  `target`/`rel`/`disabled`); it renders an anchor with avatar styling,
  `_blank` merges `noopener noreferrer`, a disabled avatar drops its
  href, and `target`/`rel` without `href` is rejected the same way.
  Link pagination is `pagination` with
  `pageHrefTemplate` (e.g. `"/posts?page={page}"`); prev/page/next
  render as real anchors (React `getPageHref`, HTML hrefs with the page
  number substituted, boundary prev/next as disabled href-less
  anchors), and a template without the `{page}` placeholder is
  rejected.
- **Tokens**: token-reference fields (`tokenRefs`, layout `*Token`) must
  hold known CSS variable ids. `var(--atom-space-4)` is mapped to
  `--atom-space-4`. Unknown or malformed refs are rejected.
- **Raw values are rejected**: hex/rgb/hsl colors, `16px`-style lengths,
  numeric layout values and arbitrary-value classes produce `raw-value`
  errors that name the token-reference field to use instead
  (e.g. `"gapToken": "--atom-space-4"`).
- Layout enums are `direction` (vertical/horizontal), `align`,
  `justify`; the only layout token keys are `gapToken`, `paddingToken`,
  `backgroundToken` and `radiusToken` (the ones generated screens can
  carry). Layout slots are value-typed: `gapToken`/`paddingToken`/
  `radiusToken` need a length token and `backgroundToken` a color
  token — a color token in `gapToken` is rejected
  (`layout-token-type-mismatch`) instead of validating and then being
  dropped by the browser and the Figma variable bind. Any other
  `*Token` key (e.g. `marginToken`) is rejected
  instead of being silently dropped; `plan --fix` removes it and
  reports the removal.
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
variables when they exist in the file. A node with `hidden: true`
arrives hidden (`visible = false` on the instance or its wrapper
frame), matching the generated code; `hidden: false` is the synced
default and needs no input.

## Code generation formats

`atomsystem plan --code <plan.json> [--format=react|html|vue] [--json]` (and
the MCP `generate_code_from_plan` tool's `format`) emits code only from a
validated plan. Plain output is the code itself (pipeable); `--json` wraps it
as one `{ok, format, code, warnings}` object, and an invalid plan reports
the structured validation report instead:

- `react` (default): JSX importing the registered components from
  `@/components/ui/*`, layout bound to `var(--atom-*)` token variables.
- `html`: pure semantic HTML with `.atom-*` classes and a
  `data-atom-component` attribute per node; link `css/atom-ui.css` for the
  token variables and component classes. Form controls are native elements
  with label/error wiring, so the markup works without JavaScript.
- `vue`: a Vue 3 single-file component (`<script setup>` + `<template>`)
  wrapping the same semantic markup.

No format can contain raw colors/spacing: validation rejects them and the
emitters only write token-variable references. A plan-level `layout`
(page background/padding/gap) wraps the root in an outermost element
carrying those token variables in every format, matching the frame the
Figma assembly wraps the root in.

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
npx atomsystem plan --check plan.json --homepage # force h1/footer landmark rules
npx atomsystem plan --fix plan.json              # safe mappings + unique did-you-mean fixes, writes fixed plan
npx atomsystem plan --fix plan.json --out=fixed.json --json
cat plan.json | npx atomsystem plan --check - --json   # '-' reads the plan from stdin (all modes; --fix then needs --out, --diff allows '-' on one side)
cat plan.json | npx atomsystem plan --fix - --out=- | npx atomsystem plan --check -   # '--out=-' writes only the fixed plan to stdout (summary on stderr; not with --json)
```

`--check` also runs the Anti-AI-Slop plan audit (`lib/services/slopAudit.ts`):
nested cards, monotone consecutive 3-card sections, badge spam, and cliche
copy; plans whose id/name say landing/homepage (or `--homepage`) must have
exactly one `heading as="h1"` and a `footer`. Slop errors fail the check
(exit `1`, `ok: false`, findings under `slopFindings`/`slop` in `--json`);
warnings are reported but pass, matching `check slop`.

Exit codes: `0` valid, `1` validation or slop errors (including invalid JSON),
`2` usage or unreadable plan/manifest. Errors are structured
`{ path, code, message, suggestion }` so the AI can fix and resubmit.

## Conversational pipeline (simulator)

The conversational loop — user prompt → AI plan → validate → safe
auto-fix → React code + Figma readiness — is regression-tested end to
end over scripted turns in `lib/services/conversationSimulator.ts`
(`tests/conversationSimulator.test.ts`). A turn that still fails after
auto-fix stops the conversation with structured errors for the AI to
resubmit; no code is generated from an invalid plan.
