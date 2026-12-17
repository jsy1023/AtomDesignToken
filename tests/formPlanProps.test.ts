import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

function templateCode(id: string): string {
  const template = JSON.parse(
    fs.readFileSync(path.join(REPO, `templates/${id}.template.json`), 'utf-8'),
  );
  const { plan, report } = validateCompositionRequest(template, manifest);
  expect(report.ok, JSON.stringify(report.errors)).toBe(true);
  return planToReactCode(plan!, manifest);
}

describe('semantic form props in composition plans', () => {
  it('registers label/purpose props for form controls in the manifest', () => {
    const propsOf = (id: string) =>
      manifest.components.find((c) => c.id === id)?.props ?? [];
    expect(propsOf('input')).toEqual(
      expect.arrayContaining(['label', 'placeholder', 'name', 'autoComplete', 'inputType', 'required']),
    );
    expect(propsOf('textarea')).toEqual(expect.arrayContaining(['label', 'placeholder', 'name', 'rows']));
    expect(propsOf('select')).toEqual(expect.arrayContaining(['label', 'placeholder', 'options']));
    expect(propsOf('radio')).toEqual(expect.arrayContaining(['options']));
    expect(propsOf('toggle-group')).toEqual(expect.arrayContaining(['options']));
    expect(propsOf('combobox')).toEqual(expect.arrayContaining(['label', 'placeholder']));
    expect(propsOf('date-picker')).toEqual(expect.arrayContaining(['label', 'name', 'required']));
  });

  it('login template generates distinguishable email/password fields', () => {
    const code = templateCode('login');
    expect(code).toContain('label="이메일"');
    expect(code).toContain('type="email"');
    expect(code).toContain('name="email"');
    expect(code).toContain('autoComplete="username"');
    expect(code).toContain('label="비밀번호"');
    expect(code).toContain('type="password"');
    expect(code).toContain('autoComplete="current-password"');
    expect(code).not.toContain('<Input componentType="outlined" variable="standard" />');
  });

  it('every template form control carries an accessible name', () => {
    for (const template of manifest.templates) {
      const code = templateCode(template.id);
      for (const line of code.split('\n')) {
        if (/<(Input|Textarea|Select|Combobox)\b/.test(line)) {
          expect(line, `${template.id}: ${line.trim()}`).toMatch(/label=|aria-label=/);
        }
      }
    }
  });

  it('rejects an unknown inputType instead of emitting it', () => {
    const { report } = validateCompositionRequest(
      {
        id: 'bad-input-type',
        root: {
          component: 'container',
          children: [
            { component: 'input', props: { label: '이메일', inputType: 'emial' } },
          ],
        },
      },
      manifest,
    );
    expect(report.ok).toBe(false);
    expect(report.errors.some((e) => e.path.endsWith('props.inputType'))).toBe(true);
  });

  it('maps plan children text to the field label without duplicating attrs', () => {
    const { plan, report } = validateCompositionRequest(
      {
        id: 'children-label',
        root: {
          component: 'container',
          children: [
            { component: 'input', props: { children: '이메일' } },
            { component: 'select', props: { children: '언어', label: '표시 언어' } },
            { component: 'switch', props: { children: '알림', 'aria-label': '알림 받기' } },
          ],
        },
      },
      manifest,
    );
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    const code = planToReactCode(plan!, manifest);
    expect(code).toContain('<Input label="이메일" />');
    expect(code.match(/ label=/g)).toHaveLength(2);
    expect(code).toContain('label="표시 언어"');
    expect(code.match(/aria-label=/g)).toHaveLength(1);
  });

  it('plan options become real choices instead of options={[]}', () => {
    const { plan, report } = validateCompositionRequest(
      { id: 'opts', root: { component: 'container', children: [
        { component: 'select', props: { label: '언어', options: 'ko:한국어, ja:일본어' } },
        { component: 'combobox', props: { label: '도시', options: '서울, 부산' } },
        { component: 'radio', props: { 'aria-label': '공개 범위', options: 'public:공개, private:비공개' } },
      ] } },
      manifest,
    );
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    const code = planToReactCode(plan!, manifest);
    expect(code).toContain('options={[{ value: "ko", label: "한국어" }, { value: "ja", label: "일본어" }]}');
    expect(code).toContain('{ value: "서울", label: "서울" }');
    expect(code).toContain('{ value: "private", label: "비공개" }');
    expect(code).not.toContain('options={[]}');
    // Templates that ship a select must ship its choices too.
    expect(templateCode('settings')).toContain('{ value: "ko", label: "한국어" }');
    expect(templateCode('mobile-detail-form')).toContain('{ value: "general", label: "일반" }');
  });

  it('rejects malformed options with the expected format', () => {
    for (const options of ['', 'ko:', ':한국어', 'ko:한국어,,ja:일본어', 'ko:한국어,ko:조선어']) {
      const { report } = validateCompositionRequest(
        { id: 'bad-opts', root: { component: 'select', props: { label: '언어', options } } },
        manifest,
      );
      expect(report.ok, options).toBe(false);
      expect(report.errors.some((e) => e.code === 'invalid-options'), options).toBe(true);
    }
  });
});
