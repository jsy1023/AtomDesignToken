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

// Pattern audit (plan content props): only form controls and dialogs had
// COMPONENT_CONTENT_PROPS. Display/navigation components validated fine
// but generated hollow screens — Tabs children "전체 / 진행 중 / 완료"
// came out as plain text with no TabsList/TabsTrigger (all three
// templates using tabs were affected), Accordion content was always '',
// DropdownMenu items=[], Pagination always 5 pages, Stepper current=0,
// Progress value=0, and Alert/Toast title, Avatar src/alt and a Tooltip
// text distinct from its trigger could not be expressed at all.
function codeOf(children: unknown[]): string {
  const { plan, report } = validateCompositionRequest(
    { id: 'content-props', root: { component: 'container', children } },
    manifest,
  );
  expect(report.ok, JSON.stringify(report.errors)).toBe(true);
  return planToReactCode(plan!, manifest);
}

describe('content props for display/navigation components in plans', () => {
  it('registers content props in the manifest', () => {
    const propsOf = (id: string) =>
      manifest.components.find((c) => c.id === id)?.props ?? [];
    expect(propsOf('accordion')).toContain('items');
    expect(propsOf('dropdown-menu')).toEqual(expect.arrayContaining(['trigger', 'items']));
    expect(propsOf('pagination')).toEqual(expect.arrayContaining(['totalPages', 'currentPage']));
    expect(propsOf('stepper')).toContain('current');
    expect(propsOf('progress')).toEqual(
      expect.arrayContaining(['value', 'max', 'indeterminate', 'aria-label']),
    );
    expect(propsOf('alert')).toEqual(expect.arrayContaining(['title', 'description']));
    expect(propsOf('toast')).toEqual(expect.arrayContaining(['title', 'description']));
    expect(propsOf('avatar')).toEqual(expect.arrayContaining(['src', 'alt', 'fallback']));
    expect(propsOf('tooltip')).toContain('content');
  });

  it('tabs slash labels become a real tablist, not plain text', () => {
    const code = codeOf([
      { component: 'tabs', props: { children: '전체 / 진행 중 / 완료', variant: 'pills' } },
    ]);
    expect(code).toContain('<TabsList>');
    expect(code).toContain('<TabsTrigger value="tab-1">전체</TabsTrigger>');
    expect(code).toContain('<TabsTrigger value="tab-3">완료</TabsTrigger>');
    expect(code).toContain('defaultValue="tab-1"');
    expect(code).not.toContain('>전체 / 진행 중 / 완료<');
    expect(code).toContain("import { Tabs, TabsList, TabsTrigger } from '@/components/ui/Tabs';");
  });

  it('accordion and dropdown items carry their content', () => {
    const code = codeOf([
      { component: 'accordion', props: { items: '배송 안내:2~3일 걸립니다, 환불 안내:7일 이내 가능합니다' } },
      { component: 'dropdown-menu', props: { trigger: '더보기', items: 'edit:수정, delete:삭제' } },
    ]);
    expect(code).toContain(
      "items={[{ id: 'item-1', title: \"배송 안내\", content: \"2~3일 걸립니다\" }, { id: 'item-2', title: \"환불 안내\", content: \"7일 이내 가능합니다\" }]}",
    );
    expect(code).toContain('trigger="더보기"');
    expect(code).toContain(
      'items={[{ id: "edit", label: "수정" }, { id: "delete", label: "삭제" }]}',
    );
    expect(code).not.toContain('items={[]}');
  });

  it('pagination, stepper and progress take their numbers from the plan', () => {
    const code = codeOf([
      { component: 'pagination', props: { totalPages: 12, currentPage: 3 } },
      { component: 'stepper', props: { children: '접수 / 진행 / 완료', current: 1 } },
      { component: 'progress', props: { value: 70, max: 100, 'aria-label': '업로드 진행률' } },
      { component: 'progress', props: { indeterminate: true, 'aria-label': '로딩 중' } },
    ]);
    expect(code).toContain('defaultPage={3}');
    expect(code).toContain('totalPages={12}');
    expect(code).toContain('steps={["접수", "진행", "완료"]}');
    expect(code).toContain('current={1}');
    expect(code).toContain('value={70}');
    expect(code).toContain('max={100}');
    expect(code).toContain('aria-label="업로드 진행률"');
    expect(code).toContain('indeterminate={true}');
    expect(code).not.toContain('totalPages={5}');
    expect(code).not.toContain('value={0}');
  });

  it('alert/toast title, avatar image and tooltip text are expressible', () => {
    const code = codeOf([
      { component: 'alert', props: { title: '점검 안내', description: '오늘 밤 2시부터 점검합니다' } },
      { component: 'toast', props: { title: '저장 완료', children: '변경 사항이 저장됐습니다' } },
      { component: 'avatar', props: { src: '/me.png', alt: '정수영', fallback: '정' } },
      { component: 'tooltip', props: { children: '도움말', content: '자세한 설명은 도움말을 보세요' } },
    ]);
    expect(code).toContain('title="점검 안내"');
    expect(code).toContain('description="오늘 밤 2시부터 점검합니다"');
    expect(code).toContain('title="저장 완료"');
    expect(code).toContain('src="/me.png"');
    expect(code).toContain('alt="정수영"');
    expect(code).toContain('fallback="정"');
    expect(code).toContain('content="자세한 설명은 도움말을 보세요"');
    expect(code).toContain('>도움말</Tooltip>');
  });

  it('rejects malformed items and non-numeric page/step/value props', () => {
    const bad = (node: unknown) =>
      validateCompositionRequest(
        { id: 'bad', root: { component: 'container', children: [node] } },
        manifest,
      ).report;
    expect(bad({ component: 'accordion', props: { items: '제목만,' } }).ok).toBe(false);
    expect(bad({ component: 'dropdown-menu', props: { items: '' } }).ok).toBe(false);
    expect(bad({ component: 'pagination', props: { totalPages: '열두 개' } }).ok).toBe(false);
    expect(bad({ component: 'pagination', props: { totalPages: 0 } }).ok).toBe(false);
    expect(bad({ component: 'stepper', props: { children: 'a / b', current: -1 } }).ok).toBe(false);
    expect(bad({ component: 'progress', props: { value: '70%' } }).ok).toBe(false);
  });

  it('templates using tabs generate a tablist', () => {
    for (const id of ['list-detail', 'mobile-list', 'settings']) {
      const template = JSON.parse(
        fs.readFileSync(path.join(REPO, `templates/${id}.template.json`), 'utf-8'),
      );
      const { plan, report } = validateCompositionRequest(template, manifest);
      expect(report.ok, JSON.stringify(report.errors)).toBe(true);
      const code = planToReactCode(plan!, manifest);
      expect(code, id).toContain('<TabsList>');
      expect(code, id).not.toMatch(/<Tabs[^>]*>[^<]*\/[^<]*<\/Tabs>/);
    }
  });
});
