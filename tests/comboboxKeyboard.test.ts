import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { supportModuleImports } from '../lib/services/componentDeps';
import { nextEnabledNavIndex } from '../components/ui/keyboardNav';

const read = (f: string) => fs.readFileSync(path.join(process.cwd(), 'components/ui', f), 'utf-8');

describe('Combobox keyboard pattern', () => {
  it('arrow/Home/End navigation skips disabled options and wraps', () => {
    const disabled = [false, true, false, true];
    expect(nextEnabledNavIndex('ArrowDown', 0, disabled)).toBe(2);
    expect(nextEnabledNavIndex('ArrowDown', 2, disabled)).toBe(0);
    expect(nextEnabledNavIndex('ArrowUp', 0, disabled)).toBe(2);
    expect(nextEnabledNavIndex('Home', 2, disabled)).toBe(0);
    expect(nextEnabledNavIndex('End', 0, disabled)).toBe(2);
    expect(nextEnabledNavIndex('ArrowDown', -1, [true, true])).toBeNull();
  });

  it('uses the shared enabled-only navigation instead of raw index math', () => {
    const src = read('Combobox.tsx');
    expect(src).toContain('nextEnabledNavIndex');
    expect(src).not.toContain('Math.min(a + 1');
    expect(src).not.toContain('Math.max(a - 1');
    // `atomsystem add combobox` must copy the keyboardNav support module along.
    expect(supportModuleImports(src)).toContain('keyboardNav.ts');
  });

  it('ids are unique per instance and wired with aria-controls/activedescendant', () => {
    const src = read('Combobox.tsx');
    expect(src).toContain('useId');
    expect(src).toContain('aria-controls={listboxId}');
    expect(src).toContain('aria-autocomplete="list"');
    expect(src).toContain('id={listboxId}');
    // Option ids must not be derived from the raw value: two comboboxes with
    // the same values (or values with spaces) would collide.
    expect(src).not.toContain('atom-combobox-${');
  });

  it('options are listbox options, not nested tab-stop buttons', () => {
    const src = read('Combobox.tsx');
    expect(src).toContain('role="option"');
    expect(src).toContain('aria-disabled');
    expect(src).not.toMatch(/<button[^>]*role="option"/);
  });

  it('shipped CSS shows keyboard focus and disabled options', () => {
    const css = fs.readFileSync(path.join(process.cwd(), 'css/base/surfaces.css'), 'utf-8');
    expect(css).toContain('.atom-combobox-input:focus-visible');
    expect(css).toContain('.atom-combobox-option[aria-disabled="true"]');
  });
});
