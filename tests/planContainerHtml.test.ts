import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToVueCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

// The shipped CSS caps container width via .atom-container-<size>
// (single dash, css/base/layout.css), but the HTML/Vue emitter used the
// generic axis rule and emitted atom-container--<size>, which no rule
// styles. With no size it emitted nothing, while React defaults to xl.
// gutters=false / center=false only survived as data attributes, so the
// base .atom-container gutters and auto margins stayed in static markup.
function containerPlan(props: Record<string, unknown>) {
  const { plan, report } = validateCompositionRequest(
    {
      id: 'home',
      root: {
        component: 'container',
        props,
        children: [{ component: 'text', props: { children: '본문' } }],
      },
    },
    manifest,
  );
  expect(report.ok, JSON.stringify(report.errors)).toBe(true);
  return plan!;
}

describe('plan container HTML/Vue classes', () => {
  it('emits the shipped single-dash size class, not --<size>', () => {
    const html = planToHtmlCode(containerPlan({ size: 'md' }), manifest);
    expect(html).toContain('atom-container-md');
    expect(html).not.toContain('atom-container--md');
    const vue = planToVueCode(containerPlan({ size: 'lg' }), manifest);
    expect(vue).toContain('atom-container-lg');
    expect(vue).not.toContain('atom-container--lg');
  });

  it('defaults to xl like the React component when size is omitted', () => {
    const html = planToHtmlCode(containerPlan({}), manifest);
    expect(html).toContain('atom-container-xl');
  });

  it('gutters=false and center=false emit override classes with shipped CSS', () => {
    const html = planToHtmlCode(
      containerPlan({ gutters: false, center: false }),
      manifest,
    );
    expect(html).toContain('atom-container-no-gutters');
    expect(html).toContain('atom-container-no-center');
    const layoutCss = fs.readFileSync(
      path.join(REPO, 'css/base/layout.css'),
      'utf-8',
    );
    const bundleCss = fs.readFileSync(
      path.join(REPO, 'css/atom-ui.css'),
      'utf-8',
    );
    for (const css of [layoutCss, bundleCss]) {
      expect(css).toMatch(/\.atom-container-no-gutters\s*\{[^}]*padding-inline/);
      expect(css).toMatch(/\.atom-container-no-center\s*\{[^}]*margin-inline/);
    }
  });

  it('keeps variant/type double-dash classes alongside the size class', () => {
    const html = planToHtmlCode(
      containerPlan({ size: 'sm', variant: 'surface', componentType: 'bordered' }),
      manifest,
    );
    expect(html).toContain('atom-container-sm');
    expect(html).toContain('atom-container--surface');
    expect(html).toContain('atom-container--bordered');
  });
});
