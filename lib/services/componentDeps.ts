/**
 * Component install registry + transitive dependency audit.
 *
 * `atomsystem add <name>` copies a component file into the consumer
 * project, so every sibling component it imports must be copied too —
 * transitively. The declared deps below are audited against the actual
 * imports in components/ui and components/blocks by
 * tests/componentDeps.test.ts, so a new import without a declared dep
 * (which would ship a broken install) fails the suite.
 */

import {
  COMPONENT_NAME_ALIASES,
  normalizeComponentNameInput,
  resolveComponentAlias,
} from '../../packages/figma-plugin/src/componentAliases';
import { UI_SUPPORT_MODULE_FILES } from './uiSupportModules';

export const COMPONENT_MAP: Record<string, string> = {
  accordion: 'Accordion.tsx',
  alert: 'Alert.tsx',
  avatar: 'Avatar.tsx',
  badge: 'Badge.tsx',
  breadcrumb: 'Breadcrumb.tsx',
  button: 'Button.tsx',
  calendar: 'Calendar.tsx',
  card: 'Card.tsx',
  chart: 'Chart.tsx',
  checkbox: 'Checkbox.tsx',
  container: 'Container.tsx',
  input: 'Input.tsx',
  layout: 'Layout.tsx',
  modal: 'Modal.tsx',
  nav: 'Nav.tsx',
  navbar: 'Navbar.tsx',
  offcanvas: 'Offcanvas.tsx',
  pagination: 'Pagination.tsx',
  progress: 'Progress.tsx',
  radio: 'Radio.tsx',
  select: 'Select.tsx',
  separator: 'Separator.tsx',
  sheet: 'Sheet.tsx',
  'bottom-nav': 'BottomNav.tsx',
  sidebar: 'Sidebar.tsx',
  skeleton: 'Skeleton.tsx',
  slider: 'Slider.tsx',
  switch: 'Switch.tsx',
  table: 'Table.tsx',
  tabs: 'Tabs.tsx',
  textarea: 'Textarea.tsx',
  'theme-switcher': 'ThemeSwitcher.tsx',
  toast: 'Toast.tsx',
  'token-select': 'TokenSelect.tsx',
  tooltip: 'Tooltip.tsx',
  tree: 'Tree.tsx',
  'date-picker': 'DatePicker.tsx',
  'dropdown-menu': 'DropdownMenu.tsx',
  'stepper': 'Stepper.tsx',
  'rating': 'Rating.tsx',
  'toggle-group': 'ToggleGroup.tsx',
  'combobox': 'Combobox.tsx',
  'command-palette': 'CommandPalette.tsx',
  // Heading/Text/Eyebrow share one source file; each id installs it.
  heading: 'Typography.tsx',
  text: 'Typography.tsx',
  eyebrow: 'Typography.tsx',
  media: 'Media.tsx',
  footer: 'Footer.tsx',
  // Section/Split share Layout.tsx with the layout shell; each id installs it.
  section: 'Layout.tsx',
  split: 'Layout.tsx',
  grid: 'Layout.tsx',
  stack: 'Layout.tsx',
};

/** Direct sibling-component dependencies, keyed by component id. */
export const COMPONENT_DEPS: Record<string, string[]> = {
  alert: ['button'],
  toast: ['button'],
  sheet: ['button'],
  'bottom-nav': ['button'],
  modal: ['button'],
  offcanvas: ['button'],
  'token-select': ['input', 'badge'],
  'theme-switcher': ['select', 'button', 'badge', 'card', 'tabs'],
};

/** Non-component sibling modules copied alongside when imported.
 * Defined in uiSupportModules (which also reserves their basenames
 * against component ids) and re-exported here for install callers. */
export { UI_SUPPORT_MODULE_FILES as SUPPORT_MODULES };

