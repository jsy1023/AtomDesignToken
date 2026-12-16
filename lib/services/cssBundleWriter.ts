import fs from 'fs';
import path from 'path';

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
      const content = fs.readFileSync(filePath, 'utf-8').trim();
      if (content) parts.push(content);
    }
  }

  if (parts.length === 0) return null;
  return `${UNIVERSAL_COMPONENT_MARKER}\n\n${parts.join('\n\n')}`;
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

  let universalSection: string | null = readModularBaseCss(cwd);
  if (!universalSection && !cleanTokens.includes(UNIVERSAL_COMPONENT_MARKER) && fs.existsSync(cssPath)) {
    const existingCss = fs.readFileSync(cssPath, 'utf-8');
    const splitIdx = existingCss.indexOf(UNIVERSAL_COMPONENT_MARKER);
    if (splitIdx !== -1) {
      universalSection = stripStudioDelimitedStyles(existingCss.slice(splitIdx)).trimEnd();
    }
  }

  let fullCss = universalSection ? `${cleanTokens}\n\n${universalSection}` : cleanTokens;
  // build:tokens and other callers that do not regenerate studio styles must
  // not erase the registered block already present in atom-ui.css. An
  // explicitly supplied block (including an empty string) wins, so studio
  // sync can still replace or clear it.
  const preservedBlock =
    options?.customStylesBlock === undefined && fs.existsSync(cssPath)
      ? extractStudioDelimitedStyles(fs.readFileSync(cssPath, 'utf-8'))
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
