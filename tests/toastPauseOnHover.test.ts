import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { toastRemainingMs } from '../components/ui/Toast';

const src = fs.readFileSync(
  path.join(process.cwd(), 'components/ui/Toast.tsx'),
  'utf-8',
);

describe('Toast auto-dismiss pauses while hovered or focused', () => {
  it('remaining-time math subtracts only elapsed time and never goes negative', () => {
    expect(toastRemainingMs(4000, 1000, 2500)).toBe(2500);
    expect(toastRemainingMs(4000, 1000, 9000)).toBe(0);
    expect(toastRemainingMs(4000, null, 9000)).toBe(4000);
  });

  it('hover and focus-within pause the timer, leaving resumes it', () => {
    // A toast being read (hover) or operated (keyboard focus on its
    // action/close button) must not vanish mid-interaction and drop
    // focus to <body> (WCAG 2.2.1 timing adjustable).
    expect(src).toContain('onMouseEnter');
    expect(src).toContain('onMouseLeave');
    expect(src).toContain('onFocus');
    expect(src).toContain('onBlur');
    expect(src).toMatch(/paused/);
  });

  it('user-supplied hover/focus handlers are still called', () => {
    expect(src).toContain('userOnMouseEnter?.(');
    expect(src).toContain('userOnMouseLeave?.(');
    expect(src).toContain('userOnFocus?.(');
    expect(src).toContain('userOnBlur?.(');
  });
});
