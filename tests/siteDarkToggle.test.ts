import { describe, it, expect, vi, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { applyThemeToDOM } from '../lib/services/themeEngine';
import { DEFAULT_THEME_CONFIG } from '../lib/data/themeEditorDefaults';

describe('site dark toggle', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('applyThemeToDOM overrides inline vars left by ThemeSwitcher', () => {
    const inline = new Map<string, string>([['--bg-primary', '#ffffff']]);
    const classes = new Set<string>();
    const root = {
      classList: { add: (c: string) => classes.add(c), remove: (c: string) => classes.delete(c) },
      setAttribute: vi.fn(),
      style: {
        setProperty: (k: string, v: string) => inline.set(k, v),
        colorScheme: '',
      },
    };
    vi.stubGlobal('document', {
      documentElement: root,
      head: { appendChild: vi.fn() },
      getElementById: () => null,
      createElement: () => ({ id: '', textContent: '' }),
    });
    const dark = {
      ...DEFAULT_THEME_CONFIG,
      color: { ...DEFAULT_THEME_CONFIG.color, bgPrimary: '#0a0a0a', bgSecondary: '#141414', textPrimary: '#ededed' },
    };
    applyThemeToDOM(dark as never);
    expect(inline.get('--bg-primary')).toBe('#0a0a0a');
    expect(inline.get('--text-primary')).toBe('#ededed');
    expect(classes.has('dark')).toBe(true);
    expect(root.style.colorScheme).toBe('dark');
  });

  it('floating ThemeSwitcher does not apply theme in production', () => {
    const src = fs.readFileSync(path.join(process.cwd(), 'components/ui/ThemeSwitcher.tsx'), 'utf8');
    expect(src).toContain("variant === 'floating' && !allowInProduction && !isLocalHost");
  });

  it('guide lists new CLI commands and 36 components', () => {
    const src = fs.readFileSync(path.join(process.cwd(), 'components/guide/GuideGettingStarted.tsx'), 'utf8');
    for (const cmd of ['manifest', 'plan --check', 'tokens --audit', 'instructions', 'bundle']) {
      expect(src).toContain(cmd);
    }
    expect(src).toContain('36종');
    expect(src).toContain('plan-figma');
  });
});
