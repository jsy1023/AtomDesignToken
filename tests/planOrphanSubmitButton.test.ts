import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Core-flow gap (mobile reservation scene): a plan could declare named,
// required fields and a submit button outside any form and still pass
// validation. The generated prototype renders <section> + type="submit",
// so clicking the button (and Enter in a field) does nothing and the
// required validation never runs — a dead primary action reported as
// success. A submit/reset button must belong to a form: either nested in
// a container/layout with as="form", or associated through its `form`
// prop naming that form's id.
const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

const validate = (root: unknown) => validateCompositionRequest({ root }, manifest);

describe('plan validation rejects submit/reset buttons with no form', () => {
  it('an orphan submit button fails', () => {
    const { plan, report } = validate({
      component: 'container',
      children: [
        { component: 'input', props: { label: '이름', name: 'name', required: true } },
        { component: 'button', props: { children: '예약 확정', buttonType: 'submit' } },
      ],
    });
    expect(plan).toBeNull();
    expect(report.errors.some((e) => e.code === 'orphan-submit-button')).toBe(true);
  });

  it('an orphan reset button fails', () => {
    const { report } = validate({
      component: 'container',
      children: [{ component: 'button', props: { children: '초기화', buttonType: 'reset' } }],
    });
    expect(report.ok).toBe(false);
    expect(report.errors.some((e) => e.code === 'orphan-submit-button')).toBe(true);
  });

  it('a submit button inside an as="form" wrapper passes', () => {
    const { report } = validate({
      component: 'container',
      props: { as: 'form' },
      children: [
        { component: 'input', props: { label: '이름', name: 'name', required: true } },
        { component: 'button', props: { children: '예약 확정', buttonType: 'submit' } },
      ],
    });
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
  });

  it('a submit button associated by form prop to a form id passes (forward reference)', () => {
    const { report } = validate({
      component: 'container',
      children: [
        { component: 'button', props: { children: '예약 확정', buttonType: 'submit', form: 'reserve-form' } },
        {
          component: 'container',
          props: { as: 'form', id: 'reserve-form' },
          children: [{ component: 'input', props: { label: '이름', name: 'name', required: true } }],
        },
      ],
    });
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
  });

  it('a form prop naming no form in the plan fails', () => {
    const missing = validate({
      component: 'container',
      children: [
        { component: 'button', props: { children: '예약 확정', buttonType: 'submit', form: 'no-such-form' } },
      ],
    });
    expect(missing.report.ok).toBe(false);
    expect(missing.report.errors.some((e) => e.code === 'orphan-submit-button')).toBe(true);

    const nonForm = validate({
      component: 'container',
      props: { id: 'reserve-form' },
      children: [
        { component: 'button', props: { children: '예약 확정', buttonType: 'submit', form: 'reserve-form' } },
      ],
    });
    expect(nonForm.report.ok).toBe(false);
    expect(nonForm.report.errors.some((e) => e.code === 'orphan-submit-button')).toBe(true);
  });

  it('a dangling form prop fails even inside a form (the attribute overrides ancestry)', () => {
    const { report } = validate({
      component: 'container',
      props: { as: 'form' },
      children: [
        { component: 'button', props: { children: '예약 확정', buttonType: 'submit', form: 'no-such-form' } },
      ],
    });
    expect(report.ok).toBe(false);
    expect(report.errors.some((e) => e.code === 'orphan-submit-button')).toBe(true);
  });

  it('a plain button outside a form stays legal', () => {
    const { report } = validate({
      component: 'container',
      children: [{ component: 'button', props: { children: '더 보기' } }],
    });
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
  });
});
