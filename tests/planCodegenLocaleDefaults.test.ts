// Plan codegen invents visible default labels (dialog trigger, dropdown
// trigger, accordion item) when the plan omits them. Those defaults must
// follow the node's locale like every other internal string: an EN/JA
// plan that validates clean must not generate Korean trigger text.
import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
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

const EN_PLAN = {
  id: 'en-screen',
  root: {
    component: 'container',
    children: [
      { component: 'modal', props: { locale: 'en', title: 'Confirm' }, children: [{ component: 'button', props: { children: 'OK' } }] },
      { component: 'sheet', props: { locale: 'ja' }, children: [{ component: 'button', props: { children: '保存' } }] },
      { component: 'offcanvas', props: { locale: 'en' }, children: [{ component: 'button', props: { children: 'OK' } }] },
      { component: 'dropdown-menu', props: { locale: 'en' } },
      { component: 'accordion', props: { locale: 'en' } },
    ],
  },
};

describe('plan codegen locale defaults', () => {
  it('react: invented trigger/item labels follow node locale', () => {
    const code = planToReactCode(validPlan(EN_PLAN), manifest);
    expect(code).toContain('<Modal locale="en" title="Confirm" trigger="Open">');
    expect(code).toContain('<Sheet locale="ja" trigger="開く">');
    expect(code).toContain('trigger="Open"');
    expect(code).toContain('trigger={"Menu"}');
    expect(code).toContain("title: \"Item\"");
    expect(code).not.toContain('열기');
    expect(code).not.toContain('메뉴');
    expect(code).not.toContain('항목');
  });

  it('html: invented dropdown/accordion labels follow node locale', () => {
    const code = planToHtmlCode(validPlan(EN_PLAN), manifest);
    expect(code).toContain('<summary class="atom-dropdown-trigger">Menu</summary>');
    expect(code).toContain('<summary class="atom-accordion-trigger">Item</summary>');
    expect(code).not.toContain('메뉴');
    expect(code).not.toContain('항목');
  });

  it('react: invented dialog body follows node locale', () => {
    const plan = validPlan({
      id: 'en-dialog',
      root: { component: 'modal', props: { locale: 'en', title: 'Confirm' } },
    });
    const code = planToReactCode(plan, manifest);
    expect(code).toContain('>Content</Modal>');
    expect(code).not.toContain('내용');
  });

  it('html: invented loading labels follow node locale', () => {
    const plan = validPlan({
      id: 'en-loading',
      root: {
        component: 'container',
        children: [
          { component: 'select', props: { locale: 'en', label: 'Kind', loading: true } },
          { component: 'chart', props: { locale: 'en', loading: true } },
          { component: 'command-palette', props: { locale: 'ja', loading: true } },
          { component: 'table', props: { locale: 'en', columns: 'Name', loading: true } },
        ],
      },
    });
    const code = planToHtmlCode(plan, manifest);
    expect(code).toContain('Loading…');
    expect(code).toContain('Loading chart…');
    expect(code).toContain('コマンドを読み込み中…');
    expect(code).not.toContain('불러오는 중');
  });

  it('ko default is unchanged when locale is omitted', () => {
    const plan = validPlan({
      id: 'ko-screen',
      root: {
        component: 'container',
        children: [
          { component: 'modal', props: { title: '확인' }, children: [{ component: 'button', props: { children: '확인' } }] },
          { component: 'dropdown-menu' },
          { component: 'accordion' },
        ],
      },
    });
    const code = planToReactCode(plan, manifest);
    expect(code).toContain('trigger="열기"');
    expect(code).toContain('trigger={"메뉴"}');
    expect(code).toContain("title: \"항목\"");
  });
});
