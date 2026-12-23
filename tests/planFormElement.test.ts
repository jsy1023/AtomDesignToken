import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode, planToVueCode } from '../lib/services/planCodegen';
import {
  planCompositionAssembly,
  validateCompositionRequest,
} from '../packages/figma-plugin/src/compositionPlan';
import { validateAtomManifest } from '../packages/figma-plugin/src/manifestSync';

// Core-flow gap (mobile reservation scene): a plan could declare named,
// required fields and a submit button, yet there was no way to assemble
// them into a <form> — Container/Layout `as` rejected "form", so the
// generated prototype's submit/Enter did nothing and required validation
// never ran. Shipped templates (login/settings/ai-chat/onboarding) had
// the same orphan submit buttons.
const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

const reservation = {
  id: 'reserve',
  name: '모바일 예약',
  root: {
    component: 'container',
    props: { as: 'form' },
    children: [
      { component: 'input', props: { label: '이름', name: 'name', required: true } },
      { component: 'button', props: { children: '예약 확정', buttonType: 'submit' } },
    ],
  },
};

describe('plan form element (container/layout as="form")', () => {
  it('assembles fields and the submit button inside a real form in every format', () => {
    const result = validateCompositionRequest(reservation, manifest);
    expect(result.report.ok, JSON.stringify(result.report.errors)).toBe(true);
    expect(planToReactCode(result.plan!, manifest)).toContain('<Container as="form">');
    const html = planToHtmlCode(result.plan!, manifest);
    expect(html).toContain('<form class="atom-container');
    expect(html).toContain('</form>');
    expect(planToVueCode(result.plan!, manifest)).toContain('<form class="atom-container');
  });

  it('rejects a form nested inside another form', () => {
    const nested = validateCompositionRequest({
      root: {
        component: 'container',
        props: { as: 'form' },
        children: [{ component: 'layout', props: { as: 'form' }, children: [] }],
      },
    }, manifest);
    expect(nested.report.ok).toBe(false);
    expect(nested.report.errors.some((e) => e.code === 'nested-form')).toBe(true);
  });

  it('scopes duplicate-name checks to the enclosing form', () => {
    const twoForms = validateCompositionRequest({
      root: {
        component: 'container',
        children: [
          {
            component: 'container',
            props: { as: 'form' },
            children: [{ component: 'input', props: { label: '검색', name: 'q' } }],
          },
          {
            component: 'container',
            props: { as: 'form' },
            children: [{ component: 'input', props: { label: '검색', name: 'q' } }],
          },
        ],
      },
    }, manifest);
    expect(twoForms.report.ok, JSON.stringify(twoForms.report.errors)).toBe(true);

    const sameForm = validateCompositionRequest({
      root: {
        component: 'container',
        props: { as: 'form' },
        children: [
          { component: 'input', props: { label: '이름', name: 'name' } },
          { component: 'input', props: { label: '이메일', name: 'name' } },
        ],
      },
    }, manifest);
    expect(sameForm.report.ok).toBe(false);
    expect(sameForm.report.errors.some((e) => e.code === 'duplicate-name')).toBe(true);
  });

  it('treats the semantic element as code-only in the Figma dry-run', () => {
    const result = validateCompositionRequest(reservation, manifest);
    expect(result.report.ok).toBe(true);
    const assembly = planCompositionAssembly(result.plan!, validateAtomManifest(manifest).manifest!, []);
    expect(assembly.unappliedContentProps.some((p) => p.prop === 'as')).toBe(false);
    expect(assembly.codeOnlyContentProps.some((p) => p.prop === 'as')).toBe(true);
  });

  it('shipped templates with a submit button wrap it in a form', () => {
    for (const name of ['ai-chat', 'login', 'onboarding-wizard', 'settings']) {
      const template = JSON.parse(
        fs.readFileSync(path.join(__dirname, '..', 'templates', `${name}.template.json`), 'utf-8'),
      );
      expect(template.root.props?.as, name).toBe('form');
      const result = validateCompositionRequest(template, manifest);
      expect(result.report.ok, `${name}: ${JSON.stringify(result.report.errors)}`).toBe(true);
    }
  });
});
