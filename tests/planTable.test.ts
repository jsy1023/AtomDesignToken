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

// Pattern audit (plan content props, table): Table had no content props
// at all, so a plan could name a table but never its columns or rows —
// validation passed and codegen emitted <Table>Table</Table>, bare text
// directly inside <table> (invalid structure browsers foster-parent out
// of the table). Every structured component (chart/tree/options/items)
// already had a scalar spelling; table was the remaining shell.
const TABLE_NODE = {
  component: 'table',
  props: {
    caption: '회원 목록',
    columns: '이름, 상태, 가입일',
    rows: '홍길동, 활성, 2026-01-01; 김영희, 대기, 2026-02-01',
    striped: true,
  },
};

function validated(children: unknown[]) {
  return validateCompositionRequest(
    { id: 'plan-table', root: { component: 'container', children } },
    manifest,
  );
}

describe('table columns/rows in composition plans', () => {
  it('registers table content props in the manifest', () => {
    const props = manifest.components.find((c) => c.id === 'table')?.props ?? [];
    expect(props).toEqual(
      expect.arrayContaining(['columns', 'rows', 'caption', 'emptyText', 'striped', 'hoverable']),
    );
  });

  it('react codegen emits header/body structure, not bare text in <Table>', () => {
    const { plan, report } = validated([TABLE_NODE]);
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    const code = planToReactCode(plan!, manifest);
    expect(code).toContain(
      "import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';",
    );
    expect(code).toContain('<TableCaption>회원 목록</TableCaption>');
    expect(code).toContain('<TableHead>이름</TableHead>');
    expect(code).toContain('<TableCell>홍길동</TableCell>');
    expect(code).toContain('<TableCell>2026-02-01</TableCell>');
    expect(code).toContain('striped={true}');
    expect(code).not.toContain('columns=');
    expect(code).not.toContain('rows=');
  });

  it('html codegen emits thead/tbody with caption and striped class', () => {
    const { plan, report } = validated([TABLE_NODE]);
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    const html = planToHtmlCode(plan!, manifest);
    expect(html).toContain('<caption>회원 목록</caption>');
    expect(html).toContain('<th scope="col">이름</th>');
    expect(html).toContain('<td>김영희</td>');
    expect(html).toContain('atom-table-striped');
    expect(html).not.toContain('홍길동, 활성');
  });

  it('columns without rows render emptyText as one spanning row', () => {
    const { plan, report } = validated([
      { component: 'table', props: { columns: '이름, 상태', emptyText: '회원이 없습니다' } },
    ]);
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    const code = planToReactCode(plan!, manifest);
    expect(code).toContain('<TableCell colSpan={2}>회원이 없습니다</TableCell>');
    const html = planToHtmlCode(plan!, manifest);
    expect(html).toContain('<td colspan="2">회원이 없습니다</td>');
  });

  it('rejects a row whose cell count does not match the columns', () => {
    const { report } = validated([
      { component: 'table', props: { columns: '이름, 상태', rows: '홍길동, 활성, 여분' } },
    ]);
    expect(report.ok).toBe(false);
    expect(report.errors.some((e) => e.path.endsWith('.rows'))).toBe(true);
  });

  it('rejects empty columns and ragged rows without columns', () => {
    expect(validated([{ component: 'table', props: { columns: '이름,, 상태' } }]).report.ok)
      .toBe(false);
    expect(validated([{ component: 'table', props: { rows: 'a, b; c' } }]).report.ok)
      .toBe(false);
    expect(validated([{ component: 'table', props: { rows: 'a, b;' } }]).report.ok)
      .toBe(false);
  });

  it('a bare table plan does not emit text directly inside the table', () => {
    const { plan, report } = validated([
      { component: 'table', props: { children: '회원 목록' } },
    ]);
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    const code = planToReactCode(plan!, manifest);
    expect(code).not.toContain('<Table>회원 목록</Table>');
    expect(code).toContain('regionLabel="회원 목록"');
    const html = planToHtmlCode(plan!, manifest);
    expect(html).not.toContain('>회원 목록</table>');
  });

  it('escaped commas/semicolons stay inside a cell (payment summary prices)', () => {
    // Prototype proof (mobile booking): a payment summary cell like
    // "₩120,000" was split at the thousand comma, so the row was
    // rejected as ragged and the price could not be written at all.
    const { plan, report } = validated([
      { component: 'table', props: {
        columns: '항목, 금액',
        rows: '숙박 1박, ₩120\\,000; 메모\\; 확인, ₩0',
      } },
    ]);
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    const code = planToReactCode(plan!, manifest);
    expect(code).toContain('<TableCell>₩120,000</TableCell>');
    expect(code).toContain('<TableCell>메모; 확인</TableCell>');
    const html = planToHtmlCode(plan!, manifest);
    expect(html).toContain('<td>₩120,000</td>');
  });
});
