import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;
const source = (file: string) => fs.readFileSync(path.join(REPO, file), 'utf-8');

// Pattern audit (landmark accessible names): Breadcrumb/BottomNav/Stepper
// already accept an aria-label override, but Pagination and Calendar
// hardcode their locale landmark name — two paginations (top/bottom) or
// two calendars (depart/return) on one screen are indistinguishable to a
// screen reader. The override was also missing from the manifest for
// breadcrumb/bottom-nav/stepper/chart (and Table's regionLabel), so a
// plan could not name any of these landmarks at all, and HTML codegen
// ignored the name (pagination even hardcoded English "pagination").
describe('landmark aria-label overrides (pagination/calendar/breadcrumb/bottom-nav/stepper/chart/table)', () => {
  it('Pagination and Calendar accept an aria-label override (locale default unchanged)', () => {
    const pagination = source('components/ui/Pagination.tsx');
    expect(pagination).toContain("'aria-label'?: string");
    expect(pagination).toContain("aria-label={ariaLabelledBy ? undefined : (ariaLabel ?? labels.pagination)}");
    const calendar = source('components/ui/Calendar.tsx');
    expect(calendar).toContain("'aria-label'?: string");
    expect(calendar).toContain("aria-label={ariaLabelledBy ? undefined : (ariaLabel ?? labels.calendar)}");
  });

  it('registers aria-label in the manifest for every named landmark, regionLabel for table', () => {
    const propsOf = (id: string) =>
      manifest.components.find((c) => c.id === id)?.props ?? [];
    for (const id of ['pagination', 'calendar', 'breadcrumb', 'bottom-nav', 'stepper', 'chart']) {
      expect(propsOf(id), id).toContain('aria-label');
    }
    expect(propsOf('table')).toContain('regionLabel');
  });

  it('plan validation accepts landmark names', () => {
    const ok = validateCompositionRequest(
      {
        id: 'p',
        root: {
          component: 'container',
          children: [
            { component: 'pagination', props: { totalPages: 5, 'aria-label': '상품 목록 페이지' } },
            { component: 'calendar', props: { 'aria-label': '출발일 달력' } },
            { component: 'breadcrumb', props: { items: '홈:/, 상품', 'aria-label': '상품 경로' } },
            { component: 'bottom-nav', props: { items: 'home:홈', 'aria-label': '주요 메뉴' } },
            { component: 'stepper', props: { current: 1, 'aria-label': '가입 단계', children: '정보 입력 / 완료' } },
            { component: 'chart', props: { data: '1월:120', 'aria-label': '월별 매출' } },
            { component: 'table', props: { columns: '이름', rows: '홍길동', regionLabel: '회원 목록' } },
          ],
        },
      },
      manifest,
    );
    expect(ok.report.ok, JSON.stringify(ok.report.errors)).toBe(true);
  });

  it('React codegen emits the landmark names', () => {
    const plan = {
      id: 'p',
      root: {
        component: 'container',
        children: [
          { component: 'pagination', props: { totalPages: 5, 'aria-label': '상품 목록 페이지' } },
          { component: 'calendar', props: { 'aria-label': '출발일 달력' } },
          { component: 'breadcrumb', props: { items: '홈:/, 상품', 'aria-label': '상품 경로' } },
          { component: 'chart', props: { data: '1월:120', 'aria-label': '월별 매출' } },
          { component: 'table', props: { columns: '이름', rows: '홍길동', regionLabel: '회원 목록' } },
        ],
      },
    } as never;
    const react = planToReactCode(plan, manifest);
    expect(react).toContain('aria-label="상품 목록 페이지"');
    expect(react).toContain('aria-label="출발일 달력"');
    expect(react).toContain('aria-label="상품 경로"');
    expect(react).toContain('aria-label="월별 매출"');
    expect(react).toContain('regionLabel="회원 목록"');
  });

  it('HTML codegen carries the landmark names instead of defaults', () => {
    const plan = {
      id: 'p',
      root: {
        component: 'container',
        children: [
          { component: 'pagination', props: { totalPages: 5, 'aria-label': '상품 목록 페이지' } },
          { component: 'calendar', props: { 'aria-label': '출발일 달력' } },
          { component: 'breadcrumb', props: { items: '홈:/, 상품', 'aria-label': '상품 경로' } },
          { component: 'bottom-nav', props: { items: 'home:홈', 'aria-label': '주요 메뉴' } },
          { component: 'stepper', props: { current: 1, 'aria-label': '가입 단계', children: '정보 입력 / 완료' } },
          { component: 'chart', props: { data: '1월:120', 'aria-label': '월별 매출' } },
          { component: 'table', props: { columns: '이름', rows: '홍길동', regionLabel: '회원 목록' } },
        ],
      },
    } as never;
    const html = planToHtmlCode(plan, manifest);
    expect(html).toContain('aria-label="상품 목록 페이지"');
    expect(html).not.toContain('aria-label="pagination"');
    expect(html).toContain('aria-label="출발일 달력"');
    expect(html).toContain('aria-label="상품 경로"');
    expect(html).toContain('aria-label="주요 메뉴"');
    expect(html).toContain('aria-label="가입 단계"');
    expect(html).toContain('aria-label="월별 매출"');
    expect(html).toContain('aria-label="회원 목록"');
  });
});
