import { describe, it, expect, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { applyBaseModeToRoot, applyNavThemeToRoot } from '../components/ui/ThemeSwitcher';

const root = join(__dirname, '..');
const read = (rel: string) => readFileSync(join(root, rel), 'utf8');

// The staged variant landed on main with 34 inline hex values in
// applyBaseModeToRoot (refactor gate failure) and its nav-theme CSS
// only in the generated css/atom-ui.css, where regeneration erased
// it. Base-mode and nav-theme values now live in css/base/surfaces.css
// as token-derived rules; the component only toggles attributes and
// clears inline pins.
describe('ThemeSwitcher staged base/nav themes', () => {
  afterEach(() => {
    delete (globalThis as Record<string, unknown>).document;
  });

  it('component source carries no raw hex colors', () => {
    expect(read('components/ui/ThemeSwitcher.tsx')).not.toMatch(/#[0-9a-fA-F]{6}\b/);
  });

  it('dark base mode and nav themes are token CSS in css/base, shipped in atom-ui.css', () => {
    for (const css of [read('css/base/surfaces.css'), read('css/atom-ui.css')]) {
      expect(css).toContain('[data-theme="dark"]');
      expect(css).toContain('[data-atom-nav-theme="dark-sidebar"] .atom-sidebar');
      expect(css).toContain('[data-atom-nav-theme="accent-nav"]');
      expect(css).toContain('[data-atom-nav-theme="minimal"]');
    }
  });

  it('applyBaseModeToRoot toggles mode markers and clears inline pins', () => {
    const removed: string[] = [];
    const attrs = new Map<string, string>();
    const classes = new Set<string>();
    const style = {
      colorScheme: '',
      removeProperty: (prop: string) => removed.push(prop),
      setProperty: () => {
        throw new Error('base mode must not pin inline values');
      },
    };
    (globalThis as Record<string, unknown>).document = {
      documentElement: {
        style,
        setAttribute: (k: string, v: string) => attrs.set(k, v),
        classList: {
          toggle: (name: string, force?: boolean) =>
            force ? classes.add(name) : classes.delete(name),
        },
      },
    };

    applyBaseModeToRoot('dark');
    expect(attrs.get('data-theme')).toBe('dark');
    expect(classes.has('dark')).toBe(true);
    expect(style.colorScheme).toBe('dark');
    expect(removed).toContain('--atom-bg-primary');
    expect(removed).toContain('--atom-text-inverse');

    applyBaseModeToRoot('light');
    expect(attrs.get('data-theme')).toBe('light');
    expect(classes.has('dark')).toBe(false);

    applyNavThemeToRoot('dark-sidebar');
    expect(attrs.get('data-atom-nav-theme')).toBe('dark-sidebar');
  });
});
