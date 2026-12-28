import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (plan Sidebar width): width/collapsedWidth are real
// Sidebar props, but the manifest only registered collapsed/aria-label,
// so a plan rejected them as unknown props and every generated sidebar
// reverted to the 260px/72px defaults.
const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

const validate = (props: Record<string, unknown>) =>
  validateCompositionRequest({ root: { component: 'sidebar', props } }, manifest);

describe('plan sidebar width', () => {
  it('custom widths survive both codegens, collapsed picks collapsedWidth in HTML', () => {
    const result = validate({ width: '20rem', collapsedWidth: '4.5rem' });
    expect(result.report.ok, JSON.stringify(result.report.errors)).toBe(true);
    const react = planToReactCode(result.plan!, manifest);
    expect(react).toContain('width="20rem"');
    expect(react).toContain('collapsedWidth="4.5rem"');
    const html = planToHtmlCode(result.plan!, manifest);
    expect(html).toContain('style="width:20rem"');
    expect(html).toContain('data-collapsed-width="4.5rem"');

    const collapsed = validate({ collapsed: true, width: '20rem', collapsedWidth: '4.5rem' });
    expect(collapsed.report.ok, JSON.stringify(collapsed.report.errors)).toBe(true);
    expect(planToHtmlCode(collapsed.plan!, manifest)).toContain('style="width:4.5rem"');
  });

  it('a token variable width survives, and non-length values are rejected', () => {
    const ok = validate({ width: 'var(--atom-container-sm)' });
    expect(ok.report.ok, JSON.stringify(ok.report.errors)).toBe(true);
    expect(planToReactCode(ok.plan!, manifest)).toContain('width="var(--atom-container-sm)"');
    expect(ok.report.usedTokens).toContain('--atom-container-sm');

    // An unregistered or color --atom-* variable would be dropped by
    // the browser, silently reverting to the default width; external
    // variables stay legal.
    for (const props of [
      { width: 'var(--atom-sidebar-width)' },
      { collapsedWidth: 'var(--atom-color-primary)' },
    ]) {
      const bad = validate(props);
      expect(bad.report.ok, JSON.stringify(props)).toBe(false);
    }
    expect(validate({ width: 'var(--brand-sidebar-width)' }).report.ok).toBe(true);

    for (const props of [
      { width: 320 },
      { width: 'wide' },
      { width: '-20rem' },
      { width: '0px' },
      { collapsedWidth: '' },
      // Collapsed wider than expanded (same unit) is a contradiction.
      { width: '4rem', collapsedWidth: '20rem' },
    ]) {
      const bad = validate(props);
      expect(bad.report.ok, JSON.stringify(props)).toBe(false);
    }
  });
});
