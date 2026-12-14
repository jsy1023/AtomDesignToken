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

### Known limits

- Existing-node lookup scans all pages, but new sets are created on the
  current page; an update keeps the node on its original page.
- Variant identity is matched by variant name (the Figma variant property
  string). Renaming a variant axis value in code looks like a new variant
  plus a retained old one, which is reported rather than deleted.
- Figma-side edits inside a synced component are overwritten by the next
  update sync; drift detection/reconciliation is a later roadmap step.

## Develop

```bash
npm install
npm run build      # esbuild bundle to dist/code.js
npm run typecheck  # tsc --noEmit
```
