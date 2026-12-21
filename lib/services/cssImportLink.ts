import path from 'path';

/**
 * Whether a global CSS file really imports the project's `css/atom-ui.css`.
 *
 * A substring check (`content.includes('atom-ui.css')`) counted a
 * commented-out import, a comment mentioning the file, and an import of a
 * different `atom-ui.css` (e.g. `./atom-ui.css` next to the global file)
 * as linked, so init/doctor reported success while components rendered
 * unstyled. Only a real `@import` whose specifier resolves — relative to
 * the importing file — to `css/atom-ui.css` (or the package entry, which
 * the linker upgrades to the local file) counts.
 */

export const PACKAGE_ATOM_CSS_SPECIFIER = 'atomsystem/css/atom-ui.css';
export const LOCAL_ATOM_CSS_REL_PATH = 'css/atom-ui.css';

/** Blank out /* ... *\/ comments, preserving offsets and newlines. */
export function blankCssComments(content: string): string {
  return content.replace(/\/\*[\s\S]*?(?:\*\/|$)/g, (comment) =>
    comment.replace(/[^\n]/g, ' '),
  );
}

interface CssImport {
  specifier: string;
  /** Offset of the specifier inside the original content. */
  specifierIndex: number;
}

/**
 * End offset of the leading region where `@import` is valid CSS: only
 * `@charset`, empty `@layer` statements, and other `@import`s may precede
 * it. An `@import` after any style rule or at-rule block is invalid and
 * browsers/bundlers ignore it, so it must not count as a link — doctor
 * used to pass such a file and the linker skipped it, leaving components
 * unstyled. Comments are blanked first (offsets preserved).
 */
export function validCssImportPrefixEnd(content: string): number {
  const stripped = blankCssComments(content);
  let i = stripped.startsWith('\uFEFF') ? 1 : 0;
  let prefixEnd = i;
  for (;;) {
    while (i < stripped.length && /\s/.test(stripped[i])) i += 1;
    const head = /^@(charset|import|layer)\b/i.exec(stripped.slice(i));
    if (!head) return prefixEnd;
    // Scan the statement, respecting strings and parentheses, to its
    // terminating `;`. A `{` means a block (e.g. `@layer base { ... }`),
    // which ends the valid import region before it.
    let j = i + head[0].length;
    let depth = 0;
    let quote: string | null = null;
    let terminated = false;
    for (; j < stripped.length; j += 1) {
      const ch = stripped[j];
      if (quote) {
        if (ch === '\\') j += 1;
        else if (ch === quote) quote = null;
        continue;
      }
      if (ch === '"' || ch === "'") quote = ch;
      else if (ch === '(') depth += 1;
      else if (ch === ')') depth = Math.max(0, depth - 1);
      else if (depth === 0 && ch === ';') { terminated = true; break; }
      else if (depth === 0 && ch === '{') break;
    }
    if (!terminated && j < stripped.length) return prefixEnd;
    // A final statement without `;` at EOF still counts.
    i = terminated ? j + 1 : stripped.length;
    prefixEnd = i;
  }
}

function cssImports(content: string): CssImport[] {
  const stripped = blankCssComments(content);
  const prefixEnd = validCssImportPrefixEnd(content);
  const imports: CssImport[] = [];
  const pattern = /@import\s+(?:url\(\s*)?(['"])([^'"]+)\1\s*\)?/g;
  for (const match of stripped.matchAll(pattern)) {
    // Misplaced imports (after the first rule) are ignored by CSS
    // engines; only imports inside the valid prefix region are links.
    if ((match.index ?? 0) >= prefixEnd) continue;
    const specifier = match[2];
    imports.push({
      specifier,
      specifierIndex: (match.index ?? 0) + match[0].indexOf(specifier),
    });
  }
  return imports;
}

function resolvesToLocalAtomCss(specifier: string, fromRelPath: string): boolean {
  const clean = specifier.split(/[?#]/)[0];
  if (!clean.startsWith('./') && !clean.startsWith('../')) return false;
  const fromDir = path.posix.dirname(fromRelPath.split(path.sep).join('/'));
  const resolved = path.posix.normalize(path.posix.join(fromDir, clean));
  return resolved === LOCAL_ATOM_CSS_REL_PATH;
}

/** True when the file has a real @import of the local css/atom-ui.css. */
export function hasLocalAtomCssImport(content: string, fromRelPath: string): boolean {
  return cssImports(content).some((entry) =>
    resolvesToLocalAtomCss(entry.specifier, fromRelPath),
  );
}

/**
 * True when the file imports atom-ui.css at all: the local file, or the
 * package entry (styles apply, but from node_modules — the linker still
 * upgrades it so token edits in the project take effect).
 */
export function hasAtomCssImport(content: string, fromRelPath: string): boolean {
  return cssImports(content).some(
    (entry) =>
      entry.specifier === PACKAGE_ATOM_CSS_SPECIFIER ||
      resolvesToLocalAtomCss(entry.specifier, fromRelPath),
  );
}

/**
 * Rewrite real package-entry imports to the local relative path.
 * Commented-out imports are left untouched. Returns null when there is
 * no real package import to upgrade.
 */
export function upgradePackageAtomCssImport(
  content: string,
  relImportPath: string,
): string | null {
  const targets = cssImports(content).filter(
    (entry) => entry.specifier === PACKAGE_ATOM_CSS_SPECIFIER,
  );
  if (targets.length === 0) return null;
  let next = content;
  for (const target of [...targets].reverse()) {
    next =
      next.slice(0, target.specifierIndex) +
      relImportPath +
      next.slice(target.specifierIndex + target.specifier.length);
  }
  return next;
}
