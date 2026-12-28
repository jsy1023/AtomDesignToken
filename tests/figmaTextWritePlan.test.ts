import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import {
  codeOnlyFigmaContentProps,
  figmaContentTextAssignments,
  figmaStructuredTextSequences,
  matchFigmaTextSequence,
  planCompositionAssembly,
  planFigmaTextWrites,
  unappliedFigmaContentProps,
  validateCompositionRequest,
} from '../packages/figma-plugin/src/compositionPlan';
import { validateAtomManifest } from '../packages/figma-plugin/src/manifestSync';

const manifest = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), 'atom.manifest.json'), 'utf-8')
);

function stepFor(root: unknown) {
  const { plan, report } = validateCompositionRequest(
    { id: 'text-write', name: '텍스트 쓰기', root },
    manifest
  );
  expect(report.errors).toEqual([]);
  const validated = validateAtomManifest(manifest).manifest!;
  const assembly = planCompositionAssembly(plan!, validated, [
    {
      nodeId: '1',
      name: 'AtomSystem / alert',
      manifestId: (root as { component: string }).component,
      isComponentSet: true,
    },
  ]);
  return assembly.steps[0];
}

// Alert shows title and children body at once. Assembly used to write the
// children text into the instance's first text layer and then let the
// title assignment overwrite that same layer, so the body copy vanished
// from the Figma handoff with no warning.
describe('Figma text writes reserve named layers before children text', () => {
  it('keeps alert title and children body on separate layers', () => {
    const step = stepFor({
      component: 'alert',
      props: { title: '점검 안내', children: '오늘 밤 2시부터 점검합니다' },
    });
    const planned = planFigmaTextWrites(step, [
      { id: 'title-layer', name: 'title' },
      { id: 'body-layer', name: 'description' },
    ]);
    expect(planned.unwritten).toEqual([]);
    expect(planned.writes).toContainEqual({
      prop: 'title',
      value: '점검 안내',
      nodeId: 'title-layer',
    });
    expect(planned.writes).toContainEqual({
      prop: 'children',
      value: '오늘 밤 2시부터 점검합니다',
      nodeId: 'body-layer',
    });
  });

  it('reports children as unwritten when every layer is claimed by name', () => {
    const step = stepFor({
      component: 'alert',
      props: { title: '점검 안내', children: '본문' },
    });
    const planned = planFigmaTextWrites(step, [{ id: 'only', name: 'title' }]);
    expect(planned.writes).toEqual([
      { prop: 'title', value: '점검 안내', nodeId: 'only' },
    ]);
    expect(planned.unwritten).toEqual([{ prop: 'children', value: '본문' }]);
  });

  it('keeps the sole-layer fallback for a single unnamed assignment', () => {
    const step = stepFor({
      component: 'alert',
      props: { title: '점검 안내' },
    });
    const planned = planFigmaTextWrites(step, [{ id: 'only', name: 'Text' }]);
    expect(planned.writes).toEqual([
      { prop: 'title', value: '점검 안내', nodeId: 'only' },
    ]);
    expect(planned.unwritten).toEqual([]);
  });

  it('adapter writes through the shared planner, not first-layer text', () => {
    const code = fs.readFileSync(
      path.join(process.cwd(), 'packages/figma-plugin/src/code.ts'),
      'utf-8'
    );
    expect(code).toContain('planFigmaTextWrites(');
    expect(code).not.toContain('applyInstanceText');
  });
});

// removeLabel (badge) and regionLabel (table) name a control/region for
// assistive tech; they are not visible copy. As text assignments the
// badge's removeLabel claimed the instance's sole text layer through
// the single-assignment fallback, overwriting the visible badge text
// with its screen-reader name behind a complete report.
describe('Figma assembly treats aria-only names as code-only', () => {
  it('does not write badge removeLabel into the sole text layer', () => {
    const step = stepFor({
      component: 'badge',
      props: { removable: true, removeLabel: 'React 제거' },
    });
    expect(figmaContentTextAssignments(step)).toEqual([]);
    expect(planFigmaTextWrites(step, [{ id: 'only', name: 'Text' }])).toEqual({
      writes: [],
      unwritten: [],
    });
    expect(codeOnlyFigmaContentProps(step)).toContain('removeLabel');
    expect(unappliedFigmaContentProps(step)).not.toContain('removeLabel');
  });

  it('does not report table regionLabel as manual Figma input', () => {
    const step = stepFor({
      component: 'table',
      props: { regionLabel: '주문 목록', columns: '이름,상태', rows: '홍길동,완료' },
    });
    expect(figmaContentTextAssignments(step)).toEqual([]);
    expect(codeOnlyFigmaContentProps(step)).toContain('regionLabel');
    expect(unappliedFigmaContentProps(step)).not.toContain('regionLabel');
  });
});

