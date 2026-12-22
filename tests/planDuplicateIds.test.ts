// Pattern audit (plan duplicate ids): `id` is the anchor/label target a
// plan names (Section id="pricing", Input id="email"), and React/HTML/Vue
// codegen emit it verbatim — but validation never checked uniqueness
// across the plan. Two nodes sharing an id validated clean and shipped
// duplicate id attributes: #pricing anchors, label for=, and
// aria-labelledby/describedby all resolve to the first match only. The
// derived field message id ("<id>-message") could collide the same way.
import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';
import { planToHtmlCode, planToVueCode } from '../lib/services/planCodegen';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

describe('plan validation rejects duplicate node ids', () => {
  it('two sections with the same anchor id fail, naming the first use', () => {
    const { plan, report } = validateCompositionRequest(
      {
        title: '랜딩',
        root: {
          component: 'layout',
          props: { as: 'main' },
          children: [
            { component: 'section', props: { id: 'pricing', 'aria-label': '요금' } },
            { component: 'section', props: { id: 'pricing', 'aria-label': '요금 안내' } },
          ],
        },
      },
      manifest,
    );
    expect(plan).toBeNull();
    const dup = report.errors.find((e) => e.code === 'duplicate-id');
    expect(dup).toBeDefined();
    expect(dup!.path).toBe('root.children[1].props.id');
    expect(dup!.message).toContain('"pricing"');
    expect(dup!.message).toContain('root.children[0].props.id');
  });

  it('a form control id colliding with a heading id fails', () => {
    const { report } = validateCompositionRequest(
      {
        title: '가입',
        root: {
          component: 'container',
          children: [
            { component: 'heading', props: { as: 'h2', id: 'email', children: '이메일' } },
            { component: 'input', props: { id: 'email', label: '이메일', name: 'email' } },
          ],
        },
      },
      manifest,
    );
    expect(report.errors.some((e) => e.code === 'duplicate-id')).toBe(true);
  });

  it('an id colliding with a derived field message id fails', () => {
    const { report } = validateCompositionRequest(
      {
        title: '가입',
        root: {
          component: 'container',
          children: [
            {
              component: 'input',
              props: { id: 'email', label: '이메일', name: 'email', error: '형식이 올바르지 않습니다' },
            },
            { component: 'text', props: { id: 'email-message', children: '안내' } },
          ],
        },
      },
      manifest,
    );
    const dup = report.errors.find((e) => e.code === 'duplicate-id');
    expect(dup).toBeDefined();
    expect(dup!.message).toContain('"email-message"');
  });

  it('unique ids across the plan still validate', () => {
    const { plan, report } = validateCompositionRequest(
      {
        title: '랜딩',
        root: {
          component: 'layout',
          props: { as: 'main', id: 'top' },
          children: [
            { component: 'section', props: { id: 'pricing', 'aria-label': '요금' } },
            { component: 'section', props: { id: 'faq', 'aria-label': '자주 묻는 질문' } },
            {
              component: 'input',
              props: { id: 'email', label: '이메일', name: 'email', helperText: '업무용 이메일' },
            },
          ],
        },
      },
      manifest,
    );
    expect(report.errors).toEqual([]);
    expect(plan).not.toBeNull();
  });

  it('an id colliding with a derived token-select datalist id fails', () => {
    const { report } = validateCompositionRequest(
      {
        title: '토큰',
        root: {
          component: 'container',
          children: [
            {
              component: 'token-select',
              props: { id: 'brand', label: '브랜드', options: '--atom-color-primary:Primary' },
            },
            { component: 'text', props: { id: 'brand-options', children: '안내' } },
          ],
        },
      },
      manifest,
    );
    const dup = report.errors.find((e) => e.code === 'duplicate-id');
    expect(dup).toBeDefined();
    expect(dup!.message).toContain('"brand-options"');
  });

  it('generated field ids skip ids the plan already claims', () => {
    const { plan, report } = validateCompositionRequest(
      {
        title: '가입',
        root: {
          component: 'container',
          children: [
            { component: 'section', props: { id: 'atom-field-1', 'aria-label': '가입' } },
            { component: 'input', props: { label: '이메일', name: 'email', helperText: '업무용 이메일' } },
          ],
        },
      },
      manifest,
    );
    expect(report.errors).toEqual([]);
    for (const code of [planToHtmlCode(plan!, manifest), planToVueCode(plan!, manifest)]) {
      expect(code.match(/ id="atom-field-1"/g)).toHaveLength(1);
      expect(code).toContain('<label class="atom-field-label" for="atom-field-2">이메일');
      expect(code).toContain('id="atom-field-2-message"');
    }
  });

  it('generated datalist ids skip ids the plan already claims', () => {
    const { plan, report } = validateCompositionRequest(
      {
        title: '토큰',
        root: {
          component: 'container',
          children: [
            { component: 'section', props: { id: 'atom-token-options-1', 'aria-label': '토큰' } },
            { component: 'token-select', props: { options: '--atom-color-primary:Primary' } },
          ],
        },
      },
      manifest,
    );
    expect(report.errors).toEqual([]);
    for (const code of [planToHtmlCode(plan!, manifest), planToVueCode(plan!, manifest)]) {
      expect(code.match(/ id="atom-token-options-1"/g)).toHaveLength(1);
      expect(code).toContain('list="atom-token-options-2"');
      expect(code).toContain('<datalist id="atom-token-options-2">');
    }
  });
});
