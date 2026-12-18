import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { nextEnabledNavIndex } from '../components/ui/keyboardNav';

// APG accordion headers support ArrowDown/ArrowUp/Home/End to move between
// headers. Accordion triggers were plain buttons with no key handler, so a
// keyboard user had to Tab through every open panel's content to reach the
// next header in a long FAQ/settings list.
const source = fs.readFileSync(
  path.join(process.cwd(), 'components/ui/Accordion.tsx'),
  'utf8',
);

describe('Accordion header keyboard navigation', () => {
  it('wires ArrowDown/ArrowUp/Home/End on triggers via the shared helper', () => {
    expect(source).toContain('nextEnabledNavIndex');
    expect(source).toContain('onKeyDown');
    for (const key of ['ArrowDown', 'ArrowUp', 'Home', 'End']) {
      expect(source).toContain(`'${key}'`);
    }
    // Vertical widget: Left/Right stay unhandled (no preventDefault).
    expect(source).not.toContain("'ArrowLeft'");
    expect(source).not.toContain("'ArrowRight'");
  });

  it('focuses the target trigger and prevents page scroll', () => {
    expect(source).toContain('.focus()');
    expect(source).toContain('preventDefault()');
  });

  it('skips disabled headers and wraps (helper contract)', () => {
    const disabled = [false, true, false];
    expect(nextEnabledNavIndex('ArrowDown', 0, disabled)).toBe(2);
    expect(nextEnabledNavIndex('ArrowDown', 2, disabled)).toBe(0);
    expect(nextEnabledNavIndex('ArrowUp', 0, disabled)).toBe(2);
    expect(nextEnabledNavIndex('Home', 2, disabled)).toBe(0);
    expect(nextEnabledNavIndex('End', 0, disabled)).toBe(2);
  });
});
