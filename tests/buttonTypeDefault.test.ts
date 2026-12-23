import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { Sheet } from '../components/ui/Sheet';
import type { AtomManifest } from '../lib/services/atomManifest';
import { COMPONENT_CONTENT_PROPS } from '../lib/services/atomManifest';
import { planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (button submission): every internal raw <button> already
// carried type="button", but Button itself had no type at all — and HTML
// buttons default to type="submit" inside a form. So <Button>취소</Button>,
// the Modal/Sheet trigger and the Sheet close button all submitted the
// surrounding form. Plans could not express submission either: plan `type`
// is the design type, so the login template's 로그인 button had no way to
// say "this one submits".
const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

describe('Button does not submit forms by default', () => {
  it('defaults to type="button" and keeps explicit submit/reset', () => {
    const plain = renderToStaticMarkup(React.createElement(Button, null, '취소'));
    expect(plain).toContain('type="button"');
    const submit = renderToStaticMarkup(
      React.createElement(Button, { type: 'submit' }, '저장'),
    );
    expect(submit).toContain('type="submit"');
    expect(submit).not.toContain('type="button"');
  });

  it('dialog trigger and close buttons built on Button do not submit', () => {
    const modal = renderToStaticMarkup(
      React.createElement(Modal, { trigger: '열기', title: '제목' } as never, '내용'),
    );
    expect(modal).toContain('type="button"');
    const sheet = renderToStaticMarkup(
      React.createElement(Sheet, { trigger: '열기', title: '제목', defaultIsOpen: true } as never, '내용'),
    );
    expect(sheet).not.toContain('type="submit"');
    expect(sheet.match(/type="button"/g)?.length).toBeGreaterThanOrEqual(2);
  });

  it('manifest exposes buttonType and plans validate/codegen it', () => {
    expect(COMPONENT_CONTENT_PROPS.button).toContain('buttonType');
    const { plan, report } = validateCompositionRequest(
      { root: { component: 'container', props: { as: 'form' }, children: [{ component: 'button', props: { children: '로그인', buttonType: 'submit' } }] } },
      manifest,
    );
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    expect(planToReactCode(plan!, manifest)).toContain('type="submit"');

    const bad = validateCompositionRequest(
      { root: { component: 'button', props: { children: '로그인', buttonType: 'submt' } } },
      manifest,
    );
    expect(bad.report.ok).toBe(false);
    expect(bad.report.errors.some((e) => e.path.endsWith('props.buttonType'))).toBe(true);
  });

  it('login and settings templates mark only the save action as submit', () => {
    for (const id of ['login', 'settings']) {
      const template = JSON.parse(
        fs.readFileSync(path.join(REPO, `templates/${id}.template.json`), 'utf-8'),
      );
      const { plan, report } = validateCompositionRequest(template, manifest);
      expect(report.ok, `${id}: ${JSON.stringify(report.errors)}`).toBe(true);
      const code = planToReactCode(plan!, manifest);
      expect(code.match(/type="submit"/g), id).toHaveLength(1);
    }
  });
});
