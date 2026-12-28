/**
 * Non-component sibling modules copied into components/ui alongside the
 * components that import them. Pure data + name logic with no node
 * imports: componentDeps (bundled into the studio SPA) and
 * componentScaffold (node-only) both read this single source.
 */
export const UI_SUPPORT_MODULE_FILES = [
  'keyboardNav.ts',
  'formReset.ts',
  'fieldFocus.ts',
  'overlay.ts',
  'labels.ts',
  'dataAttrs.ts',
  'linkAttrs.ts',
];

const MODULE_FILE_RE = /\.(?:ts|tsx|mts|cts|js|jsx|mjs|cjs)$/i;

/** The reserved sibling file a component id would collide with, or null.
 * A component scaffolded as Overlay.tsx beside the overlay.ts support
 * module (or Index.tsx beside the index.ts barrel) is never what the
 * barrel's `export * from './Overlay'` resolves: extension probing
 * tries .ts before .tsx, case-insensitively on macOS/Windows, so the
 * support module is re-exported instead of the component while
 * submit/check/doctor all report success. The support module may not
 * be installed yet — a later `add modal` copies it in — so the id is
 * reserved whether or not the file exists today. */
export function reservedUiModuleFile(id: string): string | null {
  const pascalLower = (id || '')
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('')
    .toLowerCase();
  if (pascalLower === 'index') return 'index.ts';
  return (
    UI_SUPPORT_MODULE_FILES.find(
      (file) => file.replace(MODULE_FILE_RE, '').toLowerCase() === pascalLower
    ) ?? null
  );
}
