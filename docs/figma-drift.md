# Figma drift detection

The plugin's **Drift** tab compares the current `atom.manifest.json` with
the pluginData stamps the idempotent sync wrote into the Figma file
(component manifest id / fingerprint / contentHash / sceneHash / expected
variant names, variable token id). It is **read-only**: detection and a
structured report only.

The Figma-to-code round-trip direction is not confirmed, so reconciliation
is always an explicit choice. Nothing in this slice overwrites Figma-side
design work, deletes nodes/variables, or writes back to code.

## Statuses

| Status | Meaning | Suggested reconciliation |
| --- | --- | --- |
| `in-sync` | Stamp fingerprint (components) / manifest hash (variables) and name match | none |
| `code-changed` | Manifest fingerprint changed since the stamp — includes token *value* changes via `tokenValueHash` — or the captured scene hash moved; variables synced under an older manifest hash | re-sync from code, when explicitly run |
| `figma-renamed` | Set name diverges from the manifest name mapping, or variant names diverge (duplicates, or mismatch against known expected names) | rename back, or keep the Figma name — never auto-overwritten |
| `figma-missing` | Stamp record exists but the node is gone, or a set lost all its variants | re-sync to restore, or keep missing |
| `removed-from-manifest` | Stamped component id is no longer registered | keep as-is (instances keep working); delete manually only if wanted |
| `never-synced` | Registered component/token with no stamp in the file | first sync |
| `unknown-stamp` | Variable stamp token id not in the manifest (typo or foreign stamp) | inspect manually; never auto-deleted |

Figma-side divergence (`figma-renamed` / `figma-missing`) is reported
before code-side divergence for the same component, so user design work
surfaces first instead of being masked by a pending re-sync.

## Where it lives

- Pure core: `packages/figma-plugin/src/driftReport.ts`
  (`buildDriftReport`, `formatDriftReportLines`), covered by
  `tests/figmaDriftReport.test.ts`.
- Adapter: `CHECK_DRIFT` message in `packages/figma-plugin/src/code.ts`
  collects stamped component sets/components and variables from the
  document; the Drift tab in `src/ui.html` renders the report lines.

## Known limits

- Variant-name comparison is exact for nodes synced since the variant-names
  stamp landed: every sync (create / update / adopt / unchanged refresh)
  stamps the variant child names as they stand right after the sync
  (versioned, size-bounded JSON in pluginData), and drift compares the
  current children against that baseline. Retained legacy variants are part
  of the baseline, so they do not re-report as drift. Nodes synced before
  the stamp existed — or with a malformed/oversized stamp, which reads as
  absent — degrade to set-rename, duplicate-variant, and empty-set checks
  until their next sync backfills the stamp.
- A node deleted outright leaves no stamp to collect, so `figma-missing`
  for a fully deleted set is detected only when a stamp record is supplied
  (e.g. from instances) or the set survives without variants.
- Internal Figma edits inside a synced component (fills, layout) are not
  hashed yet; only identity, name, variants, and sync stamps are compared.