export const BLOCK_MAP: Record<string, { file: string; deps: string[] }> = {
  'realtime-chart': { file: 'RealtimeChartBlock.tsx', deps: ['card', 'button'] },
  'interactive-chat': { file: 'InteractiveChatBlock.tsx', deps: ['card', 'input', 'button'] },
  'pricing-table': { file: 'PricingPlanBlock.tsx', deps: ['card', 'button', 'badge', 'section'] },
  'card-list': { file: 'CardListBlock.tsx', deps: ['card', 'input', 'button', 'badge', 'section'] },
  'interactive-slider': { file: 'SliderShowcaseBlock.tsx', deps: ['card', 'button', 'slider', 'section'] },
  'metric-stats': { file: 'MetricStatsBlock.tsx', deps: ['card'] },
  'file-explorer': { file: 'FileExplorerBlock.tsx', deps: ['card', 'button', 'badge'] },
  'dashboard-shell': {
    file: 'DashboardShellBlock.tsx',
    deps: ['avatar', 'badge', 'button', 'card', 'chart', 'input', 'sidebar', 'table'],
  },
  'login-screen': {
    file: 'LoginScreenBlock.tsx',
    deps: ['alert', 'button', 'card', 'checkbox', 'input', 'separator'],
  },
  'settings-panel': {
    file: 'SettingsPanelBlock.tsx',
    deps: ['alert', 'avatar', 'badge', 'button', 'card', 'input', 'switch', 'textarea'],
  },
};

const FILE_TO_ID = new Map(
  Object.entries(COMPONENT_MAP).map(([id, file]) => [file.replace(/\.tsx$/, ''), id]),
);
// Export names that differ from their file: a block importing { Heading }
// from '../ui' depends on the heading install, not on a Typography id.
FILE_TO_ID.set('Heading', 'heading');
FILE_TO_ID.set('Text', 'text');
FILE_TO_ID.set('Eyebrow', 'eyebrow');
FILE_TO_ID.set('Section', 'section');
FILE_TO_ID.set('Split', 'split');
FILE_TO_ID.set('Grid', 'grid');
FILE_TO_ID.set('Stack', 'stack');

/**
 * Common names people (and AI agents) type for a registered component
 * that this system calls something else. The table itself lives in
 * packages/figma-plugin/src/componentAliases.ts — the single source
 * shared with composition-plan validation, so `add dialog` and a plan
 * naming "dialog" resolve to the same registered component.
 */
export const COMPONENT_ALIASES: Record<string, string> = COMPONENT_NAME_ALIASES;

export interface ResolvedAddName {
  /** Registered component/block id to install. */
  name: string;
  /** How the typed name reached the registered id. */
  kind: 'exact' | 'normalized' | 'alias';
}

/**
 * Resolve what the user typed to `atomsystem add` into a registered
 * id. Accepts the forms people actually type: PascalCase/camelCase
 * component names (`BottomNav`, `dropdownMenu`), file names
 * (`button.tsx`, `ui/button`), squashed kebab (`bottomnav`), and the
 * synonyms in COMPONENT_ALIASES. Returns null for genuinely unknown
 * names so the caller can suggest instead of guessing.
 */
export function resolveAddName(input: string): ResolvedAddName | null {
  const name = resolveComponentAlias(input, [
    ...Object.keys(COMPONENT_MAP),
    ...Object.keys(BLOCK_MAP),
  ]);
  if (!name) return null;
  if (name === input.trim()) return { name, kind: 'exact' };
  const kebab = normalizeComponentNameInput(input);
  return { name, kind: COMPONENT_ALIASES[kebab] === name ? 'alias' : 'normalized' };
}

/**
 * Whether `atomsystem add <id>` can install this component. Custom
 * components registered via sync/submit live in the SSOT/manifest but
 * not in COMPONENT_MAP, so guidance for a missing custom source file
 * must point at restoring the file, never at an add command that
 * fails with "Unknown item".
 */
export function isAddInstallableComponent(id: string): boolean {
  return id in COMPONENT_MAP;
}

