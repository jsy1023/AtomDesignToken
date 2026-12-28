import { afterEach, describe, expect, it, vi } from 'vitest';
import { applyThemeToDOM, generateThemeCSS } from '../lib/services/themeEngine';
import { DEFAULT_THEME_CONFIG } from '../lib/data/themeEditorDefaults';
import { applyStudioThemeToRoot } from '../components/ui/ThemeSwitcher';

// The floating live theme editor overrides :root, but it only emitted
// --atom-radius while installed components read var(--atom-radius-md)
// (132 declarations in css/atom-ui.css), and it never emitted
// --atom-text-inverse, so a dark live theme painted inverse CTA text
// (base white) on the lightened text-primary surface: white-on-white,
// the same silent failure preset compile already fixed. Status hover
// and the destructive alias also stayed at base values while the live
// status fills changed.
describe('live theme CSS reaches the variables components read', () => {
  it('emits radius-md, inverse text, destructive alias and status hovers', () => {
    const theme = structuredClone(DEFAULT_THEME_CONFIG);
    theme.borderRadius = '16px';
    theme.color.bgPrimary = '#0f172a';
    theme.color.bgSecondary = '#1e293b';
    theme.color.textPrimary = '#f8fafc';
    theme.color.statusSuccess = '#22c55e';
    theme.color.statusDanger = '#f43f5e';
    theme.color.statusWarning = '#f59e0b';
    const css = generateThemeCSS(theme);
    expect(css).toContain('--atom-radius-md: 16px;');
    expect(css).toContain('--radius: 16px;');
    expect(css).toContain('--atom-text-inverse: #0f172a;');
    expect(css).toContain('--atom-color-destructive: #f43f5e;');
    for (const [name, hex] of [
      ['success', '#22c55e'],
      ['danger', '#f43f5e'],
      ['warning', '#f59e0b'],
    ] as const) {
      expect(css, name).toContain(
        `--atom-color-${name}-hover: color-mix(in srgb, ${hex} 85%, black);`,
      );
    }
    // Semantic aliases of overridden canonicals must re-declare in the
    // live block or they keep their :root-computed base values.
    expect(css).toContain('--atom-success: var(--atom-color-success);');
    expect(css).toContain('--atom-destructive: var(--atom-color-danger);');
    expect(css).toContain('--atom-info-light: var(--atom-color-info-subtle);');
    // Preset blocks declare --atom-primary as a literal, so the live
    // block must re-declare it or focus rings / input focus keep the
    // preset brand color while filled buttons change.
    const branded = structuredClone(DEFAULT_THEME_CONFIG);
    branded.color.primary = '#7c3aed';
    branded.color.primaryHover = '#6d28d9';
    const brandedCss = generateThemeCSS(branded);
    expect(brandedCss).toContain('--atom-primary: #7c3aed;');
    expect(brandedCss).toContain('--atom-primary-hover: #6d28d9;');
  });

  afterEach(() => vi.unstubAllGlobals());

  // ThemeSwitcher pins primary/status/radius as inline vars on :root.
  // Inline vars beat the live theme stylesheet, so a later studio /
  // floating-editor edit (applyThemeToDOM) that only syncs bg/text
  // left the preset primary, status fills and radius in place while
  // reporting the new theme applied — and the reverse order left the
  // live danger/radius-md/inverse pins behind.
  it('live edit overrides ThemeSwitcher inline pins and vice versa', () => {
    const inline = new Map<string, string>();
    const classes = new Set<string>();
    const root = {
      classList: {
        add: (c: string) => classes.add(c),
        remove: (c: string) => classes.delete(c),
        contains: (c: string) => classes.has(c),
      },
      setAttribute: vi.fn(),
      getAttribute: () => null,
      style: {
        setProperty: (k: string, v: string) => inline.set(k, v),
        removeProperty: (k: string) => inline.delete(k),
        colorScheme: '',
      },
    };
    vi.stubGlobal('document', {
      documentElement: root,
      head: { appendChild: vi.fn() },
      getElementById: () => null,
      createElement: () => ({ id: '', textContent: '' }),
    });

    const preset = {
      id: 'ocean-blue',
      name: 'Ocean',
      mode: 'light',
      borderRadius: '8px',
      colors: {
        primary: '#2563eb',
        primaryHover: '#1d4ed8',
        primaryLight: '#e8f3ff',
        bgPrimary: '#ffffff',
        bgSecondary: '#f8f9fa',
        textPrimary: '#191f28',
        textSecondary: '#4e5968',
        textMuted: '#8b95a1',
        borderSubtle: '#f2f4f6',
        borderStrong: '#e5e8eb',
        statusSuccess: '#10b981',
        statusDanger: '#f43f5e',
        statusWarning: '#f59e0b',
      },
    } as never;
    applyStudioThemeToRoot(preset);
    expect(inline.get('--atom-primary')).toBe('#2563eb');

    const live = structuredClone(DEFAULT_THEME_CONFIG);
    live.borderRadius = '16px';
    live.color.primary = '#7c3aed';
    live.color.primaryHover = '#6d28d9';
    live.color.primaryLight = '#ede9fe';
    live.color.statusSuccess = '#22c55e';
    live.color.statusDanger = '#e11d48';
    live.color.statusWarning = '#d97706';
    applyThemeToDOM(live);
    expect(inline.get('--atom-color-primary')).toBe('#7c3aed');
    expect(inline.get('--atom-primary')).toBe('#7c3aed');
    expect(inline.get('--accent-primary')).toBe('#7c3aed');
    expect(inline.get('--atom-color-primary-hover')).toBe('#6d28d9');
    expect(inline.get('--atom-color-primary-subtle')).toBe('#ede9fe');
    expect(inline.get('--atom-color-success')).toBe('#22c55e');
    expect(inline.get('--atom-color-danger')).toBe('#e11d48');
    expect(inline.get('--atom-color-destructive')).toBe('#e11d48');
    expect(inline.get('--atom-color-warning')).toBe('#d97706');
    expect(inline.get('--atom-radius-md')).toBe('16px');
    expect(inline.get('--radius')).toBe('16px');

    applyStudioThemeToRoot(preset);
    expect(inline.get('--atom-color-danger')).toBe('#f43f5e');
    expect(inline.get('--atom-status-danger')).toBe('#f43f5e');
    expect(inline.get('--atom-radius-md')).toBe('8px');
    expect(inline.get('--atom-text-inverse')).toBe('#ffffff');
  });
});
