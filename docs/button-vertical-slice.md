# Button vertical slice — measured token propagation

Roadmap step 3. One component (Button), one token value change, measured
end to end so the chain can be repeated after any change:

```text
tokens/tokens.json (SSOT)
  palette.color.blue.500            #3182f6  (--atom-palette-blue-500)
  theme.semantic.primary            {palette.color.blue.500}
                                    (--atom-color-primary)
  components.button primary         background -> --atom-color-primary
        |
        v  compileTokensToCss (src/tokenCompiler.ts)
css/tokens.css
  --atom-palette-blue-500: #3182f6;
  --atom-color-primary: var(--atom-palette-blue-500);
        |
        v  React Button picks class `atom-btn-primary`
components/ui/Button.tsx  +  css/base/buttons.css
  .atom-btn-primary { background-color: var(--atom-color-primary, ...); }
  (component source contains no hardcoded color value)
        |
        v  composition by registered id + token refs
templates/dashboard.template.json
  { "component": "button", "props": { "variant": "primary", ... },
    "tokenRefs": ["--atom-color-primary", "--atom-radius-md"] }
        |
        v  buildAtomManifest (lib/services/atomManifest.ts)
atom.manifest.json
  components[button]: id, tokenBindings.primary.background,
  figma.componentSetName = "Button", tokenValueHash, contentHash
        |
        v  planManifestSync (packages/figma-plugin/src/manifestSync.ts)
Figma component set "AtomSystem / Button"
  same node identity -> in-place `update`, never a duplicate `create`
```

## What the automated proof asserts

`tests/buttonVerticalSlice.test.ts` copies the real SSOT/Button/template/CSS
into a temporary fixture, changes only `palette.color.blue.500` there
(repo design values are never modified), regenerates CSS + manifest, and
asserts every hop:

- compiled CSS carries the new palette value through the same semantic alias;
- React Button source has no hardcoded value and its primary class binds
  `var(--atom-color-primary)`;
- the dashboard template still validates and resolves its Button node
  through the manifest;
- manifest Button `id`, `tokenBindings`, and `sourceHash` are unchanged,
  while `tokenValueHash` and the manifest `contentHash` change; a component
  that does not reference the changed tokens keeps its `tokenValueHash`;
- the Figma sync planner classifies the previously synced Button node as
  `unchanged` against the baseline manifest and as an in-place `update`
  (same node id, zero creates) against the changed manifest.

Run it with:

```bash
npx vitest run tests/buttonVerticalSlice.test.ts
# or the whole suite:
npm test
```

## Gap found and fixed by this slice

Component fingerprints used to cover binding *names* only, so a token
*value* change left the Figma plan at `unchanged`. The manifest now records
a per-component `tokenValueHash` (sha256 over the resolved SSOT values of
the component's `tokenRefs`, following DTCG references), and the plugin
fingerprint includes it. This is an additive manifest field; older
manifests without it simply trigger one in-place update on next sync.

## Still needs manual confirmation in Figma

The planner and adapter logic are unit-tested, but the final hop runs inside
Figma and cannot be exercised from this repo's test suite:

1. Start the studio (`npx atomsystem studio`), open the plugin in a Figma
   file, import tokens + Button, and place an instance of
   `AtomSystem / Button`.
2. Change `palette.color.blue.500` in the studio, re-import, and confirm
   the plugin log reports Button as updated (not created), the set/variant
   nodes are the same, and the placed instance shows the new color without
   detaching.
