import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { toastAutoDismissMs } from '../components/ui/Toast';

describe('Toast auto-dismiss (duration)', () => {
  it('a positive finite duration dismisses, with or without onClose', () => {
    expect(toastAutoDismissMs(3000)).toBe(3000);
  });

  it('zero, negative, and non-finite durations never auto-dismiss', () => {
    expect(toastAutoDismissMs(0)).toBeNull();
    expect(toastAutoDismissMs(-1000)).toBeNull();
    expect(toastAutoDismissMs(Number.NaN)).toBeNull();
    expect(toastAutoDismissMs(Number.POSITIVE_INFINITY)).toBeNull();
    expect(toastAutoDismissMs(undefined)).toBeNull();
  });

  it('timer does not require onClose and is not reset by a new inline onClose', () => {
    const src = fs.readFileSync(
      path.join(process.cwd(), 'components/ui/Toast.tsx'),
      'utf-8',
    );
    // Hiding must not be gated on onClose being provided.
    expect(src).not.toContain('duration > 0 && onClose');
    // Latest callback is read through a ref, so a parent re-render with a
    // fresh inline arrow does not restart (and potentially starve) the timer.
    expect(src).toContain('onCloseRef.current?.()');
    expect(src).toMatch(/\}, \[visible, duration, paused\]\);/);
  });
});
