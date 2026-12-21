import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToVueCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (plan Offcanvas/Sheet HTML/Vue panel classes): React
// Offcanvas always renders a fixed panel positioned by placement
// (default right, variant-implied otherwise) and sized by size
// (default md) via shipped atom-u-* utilities; React Sheet always
// renders atom-sheet-panel plus the side/bottom panel class. The
// static emitter emitted only generic suffixes (atom-offcanvas--md
// matches no rule, placement dropped) and no sheet panel class, so a
// static drawer/sheet was an unpositioned full-width section.
const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

const html = (component: string, props: Record<string, unknown>) => {
  const result = validateCompositionRequest(
    { root: { component, props: { title: '패널', ...props } } },
    manifest,
  );
  expect(result.report.ok, JSON.stringify(result.report.errors)).toBe(true);
  return planToHtmlCode(result.plan!, manifest);
};

describe('plan offcanvas/sheet HTML/Vue panel classes', () => {
  it('a default offcanvas is a fixed right panel at md width', () => {
    const code = html('offcanvas', {});
    expect(code).toContain('atom-offcanvas-panel');
    expect(code).toContain('atom-u-fixed');
    expect(code).toContain('atom-u-right-0');
    expect(code).toContain('atom-u-w-96');
    expect(code).not.toContain('atom-offcanvas--md');
  });

  it('variant-implied placement and explicit size map to utilities', () => {
    const code = html('offcanvas', { variant: 'bottom-sheet', size: 'lg' });
    expect(code).toContain('atom-u-bottom-0');
    expect(code).toContain('atom-u-h-96');
    const left = html('offcanvas', { placement: 'left', size: 'sm' });
    expect(left).toContain('atom-u-left-0');
    expect(left).toContain('atom-u-w-72');
  });

  it('a default sheet carries the bottom panel class', () => {
    const code = html('sheet', {});
    expect(code).toContain('atom-sheet-panel');
    expect(code).toContain('atom-sheet-panel-bottom');
  });

  it('side sheet variant/type carries the side panel class', () => {
    expect(html('sheet', { variant: 'side-detail' })).toContain('atom-sheet-panel-side');
    expect(html('sheet', { componentType: 'side-drawer' })).toContain('atom-sheet-panel-side');
    expect(html('sheet', { componentType: 'floating-sheet' })).toContain('atom-sheet-panel-bottom');
  });

  it('Vue output carries the same panel classes', () => {
    const result = validateCompositionRequest(
      { root: { component: 'offcanvas', props: { title: '패널' } } },
      manifest,
    );
    expect(result.report.ok, JSON.stringify(result.report.errors)).toBe(true);
    expect(planToVueCode(result.plan!, manifest)).toContain('atom-u-right-0');
  });
});
