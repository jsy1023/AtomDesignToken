import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (plan display/action toggle props): Button
// disabled/loading/isIconOnly, Chart showGrid/showPoints/showLabels/
// showTooltip/disabled, Breadcrumb separator and TokenSelect
// showColorSwatch/showVarId/showValueBadge are real component props, but
// none were registered in the manifest, so a plan rejected them as
// unknown props. A generated screen could not disable or spin its submit
// button, declutter a chart, change the breadcrumb divider, or hide
// token-select decorations: everything reverted to defaults.
const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

const validate = (component: string, props: Record<string, unknown>) =>
  validateCompositionRequest({ root: { component, props } }, manifest);

describe('plan display/action toggle props', () => {
  it('a loading icon-only button and a disabled button survive both codegens', () => {
    const loading = validate('button', { loading: true, isIconOnly: true, children: '저장' });
    expect(loading.report.ok, JSON.stringify(loading.report.errors)).toBe(true);
    const react = planToReactCode(loading.plan!, manifest);
    expect(react).toContain('loading={true}');
    expect(react).toContain('isIconOnly={true}');
    const html = planToHtmlCode(loading.plan!, manifest);
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('data-icon-only="true"');
    // A loading button must not submit twice from static markup either.
    expect(html).toContain('disabled');

    const disabled = validate('button', { disabled: true, children: '삭제' });
    expect(disabled.report.ok, JSON.stringify(disabled.report.errors)).toBe(true);
    expect(planToReactCode(disabled.plan!, manifest)).toContain('disabled={true}');
    expect(planToHtmlCode(disabled.plan!, manifest)).toContain('disabled');
  });

  it('chart display toggles and disabled state survive both codegens', () => {
    const chart = validate('chart', {
      data: '1월:120, 2월:180',
      showGrid: false,
      showPoints: false,
      showLabels: false,
      showTooltip: false,
      disabled: true,
    });
    expect(chart.report.ok, JSON.stringify(chart.report.errors)).toBe(true);
    const react = planToReactCode(chart.plan!, manifest);
    for (const prop of ['showGrid', 'showPoints', 'showLabels', 'showTooltip', 'disabled']) {
      expect(react).toContain(`${prop}={${prop === 'disabled' ? 'true' : 'false'}}`);
    }
    const html = planToHtmlCode(chart.plan!, manifest);
    expect(html).toContain('data-show-grid="false"');
    expect(html).toContain('data-show-points="false"');
    expect(html).toContain('data-show-labels="false"');
    expect(html).toContain('data-show-tooltip="false"');
    expect(html).toContain('aria-disabled="true"');
  });

  it('breadcrumb separator and token-select display toggles survive both codegens', () => {
    const crumb = validate('breadcrumb', { items: '홈:/, 설정', separator: '›' });
    expect(crumb.report.ok, JSON.stringify(crumb.report.errors)).toBe(true);
    expect(planToReactCode(crumb.plan!, manifest)).toContain('separator="›"');
    expect(planToHtmlCode(crumb.plan!, manifest)).toContain('data-separator="›"');

    const token = validate('token-select', {
      label: '색상 토큰',
      showColorSwatch: false,
      showVarId: false,
      showValueBadge: false,
    });
    expect(token.report.ok, JSON.stringify(token.report.errors)).toBe(true);
    const react = planToReactCode(token.plan!, manifest);
    expect(react).toContain('showColorSwatch={false}');
    expect(react).toContain('showVarId={false}');
    expect(react).toContain('showValueBadge={false}');
    const html = planToHtmlCode(token.plan!, manifest);
    expect(html).toContain('data-show-color-swatch="false"');
    expect(html).toContain('data-show-var-id="false"');
    expect(html).toContain('data-show-value-badge="false"');
  });

  it('rejects non-boolean toggles and a non-string separator', () => {
    expect(validate('button', { loading: 'true' }).report.ok).toBe(false);
    expect(validate('button', { isIconOnly: 'true' }).report.ok).toBe(false);
    expect(validate('chart', { showGrid: 'false' }).report.ok).toBe(false);
    expect(validate('token-select', { showVarId: 'false' }).report.ok).toBe(false);
    expect(validate('breadcrumb', { separator: 42 }).report.ok).toBe(false);
    expect(validate('breadcrumb', { separator: '' }).report.ok).toBe(false);
  });
});
