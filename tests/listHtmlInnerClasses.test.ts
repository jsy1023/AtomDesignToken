import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

function htmlOf(component: string, props: Record<string, unknown>): string {
  const { plan, report } = validateCompositionRequest(
    { id: 'list-html', root: { component: 'container', children: [{ component, props }] } },
    manifest,
  );
  expect(report.ok, JSON.stringify(report.errors)).toBe(true);
  return planToHtmlCode(plan!, manifest);
}

// React Tree/CommandPalette/DropdownMenu/Pagination style their inner
// elements (atom-tree-item/-node/-label/-children, atom-command-palette-
// list/-item, atom-dropdown-trigger/-menu/-item, atom-pagination-btn).
// The HTML codegen emitted bare <li>/<a>/<button>/<summary> for these
// surfaces, so generated HTML rendered unstyled: no tree indent or
// selected row, no palette list padding or item rows, no dropdown menu
// surface, no pagination buttons (the pageHrefTemplate branch already
// carried the classes; the plain branch did not).
describe('plan HTML list surfaces carry their inner atom classes', () => {
  it('tree items, node rows, labels, children and selected state', () => {
    const html = htmlOf('tree', { data: 'src > components, src > lib, README', selectedId: 'src/lib' });
    expect(html).toContain('class="atom-tree-item" role="treeitem"');
    expect(html).toContain('atom-tree-node is-selected');
    expect(html).toContain('<span class="atom-tree-label">lib</span>');
    expect(html).toContain('class="atom-tree-list atom-tree-children" role="group"');
  });

  it('tree loading and empty rows', () => {
    expect(htmlOf('tree', { loading: true })).toContain('class="atom-tree-loading" role="status"');
    expect(htmlOf('tree', { emptyText: '파일 없음' })).toContain('class="atom-tree-empty" role="status"');
  });

  it('command palette list and items (link, disabled, loading, empty)', () => {
    const html = htmlOf('command-palette', { items: 'open:열기:/open, disabled:del:삭제' });
    expect(html).toMatch(/<ul id="[^"]+" class="atom-command-palette-list" role="listbox">/);
    expect(html).toContain('class="atom-command-palette-item" href="/open"');
    expect(html).toContain('<button type="button" class="atom-command-palette-item" disabled>삭제</button>');
    expect(htmlOf('command-palette', { items: 'open:열기', loading: true }))
      .toContain('class="atom-command-palette-loading" role="status"');
    expect(htmlOf('command-palette', { emptyText: '명령 없음' }))
      .toContain('class="atom-command-palette-empty"');
  });

  it('dropdown trigger, menu and items (link, button, disabled, empty)', () => {
    const html = htmlOf('dropdown-menu', {
      trigger: '더보기',
      items: 'profile:프로필:/profile, edit:수정, disabled:del:삭제',
    });
    expect(html).toContain('<summary class="atom-dropdown-trigger">더보기</summary>');
    expect(html).toContain('<ul class="atom-dropdown-menu" role="menu">');
    expect(html).toContain('class="atom-dropdown-item" href="/profile"');
    expect(html).toContain('<button type="button" class="atom-dropdown-item" data-value="edit">수정</button>');
    expect(html).toMatch(/atom-dropdown-item[^>]*data-value="del"[^>]*disabled/);
    expect(htmlOf('dropdown-menu', { trigger: '메뉴', emptyText: '항목 없음' }))
      .toContain('class="atom-dropdown-empty"');
  });

  it('pagination buttons without a href template', () => {
    const html = htmlOf('pagination', { totalPages: 3, currentPage: 2 });
    expect(html).toContain('<button type="button" class="atom-pagination-btn" aria-label="1 페이지">1</button>');
    expect(html).toContain('<button type="button" class="atom-pagination-btn atom-pagination-active" aria-current="page" aria-label="2 페이지">2</button>');
  });
});
