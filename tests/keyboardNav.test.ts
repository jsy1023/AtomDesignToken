import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { nextNavIndex, trapTabIndex } from '../components/ui/keyboardNav';
import { SUPPORT_MODULES } from '../lib/services/componentDeps';
const read = (f: string) => fs.readFileSync(path.join(process.cwd(), 'components/ui', f), 'utf-8');

describe('keyboard navigation', () => {
  it('arrow keys wrap, Home/End jump, other keys unhandled', () => {
    expect(nextNavIndex('ArrowRight', 0, 3)).toBe(1);
    expect(nextNavIndex('ArrowRight', 2, 3)).toBe(0);
    expect(nextNavIndex('ArrowLeft', 0, 3)).toBe(2);
    expect(nextNavIndex('Home', 2, 3)).toBe(0);
    expect(nextNavIndex('End', 0, 3)).toBe(2);
    expect(nextNavIndex('Enter', 0, 3)).toBeNull();
    expect(nextNavIndex('ArrowRight', 0, 0)).toBeNull();
  });
  it('focus trap wraps at both ends only', () => {
    expect(trapTabIndex(false, 2, 3)).toBe(0);
    expect(trapTabIndex(true, 0, 3)).toBe(2);
    expect(trapTabIndex(false, 0, 3)).toBeNull();
    expect(trapTabIndex(true, 2, 3)).toBeNull();
    expect(trapTabIndex(false, -1, 3)).toBe(0);
  });
  it('Tabs/BottomNav wire arrow navigation, Sheet traps focus', () => {
    expect(read('Tabs.tsx')).toContain('nextNavIndex');
    expect(read('Tabs.tsx')).toContain('tabIndex={props.tabIndex');
    expect(read('BottomNav.tsx')).toContain('nextNavIndex');
    const sheet = read('Sheet.tsx');
    expect(sheet).toContain('useDialogFocus(panelRef');
    const nav = read('keyboardNav.ts');
    expect(nav).toContain('trapTabIndex(e.shiftKey');
    expect(nav).toContain('previouslyFocused');
    expect(nav).toContain("e.key === 'Escape'");
  });
  it('CLI add copies the keyboardNav support module and button deps', () => {
    const cli = fs.readFileSync(path.join(process.cwd(), 'lib/services/componentDeps.ts'), 'utf-8');
    // Support-module list lives in uiSupportModules (shared with the
    // reserved-id guard) and is re-exported as SUPPORT_MODULES.
    expect(SUPPORT_MODULES).toContain('keyboardNav.ts');
    expect(cli).toContain("sheet: ['button']");
  });
});
