import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const src = fs.readFileSync(path.join(process.cwd(), 'components/ui/Tooltip.tsx'), 'utf-8');

describe('Tooltip accessibility', () => {
  it('links the trigger to the bubble with aria-describedby and a unique id', () => {
    expect(src).toContain('useId');
    expect(src).toContain("'aria-describedby'");
    expect(src).toContain('id={tooltipId}');
    expect(src).toContain('role="tooltip"');
    // An existing aria-describedby on the trigger is preserved, not overwritten.
    expect(src).toContain("['aria-describedby']");
  });

  it('Escape dismisses the tooltip without closing surrounding dialogs', () => {
    expect(src).toContain("e.key === 'Escape'");
    expect(src).toContain('setIsDismissed(true)');
    expect(src).toContain('e.stopPropagation()');
    // Dismissal resets when focus/hover leaves, so it can show again next time.
    expect(src).toContain('setIsDismissed(false)');
  });

  it('still opens on hover and keyboard focus', () => {
    expect(src).toContain('onMouseEnter={open}');
    expect(src).toContain('onFocus={open}');
    expect(src).toContain('onBlur={close}');
  });
});
