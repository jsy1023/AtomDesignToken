// Shared component-name aliases: the single table every surface that
// accepts a component name from a person or an AI resolves through —
// `atomsystem add`, composition-plan validation (`plan --check/--fix/
// --code/--figma`, studio plan tab, Figma plugin Plan tab).
//
// These surfaces used to disagree: `add dialog` installed Modal while a
// plan naming "dialog" was rejected as an unknown component (and
// `plan --fix` could not repair it, even suggesting "nav" for "tag").
// The registered id is still the only thing that survives — an alias is
// a reported mapping to a registered component, never a new component.
// Ambiguous words (popover, toggle, menu, spinner) are deliberately
// absent: there is no registered equivalent to point at.

/**
 * Common names people (and AI agents) use for a registered component
 * that this system calls something else. Only unambiguous synonyms.
 */
export const COMPONENT_NAME_ALIASES: Record<string, string> = {
  dialog: 'modal',
  popup: 'modal',
  drawer: 'offcanvas',
  dropdown: 'dropdown-menu',
  chip: 'badge',
  tag: 'badge',
  divider: 'separator',
  'text-field': 'input',
  textfield: 'input',
  'icon-button': 'button',
  stack: 'layout',
  grid: 'layout',
  // SideMenu.tsx is only a re-export of Sidebar (which itself exports
  // the SideMenu names); it was also registered as a 44th component in
  // the install map while the manifest listed 43, so `list` advertised
  // it and plans rejected it. One registered id: sidebar.
  sidemenu: 'sidebar',
  'side-menu': 'sidebar',
};

/**
 * Normalize the forms people actually type to kebab-case: PascalCase /
 * camelCase component names (`BottomNav`, `dropdownMenu`), file names
 * (`button.tsx`, `ui/button`), spaces and underscores (`bottom nav`).
 */
export function normalizeComponentNameInput(input: string): string {
  const base = input.trim().split('/').filter(Boolean).pop() ?? '';
  const stem = base.replace(/\.tsx?$/i, '');
  return stem
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
    .replace(/[\s_]+/g, '-')
    .toLowerCase();
}

/**
 * Resolve a typed/emitted component name to a registered id, or null
 * when it is genuinely unknown (callers then suggest instead of
 * guessing). `registeredIds` is the caller's registry — manifest
 * component ids for plans, component+block ids for `add` — so an alias
 * only resolves when its target is actually registered there.
 */
export function resolveComponentAlias(
  input: string,
  registeredIds: Iterable<string>
): string | null {
  const registered = new Set(registeredIds);
  const kebab = normalizeComponentNameInput(input);
  if (registered.has(kebab)) return kebab;
  const alias = COMPONENT_NAME_ALIASES[kebab];
  if (alias && registered.has(alias)) return alias;
  const squashed = kebab.replace(/-/g, '');
  for (const id of registered) {
    if (id.replace(/-/g, '') === squashed) return id;
  }
  return null;
}
