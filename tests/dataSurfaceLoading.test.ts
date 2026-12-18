import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Accordion } from '../components/ui/Accordion';
import { Table, TableBody, TableCell, TableRow } from '../components/ui/Table';
import { Tree } from '../components/ui/Tree';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (data-surface loading): Chart/Select/Combobox/
// CommandPalette have loading+loadingText, but Accordion/Tree/Table only
// have emptyText — while data is being fetched they announce "empty"
// (없음), which reads as "no results" instead of "wait", and a plan
// cannot express the loading state at all.
const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

describe('data surface loading state', () => {
  it('accordion shows loading instead of empty while fetching', () => {
    const html = renderToStaticMarkup(
      React.createElement(Accordion, { items: [], loading: true } as never),
    );
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('불러오는 중');
    expect(html).not.toContain('없습니다');
    const custom = renderToStaticMarkup(
      React.createElement(Accordion, { items: [], loading: true, loadingText: 'FAQ 불러오는 중' } as never),
    );
    expect(custom).toContain('FAQ 불러오는 중');
    const empty = renderToStaticMarkup(React.createElement(Accordion, { items: [] } as never));
    expect(empty).not.toContain('aria-busy');
  });

  it('tree shows loading instead of empty while fetching', () => {
    const html = renderToStaticMarkup(
      React.createElement(Tree, { data: [], loading: true } as never),
    );
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('불러오는 중');
    expect(html).not.toContain('없습니다');
    const withData = renderToStaticMarkup(
      React.createElement(Tree, {
        data: [{ id: 'a', label: '문서' }],
        loading: true,
      } as never),
    );
    expect(withData).toContain('문서');
    expect(withData).toContain('aria-busy="true"');
  });

  it('table announces busy and shows a status line while loading', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        Table,
        { loading: true } as never,
        React.createElement(TableBody, null,
          React.createElement(TableRow, null, React.createElement(TableCell, null, '주문 1'))),
      ),
    );
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('불러오는 중');
    expect(html).toContain('주문 1');
    expect(html).not.toContain('loading="true"');
    const idle = renderToStaticMarkup(React.createElement(Table, null));
    expect(idle).not.toContain('aria-busy');
  });

  it('manifest exposes loading/loadingText on the three surfaces', () => {
    for (const id of ['accordion', 'tree', 'table']) {
      const props = manifest.components.find((c) => c.id === id)?.props ?? [];
      expect(props, id).toContain('loading');
      expect(props, id).toContain('loadingText');
    }
  });

  it('plan validates loading and codegen keeps it', () => {
    const { plan, report } = validateCompositionRequest(
      { root: { component: 'container', children: [
        { component: 'accordion', props: { items: '질문:답변', loading: true } },
        { component: 'tree', props: { data: '문서', loading: true } },
        { component: 'table', props: { columns: '이름', rows: '홍길동', loading: true } },
      ] } } as never,
      manifest,
    );
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    const react = planToReactCode(plan!, manifest);
    expect(react).toContain('loading={true}');
    const html = planToHtmlCode(plan!, manifest);
    expect(html).toContain('aria-busy="true"');
    const bad = validateCompositionRequest(
      { root: { component: 'tree', props: { data: '문서', loading: 'yes' } } } as never,
      manifest,
    );
    expect(bad.report.ok).toBe(false);
  });
});
