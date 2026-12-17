import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { supportModuleImports } from '../lib/services/componentDeps';
import { nextEnabledNavIndex as navIndex } from '../components/ui/keyboardNav';

const read = (f: string) => fs.readFileSync(path.join(process.cwd(), 'components/ui', f), 'utf-8');

describe('Rating / ToggleGroup radiogroup keyboard pattern', () => {
  it('arrows wrap and skip disabled options, Home/End land on enabled ends', () => {
    const disabled = [false, true, false];
    expect(navIndex('ArrowRight', 0, disabled)).toBe(2);
    expect(navIndex('ArrowRight', 2, disabled)).toBe(0);
    expect(navIndex('ArrowLeft', 0, disabled)).toBe(2);
    expect(navIndex('Home', 2, disabled)).toBe(0);
    expect(navIndex('End', 0, disabled)).toBe(2);
    expect(navIndex('Enter', 0, disabled)).toBeNull();
  });

  it('both declare one tab stop and move selection with focus on arrows', () => {
    for (const file of ['Rating.tsx', 'ToggleGroup.tsx']) {
      const src = read(file);
      expect(src).toContain('role="radiogroup"');
      expect(src).toContain('nextEnabledNavIndex');
      expect(src).toContain('onKeyDown');
      expect(src).toContain('tabbable');
      expect(src).toContain('tabIndex={');
      // `atomsystem add` must copy the keyboardNav support module along.
      expect(supportModuleImports(src)).toContain('keyboardNav.ts');
    }
    // Rating falls back to the first star when nothing is checked yet.
    // The tab stop derives from the rounded/clamped checked value, so a
    // fractional average still leaves exactly one tabbable star.
    expect(read('Rating.tsx')).toContain('checked >= 1 ? checked - 1 : 0');
    // ToggleGroup falls back to the first enabled option.
    expect(read('ToggleGroup.tsx')).toContain('disabledFlags.findIndex((d) => !d)');
  });
});
