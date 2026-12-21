import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToVueCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;
const read = (p: string) => fs.readFileSync(path.join(__dirname, '..', p), 'utf-8');

function codeOf(component: string, props: Record<string, unknown>) {
  const { plan, report } = validateCompositionRequest(
    { root: { component, props } },
    manifest,
  );
  expect(report.ok, JSON.stringify(report.errors)).toBe(true);
  return { html: planToHtmlCode(plan!, manifest), vue: planToVueCode(plan!, manifest) };
}

// Static HTML/Vue markup cannot use the native disabled attribute on a
// <figure> (chart), a <summary> (accordion) or a link-less <span>
// (bottom-nav tab), so the emitter carries aria-disabled="true". React
// paints those states (chart opacity-40 + pointer-events-none, accordion
// trigger :disabled color, bottom-nav Button :disabled opacity), but the
// shipped CSS had no [aria-disabled="true"] rule for these three, so the
// static versions looked fully enabled.
describe('plan HTML/Vue aria-disabled states carry paint', () => {
  it('emits aria-disabled for chart, accordion item and bottom-nav tab', () => {
    const chart = codeOf('chart', { data: '월:10, 화:20', disabled: true });
    expect(chart.html).toContain('aria-disabled="true"');
    expect(chart.vue).toContain('aria-disabled="true"');
    const accordion = codeOf('accordion', { items: 'disabled:자주 묻는 질문, 배송 안내' });
    expect(accordion.html).toContain('aria-disabled="true"');
    const bottomNav = codeOf('bottom-nav', { items: 'home:홈, disabled:search:검색' });
    expect(bottomNav.html).toContain('aria-disabled="true"');
  });

  it('ships aria-disabled paint rules in source and bundled CSS', () => {
    for (const css of [read('css/base/surfaces.css'), read('css/atom-ui.css')]) {
      expect(css).toMatch(/\.atom-chart\[aria-disabled="true"\]\s*\{[^}]*opacity:\s*0\.4/);
      expect(css).toMatch(/\.atom-chart\[aria-disabled="true"\]\s*\{[^}]*pointer-events:\s*none/);
      expect(css).toMatch(
        /\.atom-accordion-trigger\[aria-disabled="true"\]\s*\{[^}]*cursor:\s*not-allowed/,
      );
      expect(css).toMatch(
        /\.atom-bottom-nav-item\[aria-disabled="true"\]\s*\{[^}]*opacity:/,
      );
    }
  });
});
