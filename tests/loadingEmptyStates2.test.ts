import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Accordion } from '../components/ui/Accordion';
import { CommandPalette } from '../components/ui/CommandPalette';
import { DropdownMenu } from '../components/ui/DropdownMenu';
import { Tree } from '../components/ui/Tree';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;
const source = (file: string) => fs.readFileSync(path.join(REPO, file), 'utf-8');

// Pattern audit (loading/empty consistency, round 2): round 1 covered
// Select/Combobox/Chart. Tree/DropdownMenu/Accordion still render a
// blank box/menu when their data is empty (async fetch, filtered-out
// FAQ, permission-filtered actions) with no message and no way to set
// one; Accordion/DropdownMenu had no locale at all. TokenSelect's
// empty message could not be overridden, and CommandPalette could not
// say "commands are loading" — it showed the no-results text instead.
describe('loading/empty states round 2 (tree/menu/accordion/token/command)', () => {
  it('Tree renders a localized empty message, overridable', () => {
    const empty = renderToStaticMarkup(
      React.createElement(Tree, { data: [] } as never),
    );
    expect(empty).toContain('atom-tree-empty');
    expect(empty).toContain('표시할 항목이 없습니다');
    const custom = renderToStaticMarkup(
      React.createElement(Tree, { data: [], emptyText: '파일이 없습니다' } as never),
    );
    expect(custom).toContain('파일이 없습니다');
    const en = renderToStaticMarkup(
      React.createElement(Tree, { data: [], locale: 'en' } as never),
    );
    expect(en).toContain('No items to display');
  });

  it('Accordion renders a localized empty message, overridable', () => {
    const empty = renderToStaticMarkup(
      React.createElement(Accordion, { items: [] } as never),
    );
    expect(empty).toContain('atom-accordion-empty');
    expect(empty).toContain('표시할 항목이 없습니다');
    const custom = renderToStaticMarkup(
      React.createElement(Accordion, { items: [], emptyText: '등록된 질문이 없습니다', locale: 'ja' } as never),
    );
    expect(custom).toContain('등록된 질문이 없습니다');
    const ja = renderToStaticMarkup(
      React.createElement(Accordion, { items: [], locale: 'ja' } as never),
    );
    expect(ja).toContain('表示する項目がありません');
  });

  it('DropdownMenu renders a localized empty row instead of a blank menu', () => {
    const empty = renderToStaticMarkup(
      React.createElement(DropdownMenu, { trigger: '메뉴', items: [], defaultOpen: true } as never),
    );
    expect(empty).toContain('atom-dropdown-empty');
    expect(empty).toContain('사용 가능한 항목이 없습니다');
    const custom = renderToStaticMarkup(
      React.createElement(DropdownMenu, { trigger: '메뉴', items: [], defaultOpen: true, emptyText: '권한이 없습니다' } as never),
    );
    expect(custom).toContain('권한이 없습니다');
    const en = renderToStaticMarkup(
      React.createElement(DropdownMenu, { trigger: 'Menu', items: [], defaultOpen: true, locale: 'en' } as never),
    );
    expect(en).toContain('No actions available');
  });

  it('TokenSelect empty message is overridable', () => {
    const src = source('components/ui/TokenSelect.tsx');
    expect(src).toContain('emptyText');
    expect(src).toContain('emptyText ?? labels.tokenEmpty');
  });

  it('CommandPalette announces busy and shows loading instead of no-results', () => {
    const html = renderToStaticMarkup(
      React.createElement(CommandPalette, {
        items: [], open: true, loading: true, loadingText: '명령 불러오는 중',
      } as never),
    );
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('명령 불러오는 중');
    expect(html).not.toContain('결과가 없습니다');
  });

  it('registers the new props in the manifest', () => {
    const propsOf = (id: string) =>
      manifest.components.find((c) => c.id === id)?.props ?? [];
    expect(propsOf('tree')).toContain('emptyText');
    expect(propsOf('accordion')).toEqual(expect.arrayContaining(['emptyText', 'locale']));
    expect(propsOf('dropdown-menu')).toEqual(expect.arrayContaining(['emptyText', 'locale']));
    expect(propsOf('token-select')).toContain('emptyText');
    expect(propsOf('command-palette')).toEqual(
      expect.arrayContaining(['loading', 'loadingText']),
    );
  });

  it('plan validation accepts the new props and rejects string loading', () => {
    const ok = validateCompositionRequest(
      {
        id: 'p',
        root: {
          component: 'container',
          children: [
            { component: 'tree', props: { emptyText: '파일 없음' } },
            { component: 'accordion', props: { emptyText: '질문 없음', locale: 'en' } },
            { component: 'dropdown-menu', props: { trigger: '메뉴', emptyText: '항목 없음' } },
            { component: 'command-palette', props: { loading: true, loadingText: '불러오는 중' } },
          ],
        },
      },
      manifest,
    );
    expect(ok.report.ok, JSON.stringify(ok.report.errors)).toBe(true);
    const bad = validateCompositionRequest(
      {
        id: 'p',
        root: {
          component: 'container',
          children: [{ component: 'command-palette', props: { loading: 'true' } }],
        },
      },
      manifest,
    );
    expect(bad.report.ok).toBe(false);
  });

  it('React and HTML codegen carry the empty/loading states through', () => {
    const plan = {
      id: 'p',
      root: {
        component: 'container',
        children: [
          { component: 'tree', props: { emptyText: '파일 없음' } },
          { component: 'accordion', props: { emptyText: '질문 없음' } },
          { component: 'dropdown-menu', props: { trigger: '메뉴', emptyText: '항목 없음' } },
          { component: 'command-palette', props: { loading: true, loadingText: '명령 불러오는 중' } },
        ],
      },
    } as never;
    const react = planToReactCode(plan, manifest);
    expect(react).toContain('emptyText="파일 없음"');
    expect(react).toContain('loading={true}');
    const html = planToHtmlCode(plan, manifest);
    expect(html).toContain('파일 없음');
    expect(html).toContain('질문 없음');
    expect(html).toContain('항목 없음');
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('명령 불러오는 중');
  });
});
