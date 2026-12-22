import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToVueCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

function codeOf(component: string, props: Record<string, unknown>) {
  const { plan, report } = validateCompositionRequest(
    { root: { component, props } },
    manifest,
  );
  expect(report.ok, JSON.stringify(report.errors)).toBe(true);
  return { html: planToHtmlCode(plan!, manifest), vue: planToVueCode(plan!, manifest) };
}

// React Nav/Navbar paint their containers with atom-u-* utilities
// (flex/orientation, pills/segmented/tabs container, fluid width;
// sticky/relative, default bottom border, surface background). The
// HTML/Vue emitter only wrote atom-nav--<variant> (scoped variables,
// no paint in shipped CSS) and data-* attributes, so a static pills
// nav had no container and a sticky navbar neither stuck nor showed
// its border/surface.
describe('plan HTML/Vue nav and navbar carry container paint', () => {
  it('nav variant containers, orientation and fluid', () => {
    const pills = codeOf('nav', { variant: 'pills', children: '전체' });
    for (const code of [pills.html, pills.vue]) {
      expect(code).toContain('atom-nav--pills');
      expect(code).toContain('atom-u-flex atom-u-flex-row atom-u-items-center');
      expect(code).toContain('atom-u-p-1-5 atom-u-rounded-radius atom-u-bg-bg-secondary-60');
      expect(code).toContain('atom-u-border atom-u-border-border-subtle atom-u-flex-wrap');
    }
    const segmented = codeOf('nav', { variant: 'segmented', orientation: 'vertical', fluid: true, children: '전체' });
    expect(segmented.html).toContain('atom-u-flex atom-u-flex-col');
    expect(segmented.html).toContain('atom-u-p-1 atom-u-rounded-radius atom-u-bg-bg-secondary-80');
    expect(segmented.html).toContain('atom-u-w-full');
    const tabs = codeOf('nav', { variant: 'tabs', children: '전체' });
    expect(tabs.html).toContain('atom-u-border-b atom-u-border-border-subtle atom-u-gap-6');
    const plain = codeOf('nav', { children: '전체' });
    expect(plain.html).toContain('atom-nav--default');
    expect(plain.html).toContain('atom-u-gap-1');
    expect(plain.html).not.toContain('atom-u-w-full');
  });

  it('navbar sticky/border defaults and opt-outs', () => {
    const sticky = codeOf('navbar', { sticky: true, children: '로고' });
    for (const code of [sticky.html, sticky.vue]) {
      expect(code).toContain('atom-u-sticky atom-u-top-0 atom-u-z-40');
      expect(code).toContain('atom-u-border-b atom-u-border-border-subtle');
      expect(code).toContain('atom-u-bg-bg-primary atom-u-w-full atom-u-transition-colors');
    }
    const plain = codeOf('navbar', { bordered: false, children: '로고' });
    expect(plain.html).toContain('atom-u-relative');
    expect(plain.html).not.toContain('atom-u-border-b');
    expect(plain.html).not.toContain('atom-u-sticky');
  });
});

// A named landmark used to carry aria-label twice: renderHtmlNode
// pre-pushed it into attrs for navbar/nav/sidebar and the generic
// container emitter appended it again. Duplicate attributes are
// invalid HTML (browsers keep the first) and break Vue template
// compilation, so the shipped landing-saas HTML was malformed.
describe('plan HTML/Vue landmark aria-label appears once', () => {
  it('navbar, nav and sidebar with an explicit name', () => {
    for (const component of ['navbar', 'nav', 'sidebar']) {
      const { html, vue } = codeOf(component, { 'aria-label': '주 메뉴', children: '로고' });
      for (const code of [html, vue]) {
        expect(code.match(/aria-label=/g), component).toHaveLength(1);
        expect(code).toContain('aria-label="주 메뉴"');
      }
    }
  });

  it('nav and sidebar keep their locale default name when unnamed', () => {
    expect(codeOf('nav', { children: '전체' }).html).toContain('aria-label="탐색"');
    expect(codeOf('sidebar', { children: '메뉴' }).html).toContain('aria-label="사이드바"');
  });
});
