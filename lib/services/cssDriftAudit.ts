import { stripStudioDelimitedStyles, UNIVERSAL_COMPONENT_MARKER } from './cssBundleWriter';

export interface StaleGeneratedCss {
  file: 'css/atom-ui.css' | 'css/tokens.css';
  /** First custom property whose declaration differs, when one can be named. */
  variable: string | null;
  expected: string | null;
  actual: string | null;
}

const normalize = (css: string) => css.replace(/\r\n/g, '\n').trim();

/** The generated token section of a bundle: everything before the preserved component classes. */
function tokenSection(bundleCss: string): string {
  const stripped = stripStudioDelimitedStyles(normalize(bundleCss));
  const markerIdx = stripped.indexOf(UNIVERSAL_COMPONENT_MARKER);
  return normalize(markerIdx === -1 ? stripped : stripped.slice(0, markerIdx));
}

function declarations(css: string): Map<string, string> {
  const found = new Map<string, string>();
  for (const match of css.matchAll(/(--[\w-]+)\s*:\s*([^;{}]+);/g)) {
    // Later declarations win in CSS, so keep the last one per variable.
    found.set(match[1], match[2].trim());
  }
  return found;
}

function firstDifference(expectedCss: string, actualCss: string): Omit<StaleGeneratedCss, 'file'> {
  const expected = declarations(expectedCss);
  const actual = declarations(actualCss);
  for (const [variable, value] of expected) {
    if (actual.get(variable) !== value) {
      return { variable, expected: value, actual: actual.get(variable) ?? null };
    }
  }
  for (const [variable, value] of actual) {
    if (!expected.has(variable)) return { variable, expected: null, actual: value };
  }
  return { variable: null, expected: null, actual: null };
}

/**
 * Generated CSS that no longer matches the SSOT. Editing tokens/tokens.json
 * and regenerating the manifest + AI instructions used to leave `check`
 * green while css/atom-ui.css still carried the old values: the screen
 * never changed, and the Figma export (which reads the SSOT) silently
 * diverged from it. Only files that exist are audited — a project importing
 * the package CSS has no local bundle, and a missing bundle is doctor's
 * concern, not drift. The preserved component-class section and the studio
 * registered block are not generated from tokens, so they are ignored.
 */
export function findStaleGeneratedCss(
  compiledTokenCss: string,
  files: { atomUiCss?: string | null; tokensCss?: string | null },
): StaleGeneratedCss[] {
  const expected = normalize(stripStudioDelimitedStyles(compiledTokenCss));
  const stale: StaleGeneratedCss[] = [];
  if (files.atomUiCss != null && tokenSection(files.atomUiCss) !== expected) {
    stale.push({ file: 'css/atom-ui.css', ...firstDifference(expected, tokenSection(files.atomUiCss)) });
  }
  if (files.tokensCss != null && normalize(files.tokensCss) !== expected) {
    stale.push({ file: 'css/tokens.css', ...firstDifference(expected, normalize(files.tokensCss)) });
  }
  return stale;
}

export function formatStaleGeneratedCssLines(stale: StaleGeneratedCss[]): string[] {
  return stale.map((entry) => entry.variable
    ? `${entry.file}: ${entry.variable} is ${entry.actual ?? '(missing)'} but tokens/tokens.json compiles to ${entry.expected ?? '(removed)'}`
    : `${entry.file}: token section differs from tokens/tokens.json`);
}
