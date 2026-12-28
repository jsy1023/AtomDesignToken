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

// React Button/Input treat status="disabled"|"loading" as functionally
// disabled (Button.tsx isActuallyDisabled, Input.tsx likewise) and Badge
// treats status="disabled" as inert. The HTML/Vue emitter only wrote the
// atom-status--* class (opacity + pointer-events:none), so a disabled
// submit button/input/link still worked by keyboard in static markup.
function plan(root: Record<string, unknown>) {
  const { plan: validated, report } = validateCompositionRequest(
    { id: 'pay', name: '결제', root },
    manifest,
  );
  expect(report.ok, JSON.stringify(report.errors)).toBe(true);
  return validated!;
}

const payPlan = () => plan({
  component: 'container',
  props: { as: 'form', id: 'pay-form' },
  children: [
    { component: 'input', props: { label: '금액', name: 'amount', defaultValue: '10000', status: 'disabled' } },
    { component: 'button', props: { children: '결제하기', buttonType: 'submit', status: 'disabled' } },
    { component: 'button', props: { children: '외부 이동', href: 'https://example.com/pay', status: 'loading' } },
  ],
});

describe('plan status disabled/loading in HTML/Vue', () => {
  it('functionally disables input and submit button, drops loading link href', () => {
    for (const code of [planToHtmlCode(payPlan(), manifest), planToVueCode(payPlan(), manifest)]) {
      expect(code).toMatch(/<input[^>]*\bdisabled\b/);
      expect(code).toMatch(/<button[^>]*type="submit"[^>]*\bdisabled\b/);
      expect(code).not.toContain('href="https://example.com/pay"');
      expect(code).toMatch(/<a[^>]*aria-disabled="true"[^>]*tabindex="-1"[^>]*aria-busy="true"/);
    }
  });

  it('loading button is disabled with aria-busy; hover status stays live', () => {
    const loading = planToHtmlCode(
      plan({ component: 'button', props: { children: '저장', status: 'loading' } }),
      manifest,
    );
    expect(loading).toMatch(/<button[^>]*\bdisabled\b[^>]*aria-busy="true"/);
    const hover = planToHtmlCode(
      plan({ component: 'button', props: { children: '저장', status: 'hover' } }),
      manifest,
    );
    expect(hover).not.toMatch(/<button[^>]*\bdisabled\b/);
  });

  it('badge status=disabled is inert like React (link and remove button)', () => {
    const link = planToHtmlCode(
      plan({ component: 'badge', props: { children: '태그', href: 'https://example.com/tag', status: 'disabled' } }),
      manifest,
    );
    expect(link).not.toContain('href="https://example.com/tag"');
    expect(link).toContain('aria-disabled="true"');
    const removable = planToHtmlCode(
      plan({ component: 'badge', props: { children: '태그', removable: true, status: 'disabled' } }),
      manifest,
    );
    expect(removable).toMatch(/atom-badge-remove"[^>]*\bdisabled\b/);
  });
});
