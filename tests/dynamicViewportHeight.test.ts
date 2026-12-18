import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), 'utf8');

/**
 * Pattern audit (2026-12-18): the bottom Sheet already caps itself at
 * 90dvh, but Modal (90vh), Layout/LayoutShell (100vh) and the Offcanvas
 * max-h utilities still use vh. On mobile Safari/Chrome 100vh includes
 * the area behind the collapsing browser toolbar, so a modal's footer
 * buttons can sit hidden under the toolbar and the page shell is taller
 * than the visible screen, leaving a phantom scroll. Criterion 1
 * (user blocked on mobile) + 2 (inconsistent with the Sheet rule).
 */
describe('dynamic viewport height units', () => {
  const surfaces = read('css/base/surfaces.css');
  const layout = read('css/base/layout.css');
  const bundled = read('css/atom-ui.css');

  const ruleOf = (css: string, selector: string) => {
    const idx = css.indexOf(selector);
    expect(idx, selector).toBeGreaterThan(-1);
    return css.slice(idx, css.indexOf('}', idx));
  };

  it('caps the modal panel with dvh (vh fallback kept)', () => {
    const rule = ruleOf(surfaces, '.atom-modal-panel {');
    expect(rule).toContain('max-height: 90vh');
    expect(rule).toContain('max-height: 90dvh');
  });

  it('sizes layout shells with dvh (vh fallback kept)', () => {
    expect(ruleOf(surfaces, '.atom-layout {')).toContain('min-height: 100dvh');
    expect(ruleOf(layout, '.atom-layout-shell {')).toContain('min-height: 100dvh');
  });

  it('gives the Offcanvas max-h utilities dvh values', () => {
    for (const n of [70, 80, 90]) {
      expect(ruleOf(surfaces, `.atom-u-max-h-${n}vh`)).toContain(`max-height:${n}dvh`);
    }
  });

  it('ships the dvh rules in the bundle too', () => {
    expect(bundled).toContain('max-height: 90dvh');
    expect(bundled).toContain('min-height: 100dvh');
    expect(bundled).toContain('max-height:90dvh');
  });
});
