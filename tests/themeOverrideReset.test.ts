import { afterEach, describe, expect, it, vi } from 'vitest';
import { applyTokenOverridesToRoot } from '../components/ui/ThemeSwitcher';

// Clearing floating-editor token overrides (preset select / reset) called
// applyTokenOverridesToRoot({}), which only removed font-size and the icon
// style. The spacing, font-family, radius-lg and typography-base inline
// pins survived, so the UI reported overrides cleared while the old
// spacing/font kept rendering over the newly selected preset.
describe('clearing token overrides removes their inline pins', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('removes spacing/font/radius-lg/typography pins, keeps preset radius pins', () => {
    const inline = new Map<string, string>();
    const root = {
      style: {
        setProperty: (k: string, v: string) => inline.set(k, v),
        removeProperty: (k: string) => inline.delete(k),
        fontSize: '',
      },
    };
    vi.stubGlobal('document', {
      documentElement: root,
      head: { appendChild: vi.fn() },
      getElementById: () => null,
      createElement: () => ({ id: '', textContent: '' }),
    });

    applyTokenOverridesToRoot({
      radius: '20px',
      spacing: '32px',
      fontFamily: "'Inter', sans-serif",
      fontSize: '18px',
    });
    expect(inline.get('--atom-space-4')).toBe('32px');
    expect(inline.get('--atom-font-sans')).toContain('Inter');

    // Preset select / reset re-applies the studio theme (which pins
    // --radius/--atom-radius-md) and then clears overrides.
    inline.set('--radius', '8px');
    inline.set('--atom-radius-md', '8px');
    applyTokenOverridesToRoot({});

    for (const prop of [
      '--atom-radius-lg',
      '--atom-layout-gutter',
      '--atom-space-4',
      '--font-sans',
      '--atom-font-sans',
      '--atom-typography-base',
    ]) {
      expect(inline.has(prop), prop).toBe(false);
    }
    // Radius pins belong to the just-applied preset, not the override.
    expect(inline.get('--radius')).toBe('8px');
    expect(inline.get('--atom-radius-md')).toBe('8px');
  });
});
