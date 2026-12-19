// Shared constants for StudioThemeManager panes (1219 Task 5 split).

export const RADIUS_OPTIONS = [
  { label: '0px', value: '0px' },
  { label: '4px', value: '4px' },
  { label: '8px', value: '8px' },
  { label: '12px', value: '12px' },
  { label: '16px', value: '16px' },
  { label: 'Pill', value: '9999px' },
];

export const QUICK_BRAND_SWATCHES = [
  { name: 'Blue', paletteId: '--atom-palette-blue-500', hoverId: '--atom-palette-blue-600', lightId: '--atom-palette-blue-50', hex: '#3182f6', hover: '#1b64da', light: '#eff6ff' },
  { name: 'Emerald', paletteId: '--atom-palette-emerald-500', hoverId: '--atom-palette-emerald-600', lightId: '--atom-palette-emerald-50', hex: '#10b981', hover: '#059669', light: '#ecfdf5' },
  { name: 'Violet', paletteId: '--atom-palette-purple-500', hoverId: '--atom-palette-purple-600', lightId: '--atom-palette-purple-50', hex: '#7c3aed', hover: '#6d28d9', light: '#f5f3ff' },
  { name: 'Rose', paletteId: '--atom-palette-rose-500', hoverId: '--atom-palette-rose-600', lightId: '--atom-palette-rose-50', hex: '#f43f5e', hover: '#e11d48', light: '#fff1f2' },
  { name: 'Amber', paletteId: '--atom-palette-amber-500', hoverId: '--atom-palette-amber-600', lightId: '--atom-palette-amber-50', hex: '#f59e0b', hover: '#d97706', light: '#fffbeb' },
  { name: 'Mono', paletteId: '--atom-palette-gray-900', hoverId: '--atom-palette-gray-800', lightId: '--atom-palette-gray-100', hex: '#18181b', hover: '#27272a', light: '#f4f4f5' },
];

export const CORE_TYPE_COMPONENT_IDS = [
  'sidebar',
  'button',
  'card',
  'navbar',
  'input',
  'badge',
  'tabs',
  'modal',
];

export type QuickBrandSwatch = (typeof QUICK_BRAND_SWATCHES)[number];

export type ThemeModeFilter = 'all' | 'light' | 'dark' | 'custom';
