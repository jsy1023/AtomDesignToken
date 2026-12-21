// Pattern audit (plan accessible names for button/tabs/tree): an
// icon-only Button has no text, so aria-label is its only accessible
// name — but button/tabs/tree never registered aria-label in the
// manifest, so validation rejected the name outright. Tabs/Tree also
// need the name on the tablist/tree role element, not a wrapper div,
// and React Tree dropped aria-label via pickDataAttrs.
import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { planToHtmlCode, planToReactCode, planToVueCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';
import { Tree } from '../components/ui/Tree';
import type { AtomManifest } from '../lib/services/atomManifest';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

function validPlan() {
  const { plan, report } = validateCompositionRequest({
    id: 'names-demo',
    name: 'Names demo',
    root: {
      component: 'section',
      props: { 'aria-label': '도구' },
      children: [
        { component: 'button', props: { isIconOnly: true, 'aria-label': '검색 열기', children: '⌕' } },
        { component: 'button', props: { href: '/search', isIconOnly: true, 'aria-label': '검색 페이지', children: '⌕' } },
        { component: 'tabs', props: { 'aria-label': '주문 상태', children: '전체 / 진행 중' } },
        { component: 'tree', props: { 'aria-label': '파일 탐색', data: 'src > lib, README' } },
      ],
    },
  }, manifest);
  expect(report.errors).toEqual([]);
  return plan!;
}

describe('plan aria-label names button/tabs/tree in every codegen format', () => {
  it('react puts the names on Button, TabsList, and Tree', () => {
    const code = planToReactCode(validPlan(), manifest);
    expect(code).toContain('aria-label="검색 열기"');
    expect(code).toContain('aria-label="검색 페이지"');
    expect(code).toContain('<TabsList aria-label="주문 상태">');
    expect(code).toContain('aria-label="파일 탐색"');
  });

  it.each([
    ['html', planToHtmlCode],
    ['vue', planToVueCode],
  ] as const)('%s puts the names on button/anchor/tablist/tree roles', (_format, emit) => {
    const code = emit(validPlan(), manifest);
    expect(code).toMatch(/<button[^>]*aria-label="검색 열기"/);
    expect(code).toMatch(/<a[^>]*aria-label="검색 페이지"/);
    expect(code).toContain('role="tablist" aria-label="주문 상태"');
    expect(code).toContain('role="tree" aria-label="파일 탐색"');
  });

  it('React Tree forwards aria-label to the tree root', () => {
    const html = renderToStaticMarkup(
      React.createElement(Tree, { data: [{ id: 'src', label: 'src' }], 'aria-label': '파일 탐색' }),
    );
    expect(html).toContain('role="tree"');
    expect(html).toContain('aria-label="파일 탐색"');
  });
});

// Container/Layout `as` picks a landmark element (aside/nav/main/…),
// so a plan with two asides needs aria-label to tell them apart —
// Section registered it, Container/Layout did not, so validation
// rejected the name even though both React components forward it.
describe('plan aria-label names container/layout landmarks', () => {
  function landmarkPlan() {
    const { plan, report } = validateCompositionRequest({
      id: 'landmarks-demo',
      name: 'Landmarks demo',
      root: {
        component: 'layout',
        props: { as: 'main', 'aria-label': '본문' },
        children: [
          { component: 'container', props: { as: 'aside', 'aria-label': '관련 글', children: '관련 글 목록' } },
          { component: 'container', props: { as: 'nav', 'aria-label': '목차', children: '목차 링크' } },
        ],
      },
    }, manifest);
    expect(report.errors).toEqual([]);
    return plan!;
  }

  it('react keeps the landmark names', () => {
    const code = planToReactCode(landmarkPlan(), manifest);
    expect(code).toContain('aria-label="본문"');
    expect(code).toContain('aria-label="관련 글"');
    expect(code).toContain('aria-label="목차"');
  });

  it.each([
    ['html', planToHtmlCode],
    ['vue', planToVueCode],
  ] as const)('%s puts the names on the landmark elements', (_format, emit) => {
    const code = emit(landmarkPlan(), manifest);
    expect(code).toMatch(/<main[^>]*aria-label="본문"/);
    expect(code).toMatch(/<aside[^>]*aria-label="관련 글"/);
    expect(code).toMatch(/<nav[^>]*aria-label="목차"/);
  });
});
