// Pattern audit (plan id anchor, HTML/Vue): the manifest registers `id`
// as a common prop for every component ("a plan can name the section it
// builds") and React codegen emits it, but the HTML/Vue emitter only
// kept it for group controls and the homepage primitives. A landing
// plan's Section id="pricing" (the Navbar/Footer #pricing anchor
// target), a Card/Table/Button id, and a form control's id (external
// label / error-summary link target) all vanished or were replaced by
// a generated atom-field-N in static markup — dead anchors in exactly
// the output a --no-tailwind homepage ships.
import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { planToHtmlCode, planToVueCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';
import type { AtomManifest } from '../lib/services/atomManifest';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

function validPlan(request: unknown) {
  const { plan, report } = validateCompositionRequest(request, manifest);
  expect(report.errors).toEqual([]);
  return plan!;
}

const PAGE = {
  id: 'anchor-demo',
  name: 'Anchor demo',
  root: {
    component: 'layout',
    props: { as: 'main', id: 'top' },
    children: [
      {
        component: 'section',
        props: { id: 'pricing', 'aria-label': '요금' },
        children: [
          { component: 'heading', props: { as: 'h2', id: 'pricing-title', children: '요금' } },
          {
            component: 'card',
            props: { id: 'plan-pro', children: '프로 플랜' },
          },
          {
            component: 'input',
            props: {
              id: 'email-field', label: '이메일', name: 'email',
              inputType: 'email', error: '형식이 올바르지 않습니다',
            },
          },
          {
            component: 'button',
            props: { id: 'signup-cta', variant: 'primary', children: '시작하기' },
          },
        ],
      },
    ],
  },
};

describe('plan id anchors survive HTML/Vue codegen', () => {
  it.each([
    ['html', planToHtmlCode],
    ['vue', planToVueCode],
  ] as const)('%s emits every plan id exactly once', (_format, emit) => {
    const code = emit(validPlan(PAGE), manifest);
    for (const anchor of ['top', 'pricing', 'pricing-title', 'plan-pro', 'email-field', 'signup-cta']) {
      expect(code.match(new RegExp(`id="${anchor}"`, 'g')), anchor).toHaveLength(1);
    }
  });

  it('form label/message wiring uses the plan id, not a generated one', () => {
    const code = planToHtmlCode(validPlan(PAGE), manifest);
    expect(code).toContain('<label class="atom-field-label" for="email-field">이메일');
    expect(code).toContain('aria-describedby="email-field-message"');
    expect(code).toContain('id="email-field-message"');
    expect(code).not.toContain('atom-field-1');
  });
});
