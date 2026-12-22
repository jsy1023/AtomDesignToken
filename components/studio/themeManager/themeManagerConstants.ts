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
  { name: 'Violet', paletteId: '--atom-palette-purple-500', hoverId: '--atom-palette-purple-600', lightId: '--atom-palette-purple-50', hex: '#8b5cf6', hover: '#9333ea', light: '#faf5ff' },
  { name: 'Rose', paletteId: '--atom-palette-rose-500', hoverId: '--atom-palette-rose-600', lightId: '--atom-palette-rose-50', hex: '#ef4444', hover: '#e11d48', light: '#fff1f2' },
  { name: 'Amber', paletteId: '--atom-palette-amber-500', hoverId: '--atom-palette-amber-600', lightId: '--atom-palette-amber-50', hex: '#f59e0b', hover: '#d97706', light: '#fffbeb' },
  { name: 'Mono', paletteId: '--atom-palette-gray-900', hoverId: '--atom-palette-gray-800', lightId: '--atom-palette-gray-100', hex: '#0f172a', hover: '#1e293b', light: '#f1f5f9' },
];

// Surface/text/border bindings applied by the light<->dark mode toggle.
// `hex` must equal the bound palette token's value in css/tokens.css:
// bindings are what the SSOT stores, hexes are what previews show.
export const MODE_SURFACE_PALETTE = {
  light: {
    bgPrimary: { token: '--atom-palette-white', hex: '#ffffff' },
    bgSecondary: { token: '--atom-palette-gray-50', hex: '#f8fafc' },
    textPrimary: { token: '--atom-palette-gray-900', hex: '#0f172a' },
    textSecondary: { token: '--atom-palette-gray-700', hex: '#334155' },
    borderSubtle: { token: '--atom-palette-gray-200', hex: '#e2e8f0' },
    borderStrong: { token: '--atom-palette-gray-300', hex: '#cbd5e1' },
  },
  dark: {
    bgPrimary: { token: '--atom-palette-gray-950', hex: '#020617' },
    bgSecondary: { token: '--atom-palette-gray-900', hex: '#0f172a' },
    textPrimary: { token: '--atom-palette-gray-50', hex: '#f8fafc' },
    textSecondary: { token: '--atom-palette-gray-400', hex: '#94a3b8' },
    borderSubtle: { token: '--atom-palette-gray-800', hex: '#1e293b' },
    borderStrong: { token: '--atom-palette-gray-700', hex: '#334155' },
  },
} as const;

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
