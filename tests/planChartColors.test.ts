import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (plan Chart colors): strokeColor/fillColor/gridColor are
// real Chart props bound to tokens in the studio, but the manifest did
// not register them, so a plan rejected them as unknown props and every
// generated chart reverted to the variant default colors.
const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

const validate = (props: Record<string, unknown>) =>
  validateCompositionRequest(
    { root: { component: 'chart', props: { data: '1월:10, 2월:20', ...props } } },
    manifest,
  );

describe('plan chart colors', () => {
  it('token-variable colors survive both codegens', () => {
    const result = validate({
      strokeColor: 'var(--atom-color-success)',
      fillColor: 'var(--atom-palette-emerald-700)',
      gridColor: 'var(--atom-palette-gray-200)',
    });
    expect(result.report.ok, JSON.stringify(result.report.errors)).toBe(true);
    const react = planToReactCode(result.plan!, manifest);
    expect(react).toContain('strokeColor="var(--atom-color-success)"');
    expect(react).toContain('fillColor="var(--atom-palette-emerald-700)"');
    expect(react).toContain('gridColor="var(--atom-palette-gray-200)"');
    const html = planToHtmlCode(result.plan!, manifest);
    expect(html).toContain('data-stroke-color="var(--atom-color-success)"');
    expect(html).toContain('data-fill-color="var(--atom-palette-emerald-700)"');
    expect(html).toContain('data-grid-color="var(--atom-palette-gray-200)"');
  });

  it('unknown or non-color atom tokens are rejected, used tokens recorded', () => {
    // A typo'd --atom-* variable used to validate and reach the
    // generated chart as an undefined paint; a length token is the
    // same silent break. External (non-atom) variables stay legal,
    // like token-select options.
    for (const props of [
      { strokeColor: 'var(--atom-color-primay)' },
      { fillColor: 'var(--atom-space-4)' },
      { gridColor: 'var(--atom-shadow-md)' },
    ]) {
      const bad = validate(props);
      expect(bad.report.ok, JSON.stringify(props)).toBe(false);
    }
    const ok = validate({
      strokeColor: 'var(--atom-color-primary)',
      fillColor: 'var(--brand-chart-fill)',
    });
    expect(ok.report.ok, JSON.stringify(ok.report.errors)).toBe(true);
    expect(ok.report.usedTokens).toContain('--atom-color-primary');
  });

  it('raw colors and non-strings are rejected (token variables only)', () => {
    for (const props of [
      { strokeColor: '#ff0000' },
      { fillColor: 'red' },
      { gridColor: 'rgb(0, 0, 0)' },
      { strokeColor: '--atom-color-primary' },
      { strokeColor: '' },
      { fillColor: 123 },
    ]) {
      const bad = validate(props);
      expect(bad.report.ok, JSON.stringify(props)).toBe(false);
    }
  });
});
