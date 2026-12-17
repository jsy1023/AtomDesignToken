import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { supportModuleImports } from '../lib/services/componentDeps';
import { nextEnabledNavIndex } from '../components/ui/keyboardNav';

const read = (f: string) => fs.readFileSync(path.join(process.cwd(), 'components/ui', f), 'utf-8');

describe('Select keyboard pattern', () => {
  it('arrow/Home/End navigation skips disabled options and wraps', () => {
    const disabled = [false, true, false];
    expect(nextEnabledNavIndex('ArrowDown', 0, disabled)).toBe(2);
    expect(nextEnabledNavIndex('ArrowDown', 2, disabled)).toBe(0);
    expect(nextEnabledNavIndex('ArrowUp', 0, disabled)).toBe(2);
    expect(nextEnabledNavIndex('End', 0, disabled)).toBe(2);
  });

  it('trigger handles keyboard selection, not only mouse clicks', () => {
    const src = read('Select.tsx');
    expect(src).toContain('onKeyDown');
    expect(src).toContain('nextEnabledNavIndex');
    expect(src).toContain("e.key === 'Escape'");
    expect(src).toContain("e.key === 'Tab'");
    // `atomsystem add select` must copy the keyboardNav support module along.
    expect(supportModuleImports(src)).toContain('keyboardNav.ts');
  });

  it('ids are unique per instance and wired with aria-controls/activedescendant', () => {
    const src = read('Select.tsx');
    expect(src).toContain('useId');
    expect(src).toContain('aria-controls={listboxId}');
    expect(src).toContain('aria-activedescendant');
    expect(src).toContain('id={listboxId}');
    expect(src).toContain('aria-disabled');
  });

  it('shipped CSS shows the keyboard-active and disabled options', () => {
    const css = fs.readFileSync(path.join(process.cwd(), 'css/base/forms.css'), 'utf-8');
    expect(css).toContain('.atom-select-option-active');
    expect(css).toContain('.atom-select-option[aria-disabled="true"]');
  });
});
