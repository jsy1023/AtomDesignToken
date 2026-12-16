# AtomSystem Figma Plugin

Imports the project's design tokens and components into Figma from the local
AtomSystem Studio (`http://localhost:4000` or `http://localhost:3000`).

## Manifest-based idempotent sync

The studio UI fetches `atom.manifest.json` from `GET /api/studio/manifest`
and sends it with every token/component sync payload. The plugin then:

1. **Validates the contract before touching the file** — supported
   `schemaVersion` plus a recomputed `contentHash` (sha256 of the canonical
   manifest JSON, same algorithm as `lib/services/atomManifest.ts`). A
   hand-edited or stale manifest is rejected with an error.
2. **Identifies components by manifest id**, stored in pluginData
   (`atomManifestId`, fingerprint, content hash, scene hash) on each
   component set / component, and token ids on synced variables.
   Name mapping is explicit: the manifest's `Button` is the Figma set
   `AtomSystem / Button`. Existing unstamped sets matching that mapping are
   adopted (stamped) on first sync instead of duplicated.
3. **Re-import updates in place.** Same fingerprint + same captured scenes
   is a no-op (`unchanged`). A changed fingerprint or scene rebuilds variant
   internals on the existing component nodes, so the set, its variants, and
   instances pointing at them keep their identity. New variants are added
   to the existing set; a legacy single component grows into a variant set
   via `combineAsVariants`, keeping the original component.
4. **Never deletes.** Components, variants, or variables that disappear
   from the manifest/capture are reported in the plugin log and kept in the
   file, so existing instances keep working. Components not registered in
   the manifest are refused.

Without a manifest (older studio), sync falls back to planning from the
requested sets and still stamps identity, so the next manifest sync adopts
and updates those nodes instead of duplicating them.

The validation/planning core lives in `src/manifestSync.ts` (pure, no Figma
or Node APIs) and is covered by `tests/figmaManifestSync.test.ts` in the
repo root. `src/code.ts` is the thin Figma adapter.

A token *value* change (not just a binding rename) also plans an in-place
update: each manifest component carries a `tokenValueHash` over the resolved
SSOT values of its token refs, and the fingerprint includes it. The full
token -> CSS -> React -> template -> manifest -> Figma-plan chain is
measured for Button in `docs/button-vertical-slice.md` and
`tests/buttonVerticalSlice.test.ts`.

## Composition plan assembly (conversational design)

An AI conversation emits a structured, template-shaped design request;
`src/compositionPlan.ts` validates it against the manifest (registered
component ids/props/variants/token refs only — raw colors/spacing and
invented components are rejected with structured errors), dry-run plans
which synced set each node instantiates, and the `ASSEMBLE_COMPOSITION_PLAN`
message (`{ manifest, request }`) assembles it from synced component sets.
Missing components refuse atomically instead of drawing substitute layers.
See `docs/composition-plan.md` in the repo root; covered by
`tests/figmaCompositionPlan.test.ts`.

The plugin **Plan** tab drives this: paste a plan JSON (or load the
built-in example), press 검증하기 to dry-run validate against the pulled
manifest and see the report (errors with path/code/suggestion, mappings,
used components/tokens, missing synced components), and 조립하기 stays
disabled until validation passes and every used component is synced.
Editing the JSON after validation requires re-validating; assembly
re-validates in the sandbox, so refusal stays atomic.

### Known limits

- Existing-node lookup scans all pages, but new sets are created on the
  current page; an update keeps the node on its original page.
- Variant identity is matched by variant name (the Figma variant property
  string). Renaming a variant axis value in code looks like a new variant
  plus a retained old one, which is reported rather than deleted.
- Figma-side edits inside a synced component are overwritten by the next
  update sync; run the Drift tab check first to see divergence.

## Drift detection (read-only)

The **Drift** tab (`CHECK_DRIFT` message) compares the pulled manifest
against the pluginData stamps in the file and reports each registered
component/token as in-sync, code-changed, Figma-renamed/missing,
removed-from-manifest, never-synced, or unknown-stamp, with evidence and a
suggested reconciliation. It mutates nothing: Figma-side work is never
silently overwritten and removed items are never deleted. See
`docs/figma-drift.md`; core in `src/driftReport.ts`, tests in
`tests/figmaDriftReport.test.ts`.

## Manual verification in Figma

Automated tests cover the pure cores, but node identity, instances, slot
hosts, plan assembly, drift, and batch progress inside a real Figma file
still need a human pass. Follow the checklist in
[`docs/figma-manual-verification.md`](../../docs/figma-manual-verification.md)
on a copied/test file and record pass/fail per scenario.

## Develop

```bash
npm install
npm run build      # esbuild bundle to dist/code.js
npm run typecheck  # tsc --noEmit
```