// loadingText/emptyText/helperText only show in a state the plan may
// not be in. Assigning them anyway claimed text layers for copy the
// prototype never displays: a non-loading chart's loadingText alone
// overwrote the instance's sole layer behind a complete report, and
// an accordion with items reported both strings unwritten.
describe('Figma assembly skips conditional copy hidden in the planned state', () => {
  it('does not assign accordion empty/loading copy while items exist', () => {
    const step = stepFor({
      component: 'accordion',
      props: {
        items: '배송:3일 걸립니다, 환불:7일 이내',
        emptyText: '항목이 없습니다',
        loadingText: '불러오는 중',
      },
    });
    expect(figmaContentTextAssignments(step)).toEqual([]);
    expect(codeOnlyFigmaContentProps(step)).toEqual(
      expect.arrayContaining(['emptyText', 'loadingText'])
    );
    expect(unappliedFigmaContentProps(step)).not.toContain('emptyText');
    expect(unappliedFigmaContentProps(step)).not.toContain('loadingText');
  });

  it('does not write a non-loading chart loadingText into the sole layer', () => {
    const step = stepFor({
      component: 'chart',
      props: { data: '1월:120, 2월:180', loadingText: '차트 불러오는 중' },
    });
    expect(figmaContentTextAssignments(step)).toEqual([]);
    expect(planFigmaTextWrites(step, [{ id: 'only', name: 'Text' }])).toEqual({
      writes: [],
      unwritten: [],
    });
  });

  it('still assigns empty copy when the collection is actually empty', () => {
    const step = stepFor({
      component: 'accordion',
      props: { emptyText: '항목이 없습니다', loadingText: '불러오는 중' },
    });
    expect(figmaContentTextAssignments(step)).toEqual([
      { prop: 'emptyText', value: '항목이 없습니다' },
    ]);
    const loading = stepFor({
      component: 'accordion',
      props: { loading: true, emptyText: '항목이 없습니다', loadingText: '불러오는 중' },
    });
    expect(figmaContentTextAssignments(loading)).toEqual([
      { prop: 'loadingText', value: '불러오는 중' },
    ]);
  });

  it('does not assign token-select loading copy while options exist', () => {
    // TokenSelect renders loadingText only inside the empty-filtered
    // block, unlike select/combobox whose loading row sits alongside
    // the options — with options present the copy never displays.
    const step = stepFor({
      component: 'token-select',
      props: {
        options: 'red:빨강, blue:파랑',
        loading: true,
        loadingText: '토큰 불러오는 중',
      },
    });
    expect(figmaContentTextAssignments(step)).toEqual([]);
    expect(codeOnlyFigmaContentProps(step)).toContain('loadingText');
    expect(unappliedFigmaContentProps(step)).not.toContain('loadingText');
    const empty = stepFor({
      component: 'token-select',
      props: { loading: true, loadingText: '토큰 불러오는 중' },
    });
    expect(figmaContentTextAssignments(empty)).toEqual([
      { prop: 'loadingText', value: '토큰 불러오는 중' },
    ]);
  });

  it('does not assign helperText under an error', () => {
    const step = stepFor({
      component: 'input',
      props: {
        label: '이메일',
        error: '형식이 올바르지 않습니다',
        helperText: '회사 이메일을 입력하세요',
      },
    });
    expect(figmaContentTextAssignments(step).map((a) => a.prop)).toEqual([
      'label',
      'error',
    ]);
    expect(codeOnlyFigmaContentProps(step)).toContain('helperText');
    expect(unappliedFigmaContentProps(step)).not.toContain('helperText');
  });

  it('does not assign avatar fallback initials while an image shows', () => {
    // Avatar renders fallback only when src is missing or fails to load;
    // with src set the prototype shows the image, so writing the initials
    // into the instance's text layer hands the designer copy the screen
    // never displays.
    const step = stepFor({
      component: 'avatar',
      props: { src: '/profiles/kim.png', alt: '김민준', fallback: '김민' },
    });
    expect(figmaContentTextAssignments(step)).toEqual([]);
    expect(codeOnlyFigmaContentProps(step)).toContain('fallback');
    expect(unappliedFigmaContentProps(step)).not.toContain('fallback');
    const noImage = stepFor({
      component: 'avatar',
      props: { alt: '김민준', fallback: '김민' },
    });
    expect(figmaContentTextAssignments(noImage)).toEqual([
      { prop: 'fallback', value: '김민' },
    ]);
  });
});

