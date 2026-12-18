import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode, planToVueCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

// Textarea gained autoResize/maxRows (long text no longer trapped in a
// fixed-height inner scroll), but the plan surface did not: neither prop
// was registered in the manifest, so a composition plan asking for an
// auto-growing comment field was rejected as an unknown prop, and the
// generated screen silently kept the fixed height.
function planOf(props: Record<string, unknown>) {
  return validateCompositionRequest(
    { id: 'comment', root: { component: 'textarea', props } },
    manifest,
  );
}

describe('plan textarea autoResize/maxRows', () => {
  it('accepts autoResize and maxRows and emits them in React/Vue code', () => {
    const { plan, report } = planOf({ label: '댓글', rows: 2, autoResize: true, maxRows: 8 });
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    const react = planToReactCode(plan!, manifest);
    expect(react).toContain('autoResize');
    expect(react).toContain('maxRows={8}');
    const vue = planToVueCode(plan!, manifest);
    expect(vue).toContain('data-auto-resize="true"');
    expect(vue).toContain('data-max-rows="8"');
  });

  it('maxRows alone implies auto-resize in HTML data attributes', () => {
    const { plan, report } = planOf({ label: '댓글', maxRows: 6 });
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    const html = planToHtmlCode(plan!, manifest);
    expect(html).toContain('data-auto-resize="true"');
    expect(html).toContain('data-max-rows="6"');
  });

  it('type-checks autoResize as boolean and maxRows as a whole number >= 1', () => {
    expect(planOf({ label: '댓글', autoResize: 'true' }).report.ok).toBe(false);
    expect(planOf({ label: '댓글', maxRows: '여덟' }).report.ok).toBe(false);
    expect(planOf({ label: '댓글', maxRows: 0 }).report.ok).toBe(false);
    expect(planOf({ label: '댓글', maxRows: 2.5 }).report.ok).toBe(false);
  });

  it('rejects maxRows below the rows floor (default floor 2)', () => {
    const bad = planOf({ label: '댓글', rows: 5, maxRows: 3 });
    expect(bad.report.ok).toBe(false);
    expect(JSON.stringify(bad.report.errors)).toContain('maxRows');
    expect(planOf({ label: '댓글', maxRows: 1 }).report.ok).toBe(false);
    expect(planOf({ label: '댓글', rows: 1, maxRows: 1 }).report.ok).toBe(true);
    expect(planOf({ label: '댓글', rows: 3, maxRows: 3 }).report.ok).toBe(true);
  });

  it('rejects autoResize=false combined with maxRows (maxRows implies it)', () => {
    const bad = planOf({ label: '댓글', autoResize: false, maxRows: 8 });
    expect(bad.report.ok).toBe(false);
    expect(JSON.stringify(bad.report.errors)).toContain('autoResize');
  });
});
