import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/Table';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

// Pattern audit (sortable table header): every data table eventually needs
// a sortable column, but TableHead had no sortable/sortDirection/onSort —
// users hand-rolled a button + aria-sort + direction glyph, and a plan
// could not spell a sorted column at all, so generated screens silently
// lost the sort state.
function renderHead(headProps: Record<string, unknown>) {
  return renderToStaticMarkup(
    React.createElement(
      Table,
      null,
      React.createElement(
        TableHeader,
        null,
        React.createElement(TableRow, null, React.createElement(TableHead, headProps, '가입일')),
      ),
      React.createElement(
        TableBody,
        null,
        React.createElement(TableRow, null, React.createElement(TableCell, null, '2026-01-01')),
      ),
    ),
  );
}

function validated(children: unknown[]) {
  return validateCompositionRequest(
    { id: 'plan-table-sort', root: { component: 'container', children } },
    manifest,
  );
}

const SORTED_NODE = {
  component: 'table',
  props: {
    columns: '이름, sort-desc:가입일, sort:상태',
    rows: '홍길동, 2026-01-01, 활성; 김영희, 2026-02-01, 대기',
  },
};

describe('sortable TableHead', () => {
  it('renders a sort button with aria-sort and a direction glyph', () => {
    const html = renderHead({ sortable: true, sortDirection: 'desc' });
    expect(html).toContain('aria-sort="descending"');
    expect(html).toContain('atom-table-sort-btn');
    expect(html).toContain('type="button"');
    expect(html).toContain('aria-hidden="true"');
  });

  it('unsorted sortable header reports aria-sort="none"', () => {
    const html = renderHead({ sortable: true });
    expect(html).toContain('aria-sort="none"');
  });

  it('plain header stays a plain th (no button, no aria-sort)', () => {
    const html = renderHead({});
    expect(html).not.toContain('atom-table-sort-btn');
    expect(html).not.toContain('aria-sort');
  });

  it('ships sort button styles (focus ring, hover) in the CSS', () => {
    const css = fs.readFileSync(path.join(REPO, 'css/base/surfaces.css'), 'utf-8');
    expect(css).toContain('.atom-table-sort-btn');
    expect(css).toMatch(/\.atom-table-sort-btn[^{]*:focus-visible/);
  });

  it('plan columns spell sort state and codegen keeps it (react)', () => {
    const { plan, report } = validated([SORTED_NODE]);
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    const code = planToReactCode(plan!, manifest);
    expect(code).toContain('<TableHead sortable sortDirection="desc">가입일</TableHead>');
    expect(code).toContain('<TableHead sortable>상태</TableHead>');
    expect(code).toContain('<TableHead>이름</TableHead>');
  });

  it('plan columns spell sort state and codegen keeps it (html)', () => {
    const { plan, report } = validated([SORTED_NODE]);
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    const code = planToHtmlCode(plan!, manifest);
    expect(code).toContain('aria-sort="descending"');
    expect(code).toContain('atom-table-sort-btn');
    expect(code).toContain('aria-sort="none"');
  });

  it('rejects two sorted columns in one plan table', () => {
    const { report } = validated([
      { component: 'table', props: { columns: 'sort-asc:이름, sort-desc:가입일' } },
    ]);
    expect(report.ok).toBe(false);
  });

  it('rejects an empty label after the sort prefix', () => {
    const { report } = validated([
      { component: 'table', props: { columns: '이름, sort:' } },
    ]);
    expect(report.ok).toBe(false);
  });
});