// Breadcrumb renders the separator only between items (idx > 0). With a
// single item the separator never displays, yet as the sole assignment
// it claimed the instance's only text layer through the fallback and
// overwrote the item label. With several items every separator layer
// shows the same glyph, so writing only the first left the rest stale
// behind a complete report.
describe('Figma assembly handles breadcrumb separator by item count', () => {
  it('does not assign a separator a single-item breadcrumb never shows', () => {
    const step = stepFor({
      component: 'breadcrumb',
      props: { items: '프로필:/profile', separator: '>' },
    });
    expect(figmaContentTextAssignments(step)).toEqual([]);
    expect(planFigmaTextWrites(step, [{ id: 'only', name: 'Text' }])).toEqual({
      writes: [],
      unwritten: [],
    });
    expect(codeOnlyFigmaContentProps(step)).toContain('separator');
    expect(unappliedFigmaContentProps(step)).not.toContain('separator');
  });

  it('writes the separator into every separator layer', () => {
    const step = stepFor({
      component: 'breadcrumb',
      props: { items: '홈:/, 설정:/settings, 프로필', separator: '>' },
    });
    const planned = planFigmaTextWrites(step, [
      { id: 'item-1', name: 'label' },
      { id: 'sep-1', name: 'separator' },
      { id: 'item-2', name: 'label' },
      { id: 'sep-2', name: 'separator' },
      { id: 'item-3', name: 'label' },
    ]);
    expect(planned.unwritten).toEqual([]);
    expect(planned.writes).toEqual([
      { prop: 'separator', value: '>', nodeId: 'sep-1' },
      { prop: 'separator', value: '>', nodeId: 'sep-2' },
    ]);
  });

  it('never lets a visible separator steal the sole label layer', () => {
    const step = stepFor({
      component: 'breadcrumb',
      props: { items: '홈:/, 프로필', separator: '>' },
    });
    const planned = planFigmaTextWrites(step, [{ id: 'only', name: 'Text' }]);
    expect(planned.writes).toEqual([]);
    expect(planned.unwritten).toEqual([{ prop: 'separator', value: '>' }]);
  });
});

// Slash-label children (tabs in every shipped template, plus the
// breadcrumb/stepper/bottom-nav fallback) is a label list, not copy.
// Assembly wrote the whole "전체 / 진행 중 / 완료" string into the
// instance's first text layer and reported contentComplete, leaving
// the remaining tab layers with the synced sample labels.
describe('Figma slash-label children write as a label sequence', () => {
  it.each([
    ['tabs', '전체 / 진행 중 / 완료', ['전체', '진행 중', '완료']],
    ['breadcrumb', '홈 / 예약 / 결제', ['홈', '예약', '결제']],
    ['stepper', '날짜 / 객실 / 결제', ['날짜', '객실', '결제']],
    ['bottom-nav', '홈 / 검색 / 마이', ['홈', '검색', '마이']],
  ])('%s children decompose into per-layer labels', (component, children, labels) => {
    const step = stepFor({ component, props: { children } });
    expect(figmaStructuredTextSequences(step)).toEqual([
      { props: ['children'], labels },
    ]);
    // The whole slash string must not claim the first layer.
    const planned = planFigmaTextWrites(step, [
      { id: 'a', name: 'label' },
      { id: 'b', name: 'label' },
      { id: 'c', name: 'label' },
    ]);
    expect(planned.writes).toEqual([]);
    expect(planned.unwritten).toEqual([]);
    expect(matchFigmaTextSequence(labels, ['탭 1', '탭 2', '탭 3'])).toEqual([0, 1, 2]);
  });

  it('strips the disabled marker and href from tab labels', () => {
    const step = stepFor({
      component: 'tabs',
      props: { children: '프로필[/settings] / disabled:보안' },
    });
    expect(figmaStructuredTextSequences(step)).toEqual([
      { props: ['children'], labels: ['프로필', '보안'] },
    ]);
  });

  it('keeps structured items as the sequence when both are present', () => {
    const step = stepFor({
      component: 'breadcrumb',
      props: { items: 'home:홈, reserve:예약', children: '홈 / 예약' },
    });
    expect(figmaStructuredTextSequences(step)).toEqual([
      { props: ['items'], labels: ['홈', '예약'] },
    ]);
  });
});

