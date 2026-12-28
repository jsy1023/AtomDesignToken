// Non-production source classification shared by the refactor and
// slop scan walkers. Test/fixture/mock/snapshot/generated code and
// vendored third-party files are not screens built with the design
// system: `refactor --fix` rewriting them corrupts assertion strings
// and mutates third-party code, and the slop gate failing on a
// gradient that only exists in a fixture blocks landing for code
// that never ships. Rendered showcases (examples/, demo/, stories)
// stay scanned — they are visible screens. Callers pass the path
// relative to the explicitly named scan root, so naming `tests` (or
// a single file) as the target still scans it as requested.
const NON_PRODUCTION_DIRS = new Set([
  '__tests__',
  '__mocks__',
  '__fixtures__',
  '__snapshots__',
  '__generated__',
  'tests',
  'test',
  'e2e',
  'cypress',
  'mocks',
  'fixtures',
  'vendor',
  'third_party',
  'third-party',
  '.storybook',
  'storybook-static',
]);

const NON_PRODUCTION_FILE_RE =
  /^(?:setupTests|test-utils|testUtils)\.[^./]+$|\.(?:test|spec|e2e|cy|mock|fixture|min)\.[^./]+$|\.d\.ts$/i;

/** True when `relPath` (relative to the scan root) is non-production. */
export function isNonProductionScanPath(relPath: string): boolean {
  const segments = relPath.split(/[\\/]/).filter((segment) => segment && segment !== '.');
  if (segments.length === 0) return false;
  if (segments.slice(0, -1).some((segment) => NON_PRODUCTION_DIRS.has(segment))) return true;
  return NON_PRODUCTION_FILE_RE.test(segments[segments.length - 1]);
}