/** Sibling component ids imported by a ui component source (`./Button`). */
export function siblingComponentImports(source: string): string[] {
  const ids = new Set<string>();
  for (const match of source.matchAll(/from\s+['"]\.\/([A-Za-z]+)['"]/g)) {
    const id = FILE_TO_ID.get(match[1]);
    if (id) ids.add(id);
  }
  return [...ids].sort();
}

/** Component ids imported by a block source (`from '../ui'` named imports). */
export function blockComponentImports(source: string): string[] {
  const ids = new Set<string>();
  for (const match of source.matchAll(/import\s*\{([^}]*)\}\s*from\s+['"]\.\.\/ui['"]/g)) {
    for (const name of match[1].split(',').map((n) => n.trim()).filter(Boolean)) {
      const id = FILE_TO_ID.get(name);
      if (id) ids.add(id);
    }
  }
  return [...ids].sort();
}

/** Support modules imported by a source (`./keyboardNav`). */
export function supportModuleImports(source: string): string[] {
  return UI_SUPPORT_MODULE_FILES.filter((file) =>
    source.includes(`from './${file.replace(/\.ts$/, '')}'`),
  );
}

/**
 * Full install set for the given component ids: the ids plus every
 * transitive dependency, dependencies first (post-order), deduplicated.
 * Unknown ids are reported, not silently dropped.
 */
export function transitiveComponentDeps(ids: string[]): {
  installOrder: string[];
  unknown: string[];
} {
  const installOrder: string[] = [];
  const unknown: string[] = [];
  const visited = new Set<string>();
  const visit = (id: string) => {
    if (visited.has(id)) return;
    visited.add(id);
    if (!COMPONENT_MAP[id]) {
      unknown.push(id);
      return;
    }
    for (const dep of COMPONENT_DEPS[id] || []) visit(dep);
    installOrder.push(id);
  };
  for (const id of ids) visit(id);
  return { installOrder, unknown };
}

export interface ComponentDepsAudit {
  /** Declared deps that the source does not import. */
  extra: Record<string, string[]>;
  /** Imported siblings missing from declared deps (broken install). */
  missing: Record<string, string[]>;
  /** Declared dep ids that are not registered components. */
  unknownDeps: Record<string, string[]>;
  ok: boolean;
}

/** Compare declared deps against actual imports for every component/block. */
export function auditComponentDeps(sources: {
  components: Record<string, string>;
  blocks: Record<string, string>;
}): ComponentDepsAudit {
  const extra: Record<string, string[]> = {};
  const missing: Record<string, string[]> = {};
  const unknownDeps: Record<string, string[]> = {};
  const check = (id: string, declared: string[], imported: string[]) => {
    const unknown = declared.filter((dep) => !COMPONENT_MAP[dep]);
    if (unknown.length) unknownDeps[id] = unknown;
    const extraDeps = declared.filter((dep) => !imported.includes(dep));
    if (extraDeps.length) extra[id] = extraDeps;
    const missingDeps = imported.filter((dep) => !declared.includes(dep));
    if (missingDeps.length) missing[id] = missingDeps;
  };
  for (const id of Object.keys(COMPONENT_MAP)) {
    const source = sources.components[id];
    if (source == null) {
      missing[id] = ['<source file missing>'];
      continue;
    }
    check(id, COMPONENT_DEPS[id] || [], siblingComponentImports(source));
  }
  for (const [id, block] of Object.entries(BLOCK_MAP)) {
    const source = sources.blocks[id];
    if (source == null) {
      missing[id] = ['<source file missing>'];
      continue;
    }
    check(id, block.deps, blockComponentImports(source));
  }
  const ok =
    Object.keys(extra).length === 0 &&
    Object.keys(missing).length === 0 &&
    Object.keys(unknownDeps).length === 0;
  return { extra, missing, unknownDeps, ok };
}
