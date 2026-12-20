import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { BottomNav } from '../components/ui/BottomNav';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';
import { parsePlanOptions } from '../packages/figma-plugin/src/planOptions';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

// Pattern audit (disabled items): DropdownMenu/CommandPalette/Accordion
// items and Select/Combobox/Radio/ToggleGroup options all carry a
// per-item `disabled`, but BottomNav items could not be disabled at all
// (a "coming soon" tab stayed tappable), and the plan scalar spelling
// ("home:홈, search:검색") had no way to say an item/option is disabled,
// so generated screens silently lost that state. Plan spelling:
// a "disabled:" segment prefix, e.g. "home:홈, disabled:search:검색".
function codeOf(children: unknown[]): string {
  const { plan, report } = validateCompositionRequest(
    { id: 'disabled-items', root: { component: 'container', children } },
    manifest,
  );
  expect(report.ok, JSON.stringify(report.errors)).toBe(true);
  return planToReactCode(plan!, manifest);
}
function htmlOf(children: unknown[]): string {
  const { plan, report } = validateCompositionRequest(
    { id: 'disabled-items', root: { component: 'container', children } },
    manifest,
  );
  expect(report.ok, JSON.stringify(report.errors)).toBe(true);
  return planToHtmlCode(plan!, manifest);
}
const bad = (node: unknown) =>
  validateCompositionRequest(
    { id: 'bad', root: { component: 'container', children: [node] } },
    manifest,
  ).report;

describe('disabled items/options in components and plans', () => {
  it('BottomNav renders a disabled item as a disabled button, never active by default', () => {
    const html = renderToStaticMarkup(React.createElement(BottomNav, {
      items: [
        { id: 'home', label: '홈', disabled: true },
        { id: 'search', label: '검색' },
      ],
    } as never));
    // Disabled attribute on the 홈 button only.
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>(?:<span[^>]*>)?홈/);
    expect(html).not.toMatch(/<button[^>]*disabled=""[^>]*>(?:<span[^>]*>)?검색/);
    // Uncontrolled default active skips the disabled first item.
    expect(html.indexOf('aria-current="page"')).toBeGreaterThan(html.indexOf('홈'));
  });

  it('plan parser reads the disabled: prefix and keeps plain entries unchanged', () => {
    const parsed = parsePlanOptions('home:홈, disabled:search:검색, 프로필', 'items');
    expect(parsed.options).toEqual([
      { value: 'home', label: '홈' },
      { value: 'search', label: '검색', disabled: true },
      { value: '프로필', label: '프로필' },
    ]);
    expect(parsePlanOptions('disabled:', 'items').error).toBeTruthy();
    expect(parsePlanOptions('home:홈, disabled:home:홈2', 'items').error).toContain('repeats');
  });

  it('disabled reaches React code for items and options', () => {
    const code = codeOf([
      { component: 'bottom-nav', props: { items: 'home:홈, disabled:search:검색', active: 'home' } },
      { component: 'select', props: { label: '언어', options: 'ko:한국어, disabled:ja:일본어' } },
      { component: 'dropdown-menu', props: { trigger: '메뉴', items: 'edit:수정, disabled:del:삭제' } },
      { component: 'accordion', props: { items: '제목:내용, disabled:제목2:내용2' } },
    ]);
    expect(code).toContain('{ id: "search", label: "검색", disabled: true }');
    expect(code).toContain('{ value: "ja", label: "일본어", disabled: true }');
    expect(code).toContain('{ id: "del", label: "삭제", disabled: true }');
    expect(code).toContain('title: "제목2", content: "내용2", disabled: true');
  });

  it('disabled reaches HTML code as native disabled / aria-disabled', () => {
    const html = htmlOf([
      { component: 'bottom-nav', props: { items: 'home:홈, disabled:search:검색', active: 'home' } },
      { component: 'select', props: { label: '언어', options: 'ko:한국어, disabled:ja:일본어' } },
      { component: 'radio', props: { name: 'lang', options: 'ko:한국어, disabled:ja:일본어' } },
      { component: 'toggle-group', props: { label: '보기', options: 'list:목록, disabled:grid:격자' } },
      { component: 'dropdown-menu', props: { trigger: '메뉴', items: 'edit:수정, disabled:del:삭제' } },
      { component: 'command-palette', props: { items: 'new:새 문서, disabled:open:열기' } },
    ]);
    expect(html).toContain('<option value="ja" disabled>일본어</option>');
    expect(html).toMatch(/<input class="atom-radio" type="radio" name="lang" value="ja" disabled \/>/);
    expect(html).toMatch(/<button type="button" class="atom-toggle-group-item" aria-pressed="false" data-value="grid" disabled>격자<\/button>/);
    expect(html).toMatch(/<button type="button" class="atom-dropdown-item" data-value="del" disabled>삭제<\/button>/);
    expect(html).toMatch(/<li role="option" data-value="open" aria-disabled="true"><button type="button" class="atom-command-palette-item" disabled>열기<\/button><\/li>/);
    // Bottom-nav disabled item is not a link.
    expect(html).toMatch(/<span class="atom-bottom-nav-item" data-value="search" aria-disabled="true"><span class="atom-bottom-nav-label">검색<\/span><\/span>/);
  });

  it('breadcrumb rejects the disabled marker instead of silently dropping it', () => {
    const report = bad({ component: 'breadcrumb', props: { items: '홈:/, disabled:설정:/settings' } });
    expect(report.ok).toBe(false);
    expect(JSON.stringify(report.errors)).toContain('disabled');
  });
});
