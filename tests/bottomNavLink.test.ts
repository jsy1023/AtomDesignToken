import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { BottomNav } from '../components/ui/BottomNav';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (bottom-nav links): Button/Card/Pagination gained link
// rendering, but BottomNav — the mobile navigation surface itself — only
// rendered <button>s. A real app tab bar could not middle-click into a
// new tab, copy a link, or be crawled, and a plan could not express tab
// URLs at all, so generated mobile screens had a dead tab bar.
const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

const items = [
  { id: 'home', label: '홈', href: '/' },
  { id: 'search', label: '검색', href: '/search' },
  { id: 'chat', label: '채팅', href: '/chat', disabled: true },
  { id: 'my', label: '마이' },
];

describe('BottomNav as links', () => {
  it('renders anchors for items with href, buttons for items without', () => {
    const html = renderToStaticMarkup(
      React.createElement(BottomNav, { items, defaultValue: 'home' } as never),
    );
    expect(html).toContain('href="/"');
    expect(html).toContain('href="/search"');
    expect(html).toContain('aria-current="page"');
    // The href-less item stays a button.
    expect(html).toContain('<button');
    expect(html).toContain('마이');
  });

  it('disabled link item drops href and leaves the tab order', () => {
    const html = renderToStaticMarkup(
      React.createElement(BottomNav, { items, defaultValue: 'home' } as never),
    );
    expect(html).not.toContain('href="/chat"');
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain('tabindex="-1"');
  });

  it('keeps button rendering unchanged without hrefs', () => {
    const html = renderToStaticMarkup(
      React.createElement(BottomNav, {
        items: [{ id: 'home', label: '홈' }, { id: 'search', label: '검색' }],
      }),
    );
    expect(html).not.toContain('<a ');
    expect(html).toContain('<button');
  });

  it('keyboard navigation includes link items', () => {
    const source = fs.readFileSync(path.join(REPO, 'components/ui/BottomNav.tsx'), 'utf-8');
    expect(source).toMatch(/a\[href\]/);
  });

  it('plan items carry href as a third segment and codegen emits it', () => {
    const { plan, report } = validateCompositionRequest(
      {
        title: '모바일 홈',
        root: {
          component: 'bottom-nav',
          props: {
            items: 'home:홈:/, search:검색:/search, disabled:chat:채팅:/chat, my:마이',
            active: 'home',
          },
        },
      },
      manifest,
    );
    expect(report.errors).toEqual([]);
    expect(plan).not.toBeNull();
    const react = planToReactCode(plan!, manifest);
    expect(react).toContain('href: "/"');
    expect(react).toContain('href: "/search"');
    expect(react).toContain('disabled: true');
    const html = planToHtmlCode(plan!, manifest);
    expect(html).toContain('href="/"');
    expect(html).toContain('href="/search"');
    // Disabled tab is not a link in HTML either.
    expect(html).not.toContain('href="/chat"');
    expect(html).toContain('aria-disabled="true"');
  });

  it('plan rejects an empty href segment', () => {
    const { report } = validateCompositionRequest(
      {
        title: '모바일 홈',
        root: { component: 'bottom-nav', props: { items: 'home:홈:, search:검색' } },
      },
      manifest,
    );
    expect(report.errors.length).toBeGreaterThan(0);
    expect(report.errors[0].message).toContain('href');
  });

  it('other items components keep label colons (no href parsing)', () => {
    const { plan, report } = validateCompositionRequest(
      {
        title: '메뉴',
        root: { component: 'command-palette', props: { items: 'edit:수정: 고급, delete:삭제' } },
      },
      manifest,
    );
    expect(report.errors).toEqual([]);
    expect(planToReactCode(plan!, manifest)).toContain('수정: 고급');
  });
});
