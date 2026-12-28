import fs from 'fs';
import path from 'path';
import { decodeAuthoredText } from '../packages/figma-plugin/src/strictJson';
import {
  blankCssComments,
  hasLocalAtomCssImport,
  upgradePackageAtomCssImport,
  validCssImportPrefixEnd,
} from '../lib/services/cssImportLink';

export const GLOBAL_CSS_CANDIDATES = [
  'app/globals.css',
  'src/app/globals.css',
  'app/global.css',
  'src/app/global.css',
  'src/index.css',
  'src/styles/globals.css',
  'styles/globals.css',
  'src/globals.css',
  'src/App.css',
  'app/layout.css',
];

export interface CssLinkResult {
  updatedFiles: string[];
  alreadyLinkedFiles: string[];
  foundCssFiles: string[];
}

function toPosixRelativeImport(fromFile: string, targetFile: string): string {
  const rel = path.relative(path.dirname(fromFile), targetFile).split(path.sep).join('/');
  return rel.startsWith('.') ? rel : `./${rel}`;
}

/**
 * Ensures the project's global CSS file(s) import the local `css/atom-ui.css`
 * generated/updated by AtomSystem Studio instead of `node_modules` or nothing.
 */
export function ensureLocalCssLinked(cwd: string): CssLinkResult {
  const localAtomCss = path.join(cwd, 'css', 'atom-ui.css');
  const updatedFiles: string[] = [];
  const alreadyLinkedFiles: string[] = [];
  const foundCssFiles: string[] = [];

  const isFile = (abs: string) => {
    try {
      return fs.statSync(abs).isFile();
    } catch {
      return false;
    }
  };
  if (!isFile(localAtomCss)) {
    return { updatedFiles, alreadyLinkedFiles, foundCssFiles };
  }

  for (const relCandidate of GLOBAL_CSS_CANDIDATES) {
    const absCssFile = path.join(cwd, relCandidate);
    // A directory at a candidate path is not a global CSS file; reading
    // it crashed doctor --fix (and init) with a raw EISDIR stack.
    if (!isFile(absCssFile)) continue;

    foundCssFiles.push(relCandidate);
    // Decode by BOM like authored JSON/instructions: a UTF-16 globals.css
    // (PowerShell 5.1 default) read as UTF-8 was written back as NUL
    // garbage while init/doctor reported the link as updated.
    const content = decodeAuthoredText(fs.readFileSync(absCssFile));
    const relImportPath = toPosixRelativeImport(absCssFile, localAtomCss);
    const importStatement = `@import "${relImportPath}";`;

    // 1. Upgrade a real package-level import (`atomsystem/css/atom-ui.css`)
    // to the local relative path. A commented-out import, a comment
    // mentioning the file, or an import of some other atom-ui.css is not
    // a link — treating it as one left components unstyled while init
    // and doctor reported success.
    const upgraded = upgradePackageAtomCssImport(content, relImportPath);
    if (upgraded !== null && upgraded !== content) {
      fs.writeFileSync(absCssFile, upgraded, 'utf-8');
      updatedFiles.push(relCandidate);
      continue;
    }

    // 2. Skip if the local css/atom-ui.css is really imported
    if (hasLocalAtomCssImport(content, relCandidate)) {
      alreadyLinkedFiles.push(relCandidate);
      continue;
    }

    // 3. Insert right after a valid `@import "tailwindcss";` if present,
    // else at the end of the valid import prefix (`@charset` / empty
    // `@layer` / other imports), else at top. Search the comment-blanked
    // copy (offsets preserved) so a commented-out tailwind line cannot
    // bury the inserted import inside the comment, and ignore a tailwind
    // import placed after the first rule — inserting after it would put
    // the new import in the same invalid position CSS engines ignore.
    const searchable = blankCssComments(content);
    const prefixEnd = validCssImportPrefixEnd(content);
    const tailwindImportMatch = searchable.match(/^@import\s+['"]tailwindcss['"]\s*;?[^\n]*\n?/m);
    let nextContent: string;
    if (
      tailwindImportMatch
      && tailwindImportMatch.index !== undefined
      && tailwindImportMatch.index < prefixEnd
    ) {
      const insertPos = tailwindImportMatch.index + tailwindImportMatch[0].length;
      const prefix = content.slice(0, insertPos);
      const suffix = content.slice(insertPos);
      const needsLeadingNewline = !prefix.endsWith('\n');
      nextContent = `${prefix}${needsLeadingNewline ? '\n' : ''}${importStatement}\n${suffix}`;
    } else if (prefixEnd > 0) {
      const prefix = content.slice(0, prefixEnd);
      const suffix = content.slice(prefixEnd);
      const needsLeadingNewline = !prefix.endsWith('\n');
      nextContent = `${prefix}${needsLeadingNewline ? '\n' : ''}${importStatement}\n${suffix.replace(/^\n/, '')}`;
    } else {
      nextContent = `${importStatement}\n${content}`;
    }

    fs.writeFileSync(absCssFile, nextContent, 'utf-8');
    updatedFiles.push(relCandidate);
  }

  return { updatedFiles, alreadyLinkedFiles, foundCssFiles };
}
