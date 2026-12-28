import fs from 'fs';
import path from 'path';
import { decodeAuthoredText } from '../../packages/figma-plugin/src/strictJson';

export const UNIVERSAL_COMPONENT_MARKER = '/* === Universal Component Classes === */';
const STUDIO_CUSTOM_STYLES_START = '/* === Studio Registered Component Styles Start === */';
const STUDIO_CUSTOM_STYLES_END = '/* === Studio Registered Component Styles End === */';

const BASE_CSS_MODULES = ['layout.css', 'buttons.css', 'forms.css', 'surfaces.css'] as const;

export function extractStudioDelimitedStyles(css: string): string | null {
  const startIdx = css.indexOf(STUDIO_CUSTOM_STYLES_START);
  if (startIdx === -1) return null;
  const endIdx = css.indexOf(STUDIO_CUSTOM_STYLES_END, startIdx);
  if (endIdx === -1) return null;
  return css.slice(startIdx, endIdx + STUDIO_CUSTOM_STYLES_END.length);
}

export function stripStudioDelimitedStyles(css: string): string {
  const startIdx = css.indexOf(STUDIO_CUSTOM_STYLES_START);
  if (startIdx === -1) return css;
  const endIdx = css.indexOf(STUDIO_CUSTOM_STYLES_END, startIdx);
  if (endIdx === -1) return css;
  const before = css.slice(0, startIdx).trimEnd();
  const after = css.slice(endIdx + STUDIO_CUSTOM_STYLES_END.length).trimStart();
  return [before, after].filter(Boolean).join('\n\n');
}

/**
 * Reads modular base CSS files from `css/base/*.css` when present in `cwd`.
 */
export function readModularBaseCss(cwd: string): string | null {
  const baseDir = path.join(cwd, 'css', 'base');
  if (!fs.existsSync(baseDir) || !fs.statSync(baseDir).isDirectory()) {
    return null;
  }

  const parts: string[] = [];
  for (const file of BASE_CSS_MODULES) {
    const filePath = path.join(baseDir, file);
    if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
      const content = decodeAuthoredText(fs.readFileSync(filePath)).trim();
      if (content) parts.push(content);
    }
  }

  if (parts.length === 0) return null;
  return `${UNIVERSAL_COMPONENT_MARKER}\n\n${parts.join('\n\n')}`;
}

function parseBreakpointValues(css: string): Map<string, string> {
  const values = new Map<string, string>();
  for (const match of css.matchAll(/--atom-breakpoint-([\w-]+):\s*([^;]+);/g)) {
    if (!values.has(match[1])) values.set(match[1], match[2].trim());
  }
  return values;
}

/**
 * CSS variables are invalid inside @media conditions, so css/base authors
 * breakpoint widths as `var(--atom-breakpoint-*)` and the bundle writer
 * substitutes the compiled token value. A preserved consumer bundle (no
 * css/base) already carries literal widths: when a breakpoint token value
 * changes, widths equal to the previous token value are re-templated to the
 * new one, so studio edits actually move the responsive breakpoints.
 * Widths that never were a breakpoint value are left untouched.
 */
export function applyBreakpointMediaValues(
  universalSection: string,
  compiledTokenCss: string,
  previousBundleCss?: string | null,
): string {
  const next = parseBreakpointValues(compiledTokenCss);
  if (next.size === 0) return universalSection;

  const renames = new Map<string, string>();
  if (previousBundleCss) {
    const previous = parseBreakpointValues(previousBundleCss);
    const previousCounts = new Map<string, number>();
    for (const value of previous.values()) {
      previousCounts.set(value, (previousCounts.get(value) ?? 0) + 1);
    }
    for (const [name, oldValue] of previous) {
      const newValue = next.get(name);
      if (newValue && newValue !== oldValue && previousCounts.get(oldValue) === 1) {
        renames.set(oldValue, newValue);
      }
    }
  }

  return universalSection
    .split('\n')
    .map((line) => {
      const braceIdx = line.indexOf('{');
      const prelude = braceIdx === -1 ? line : line.slice(0, braceIdx);
      if (!prelude.includes('@media')) return line;
      const rest = braceIdx === -1 ? '' : line.slice(braceIdx);
      const replaced = prelude
        .replace(/var\(--atom-breakpoint-([\w-]+)\)/g, (whole, name: string) =>
          next.get(name) ?? whole,
        )
        .replace(
          /(\((?:min|max)-width:\s*)(\d+(?:\.\d+)?[a-z%]+)(\))/g,
          (whole, open: string, value: string, close: string) =>
            renames.has(value) ? `${open}${renames.get(value)}${close}` : whole,
        );
      return replaced + rest;
    })
    .join('\n');
}

/**
 * Writes pure token CSS (`css/tokens.css`) and bundled `css/atom-ui.css`
 * (combining tokens + modular `css/base/*.css` or preserved Universal Component Classes + studio custom styles).
 */
export function writeBundledCssAssets(
  cwd: string,
  compiledTokenCss: string,
  options?: { customStylesBlock?: string }
): { cssPath: string; tokensCssPath: string; fullCss: string } {
  const cssDir = path.join(cwd, 'css');
  if (!fs.existsSync(cssDir)) {
    fs.mkdirSync(cssDir, { recursive: true });
  }

  const tokensCssPath = path.join(cssDir, 'tokens.css');
  const cssPath = path.join(cssDir, 'atom-ui.css');
  const cleanTokens = stripStudioDelimitedStyles(compiledTokenCss).trimEnd();

  fs.writeFileSync(tokensCssPath, `${cleanTokens}\n`, 'utf-8');

  const previousBundleCss = fs.existsSync(cssPath)
    ? decodeAuthoredText(fs.readFileSync(cssPath))
    : null;
  let universalSection: string | null = readModularBaseCss(cwd);
  if (!universalSection && !cleanTokens.includes(UNIVERSAL_COMPONENT_MARKER) && previousBundleCss) {
    const splitIdx = previousBundleCss.indexOf(UNIVERSAL_COMPONENT_MARKER);
    if (splitIdx !== -1) {
      universalSection = stripStudioDelimitedStyles(previousBundleCss.slice(splitIdx)).trimEnd();
    }
  }
  if (universalSection) {
    universalSection = applyBreakpointMediaValues(
      universalSection,
      cleanTokens,
      previousBundleCss,
    );
  }

  let fullCss = universalSection ? `${cleanTokens}\n\n${universalSection}` : cleanTokens;
  // build:tokens and other callers that do not regenerate studio styles must
  // not erase the registered block already present in atom-ui.css. An
  // explicitly supplied block (including an empty string) wins, so studio
  // sync can still replace or clear it.
  const preservedBlock =
    options?.customStylesBlock === undefined && fs.existsSync(cssPath)
      ? extractStudioDelimitedStyles(decodeAuthoredText(fs.readFileSync(cssPath)))
      : null;
  const customBlock = (options?.customStylesBlock ?? preservedBlock ?? '').trim();
  if (customBlock) {
    fullCss = `${fullCss.trimEnd()}\n\n${customBlock}\n`;
  } else {
    fullCss = `${fullCss.trimEnd()}\n`;
  }

  fs.writeFileSync(cssPath, fullCss, 'utf-8');
  return { cssPath, tokensCssPath, fullCss };
}