// Children text codegen maps to an aria-only name (progress, table) or
// drops because a structured/label prop already carries the copy
// (pagination "1 2 3" in the shipped list-detail template, avatar
// fallback + children in ai-chat) is not visible copy. Assembly wrote
// it into the instance's first text layer anyway, overwriting a page
// number / duplicating the fallback initials behind a complete report.
describe('Figma non-visible children text is not written as copy', () => {
  it.each([
    ['pagination', { children: '1 2 3', totalPages: 3 }],
    ['progress', { children: '업로드 진행률', value: 40 }],
    ['table', { children: '예약 목록', columns: '이름', rows: '홍길동' }],
    ['avatar', { children: 'AI', fallback: 'AI' }],
    ['input', { children: '이름', label: '이름', placeholder: '홍길동' }],
    ['breadcrumb', { items: 'home:홈, reserve:예약', children: '홈 / 예약' }],
  ])('%s children claim no text layer and report code-only', (component, props) => {
    const step = stepFor({ component, props });
    const planned = planFigmaTextWrites(step, [
      { id: 'a', name: 'Text' },
      { id: 'b', name: 'Text' },
    ]);
    expect(planned.writes.filter((w) => w.prop === 'children')).toEqual([]);
    expect(planned.unwritten.filter((w) => w.prop === 'children')).toEqual([]);
    expect(codeOnlyFigmaContentProps(step)).toContain('children');
  });

  it('still writes children that codegen maps to the visible label', () => {
    const step = stepFor({ component: 'switch', props: { children: '알림 받기' } });
    const planned = planFigmaTextWrites(step, [{ id: 'a', name: 'label' }]);
    expect(planned.writes).toEqual([
      { prop: 'children', value: '알림 받기', nodeId: 'a' },
    ]);
    expect(codeOnlyFigmaContentProps(step)).not.toContain('children');
  });
});

// A password field displays bullets, never the preset value. Assembly
// wrote defaultValue verbatim into the Figma text layer, handing the
// designer (and anyone the file is shared with) the plaintext password
// behind a complete report.
describe('Figma password defaultValue is masked', () => {
  it('writes bullets instead of the plaintext password', () => {
    const step = stepFor({
      component: 'input',
      props: {
        label: '비밀번호',
        inputType: 'password',
        defaultValue: 'hunter2!',
        placeholder: '비밀번호 입력',
      },
    });
    const assignments = figmaContentTextAssignments(step);
    expect(assignments).toContainEqual(
      expect.objectContaining({ prop: 'defaultValue', value: '••••••••' })
    );
    expect(JSON.stringify(assignments)).not.toContain('hunter2');
    // The shown (masked) value still suppresses the placeholder.
    expect(assignments.map((a) => a.prop)).not.toContain('placeholder');
    expect(codeOnlyFigmaContentProps(step)).toContain('placeholder');
  });

  it('still writes a plain text defaultValue verbatim', () => {
    const step = stepFor({
      component: 'input',
      props: { label: '이름', defaultValue: '홍길동' },
    });
    expect(figmaContentTextAssignments(step)).toContainEqual(
      expect.objectContaining({ prop: 'defaultValue', value: '홍길동' })
    );
  });
});
