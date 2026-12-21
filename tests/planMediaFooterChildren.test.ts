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

// React Media renders children inside the frame when there is no src
// (video/code/custom surface) and React Footer renders children between
// the link columns and the copyright bar, but neither is registered
// with a default slot, so a plan cannot nest nodes in either — the
// homepage primitives added in Task 2 missed the slot registration
// every other container component has.
describe('plan media/footer child nodes', () => {
  const request = {
    id: 'landing',
    root: {
      component: 'container',
      children: [
        {
          component: 'media',
          props: { caption: '제품 화면', bordered: true },
          children: [{ component: 'text', props: { children: '데모 영상 자리' } }],
        },
        {
          component: 'footer',
          props: { brand: 'Atom', copyright: '© 2026 Atom' },
          children: [{ component: 'text', props: { children: '뉴스레터 구독' } }],
        },
      ],
    },
  };

  it('validates media/footer children as default-slot nodes', () => {
    const { report } = validateCompositionRequest(request, manifest);
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
  });

  it('rejects media src plus child nodes (children would silently drop)', () => {
    const { report } = validateCompositionRequest(
      {
        id: 'bad',
        root: {
          component: 'media',
          props: { src: '/shot.png', alt: '화면' },
          children: [{ component: 'text', props: { children: 'x' } }],
        },
      },
      manifest,
    );
    expect(report.ok).toBe(false);
  });

  it('generates the children in React/HTML/Vue', () => {
    const { plan, report } = validateCompositionRequest(request, manifest);
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    const react = planToReactCode(plan!, manifest);
    expect(react).toContain('데모 영상 자리');
    expect(react).toContain('뉴스레터 구독');
    const html = planToHtmlCode(plan!, manifest);
    expect(html).toContain('데모 영상 자리');
    expect(html).toContain('뉴스레터 구독');
    // Footer children sit before the copyright bar, like React Footer.
    expect(html.indexOf('뉴스레터 구독')).toBeLessThan(html.indexOf('© 2026 Atom'));
    const vue = planToVueCode(plan!, manifest);
    expect(vue).toContain('데모 영상 자리');
    expect(vue).toContain('뉴스레터 구독');
  });
});
