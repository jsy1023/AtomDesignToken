import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), 'utf8');

/**
 * Pattern audit (2026-12-18): safe-area insets were applied only to
 * BottomNav, the bottom Sheet and bottom Toaster positions. The legacy
 * Toast container, top Toaster positions, side Sheet panel, Modal
 * overlay, CommandPalette backdrop and Offcanvas panel had no
 * env(safe-area-inset-*) at all, so on notched / home-indicator devices
 * their content slides under the notch or home indicator.
 * Criterion 1 (content unreachable under device chrome) + 2 (fixed
 * edge-anchored surfaces must follow one safe-area rule).
 */
describe('safe-area insets on fixed edge-anchored surfaces', () => {
  const surfaces = read('css/base/surfaces.css');
  const bundled = read('css/atom-ui.css');

  const rule = (css: string, selector: string) => {
    const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const match = css.match(new RegExp(`${escaped}\\s*\\{([^}]*)\\}`));
    return match?.[1] ?? '';
  };

  const CASES: Array<[string, string[]]> = [
    ['.atom-toast-container', ['safe-area-inset-bottom', 'safe-area-inset-right']],
    ['.atom-toaster--top-right', ['safe-area-inset-top', 'safe-area-inset-right']],
    ['.atom-toaster--top-left', ['safe-area-inset-top', 'safe-area-inset-left']],
    ['.atom-toaster--bottom-right', ['safe-area-inset-right']],
    ['.atom-toaster--bottom-left', ['safe-area-inset-left']],
    ['.atom-sheet-panel-side', ['safe-area-inset-top', 'safe-area-inset-right', 'safe-area-inset-bottom']],
    ['.atom-modal-overlay', ['safe-area-inset-top', 'safe-area-inset-bottom', 'safe-area-inset-left', 'safe-area-inset-right']],
    ['.atom-command-palette-backdrop', ['safe-area-inset-top', 'safe-area-inset-left', 'safe-area-inset-right']],
    ['.atom-offcanvas-panel', ['safe-area-inset-top', 'safe-area-inset-bottom', 'safe-area-inset-left', 'safe-area-inset-right']],
  ];

  it.each(CASES)('%s respects safe-area insets in source and bundle', (selector, insets) => {
    for (const css of [surfaces, bundled]) {
      const body = rule(css, selector);
      expect(body, selector).not.toBe('');
      for (const inset of insets) {
        expect(body, `${selector} missing ${inset}`).toContain(`env(${inset})`);
      }
    }
  });

  it('Offcanvas panel carries the safe-area class', () => {
    expect(read('components/ui/Offcanvas.tsx')).toContain('atom-offcanvas-panel');
  });
});
