// Prop-surface support tables for the React JSX emitter: which registered
// components accept variant/type/size/status/variable, and with which
// values. Split from react.ts so the emitter stays under the 500-line
// module guard (1219 Task 5); behavior is unchanged.

export const SUPPORTS_COMPONENT_TYPE = new Set(['Alert', 'Badge', 'Button', 'Card', 'Chart', 'Container', 'Input', 'Layout', 'Offcanvas', 'Sheet', 'Sidebar', 'ThemeSwitcher', 'Toast', 'TokenSelect', 'Tree']);
export const SUPPORTS_VARIANT = new Set(['Alert', 'Avatar', 'Badge', 'BottomNav', 'Button', 'Chart', 'Checkbox', 'Container', 'Input', 'Layout', 'Nav', 'Offcanvas', 'Pagination', 'Progress', 'Sheet', 'Sidebar', 'Skeleton', 'Switch', 'Tabs', 'ThemeSwitcher', 'Toast', 'TokenSelect', 'Tooltip', 'Tree']);
export const SUPPORTS_VARIABLE = new Set(['Alert', 'Badge', 'Button', 'Card', 'Input', 'Navbar', 'Sheet', 'Sidebar']);
// Plan props are generic (every manifest component lists variant/type/size/
// status), but the real prop surfaces are not: emitting size/status/type
// blindly produced JSX that does not compile for most components
// (e.g. <Accordion size="md" />, <Button type="solid" />). Only emit a
// plan prop when the component actually accepts it with that value.
export const SUPPORTS_SIZE: Record<string, string[]> = {
  Avatar: ['sm', 'md', 'lg'], Button: ['sm', 'md', 'lg'],
  Container: ['sm', 'md', 'lg', 'xl', '2xl', 'full'], Modal: ['sm', 'md', 'lg', 'xl', '2xl'],
  Nav: ['sm', 'md', 'lg'], Offcanvas: ['sm', 'md', 'lg', 'full'],
  Rating: ['sm', 'md', 'lg'], Sidebar: ['sm', 'md', 'lg'],
  ThemeSwitcher: ['sm', 'md', 'lg'], ToggleGroup: ['sm', 'md'],
  TokenSelect: ['sm', 'md', 'lg'],
  Heading: ['display-lg', 'display-md', 'display-sm', 'h1', 'h2', 'h3', 'h4'],
  Text: ['lead', 'body', 'small', 'caption'],
};
export const SUPPORTS_STATUS = new Set(['Alert', 'Badge', 'Button', 'Input', 'Toast']);
export const INTERACTIVE_STATUSES = new Set(['default', 'hover', 'active', 'focus', 'disabled', 'loading']);
// Manifest variant names that are not valid values of the real variant prop.
export const VARIANT_VALUES: Record<string, string[]> = {
  Chart: ['primary', 'secondary', 'success', 'danger', 'warning', 'area-volume', 'bar-metric'],
  Progress: ['primary', 'success', 'warning'],
  ThemeSwitcher: ['dropdown', 'pills', 'compact', 'floating'],
  Toast: ['info', 'success', 'warning', 'danger', 'action-undo', 'action'],
  TokenSelect: ['outlined', 'filled', 'subtle', 'primary', 'subtle-surface'],
  Offcanvas: ['right-drawer', 'left-nav', 'bottom-sheet', 'settings-panel'],
  Tree: ['explorer', 'dark-sidebar'],
  Sheet: ['bottom-action', 'side-detail'],
  Switch: ['brand', 'emerald'],
  Checkbox: ['default', 'rounded'],
  Pagination: ['default', 'rounded'],
  Tabs: ['underlined', 'pills'],
  Tooltip: ['default', 'light'],
  Container: ['standard', 'surface', 'compact'],
  Layout: ['balanced', 'dense', 'spacious'],
  Avatar: ['circle', 'rounded-square'],
  Input: ['standard', 'pill-search'],
  Skeleton: ['default', 'circle'],
};
export const GENERIC_TYPES = new Set(['default-type', 'outlined-type']);
export const NO_STYLE = new Set([
  'Accordion', 'Avatar', 'BottomNav', 'Breadcrumb', 'Calendar', 'Combobox',
  'CommandPalette', 'DatePicker', 'DropdownMenu', 'Modal', 'Pagination',
  'Progress', 'RadioGroup', 'Rating', 'Select', 'Separator', 'Sheet',
  'Skeleton', 'Slider', 'Stepper', 'Switch', 'ToggleGroup', 'TokenSelect',
  'Tooltip', 'Tree', 'Heading', 'Text', 'Eyebrow', 'Media', 'Footer', 'Section', 'Split',
]);
export const NO_CHILDREN = new Set([
  'Accordion', 'Avatar', 'BottomNav', 'Breadcrumb', 'Calendar', 'Chart', 'Checkbox',
  'Combobox', 'CommandPalette', 'DatePicker', 'DropdownMenu', 'Input',
  'Pagination', 'Progress', 'RadioGroup', 'Rating', 'Select', 'Separator',
  'Skeleton', 'Slider', 'Stepper', 'Switch', 'Textarea', 'ToggleGroup',
  'ThemeSwitcher', 'TokenSelect', 'Tree', 'Media', 'Footer',
]);
// File name is not always the exported component name.
export const EXPORT_NAME: Record<string, string> = { Radio: 'RadioGroup' };
// Required non-scalar props of a local component (array/callback/
// object/element) cannot be carried by a plan, so the emitter fills
// a placeholder that compiles against the declared type and is
// obvious to wire in code. `{} as never` covers object shapes whose
// fields the manifest does not record.
const NON_SCALAR_PLACEHOLDER: Record<string, string> = {
  array: '[]',
  callback: '() => {}',
  object: '{} as never',
  node: '<></>',
};
export function nonScalarPlaceholderAttrs(
  entry: { requiredProps?: string[]; nonScalarProps?: Record<string, string> } | undefined,
  attrs: string[]
): string[] {
  if (!entry?.nonScalarProps) return [];
  return (entry.requiredProps ?? [])
    .filter((prop) => entry.nonScalarProps![prop] && !attrs.some((a) => a.startsWith(`${prop}=`)))
    .map((prop) => `${prop}={${NON_SCALAR_PLACEHOLDER[entry.nonScalarProps![prop]] ?? '{} as never'}}`);
}
// Heading/Text/Eyebrow share Typography.tsx, so the file name cannot
// name the export; the component id does.
export const EXPORT_NAME_BY_ID: Record<string, string> = {
  heading: 'Heading', text: 'Text', eyebrow: 'Eyebrow',
  // Section/Split share Layout.tsx with the layout shell.
  section: 'Section', split: 'Split', grid: 'Grid', stack: 'Stack',
};
