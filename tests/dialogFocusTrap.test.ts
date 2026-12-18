import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const read = (f: string) =>
  fs.readFileSync(path.join(process.cwd(), 'components/ui', f), 'utf-8');

/**
 * Modal/Offcanvas declared aria-modal="true" but never moved focus into
 * the dialog, trapped Tab, restored focus, or labelled the dialog —
 * keyboard users tabbed straight into the page behind the overlay.
 * Sheet already did this correctly; all three now share useDialogFocus.
 */
describe('dialog focus management', () => {
  it('keyboardNav exports a focus trap hook with restore + Escape', () => {
    const s = read('keyboardNav.ts');
    expect(s).toContain('export function useDialogFocus');
    expect(s).toContain('previouslyFocused');
    expect(s).toContain('trapTabIndex(e.shiftKey');
    expect(s).toContain("e.key === 'Escape'");
    // Restores the previous body overflow instead of clobbering it.
    expect(s).toContain('document.body.style.overflow = savedOverflow');
  });

  it.each(['Modal.tsx', 'Offcanvas.tsx', 'Sheet.tsx'])(
    '%s traps focus and labels the dialog',
    (file) => {
      const s = read(file);
      expect(s).toContain('useDialogFocus(panelRef');
      expect(s).toContain('tabIndex={-1}');
      expect(s).toContain('aria-modal="true"');
      expect(s).toMatch(/aria-label=\{(title|typeof title)/);
    },
  );

  it('Offcanvas inline preview is not treated as modal', () => {
    expect(read('Offcanvas.tsx')).toContain('isOpen && !inline');
  });

  it('Modal shows a close button even without a title', () => {
    const s = read('Modal.tsx');
    expect(s).not.toContain('{title && (');
    // Close label comes from the locale table (default ko: 닫기, rendered
    // output pinned in dialogAccessibility.test.ts), not a hardcoded string.
    expect(s).toContain('aria-label={atomLabels(locale).close}');
  });
});
