import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DropdownMenu } from '../components/ui/DropdownMenu';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (dropdown menu links): Button/Card/Pagination/BottomNav/
// Sidebar gained link rendering, but DropdownMenu items only rendered
// <button>s. The canonical account menu (프로필/설정/문서) is navigation,
// yet it could not middle-click, copy a link, or be crawled, and a plan
// could not express item URLs at all.
const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

const items = [
  { id: 'profile', label: '프로필', href: '/profile' },
  { id: 'docs', label: '문서', href: 'https://example.com/docs', target: '_blank' },
  { id: 'billing', label: '결제', href: '/billing', disabled: true },
  { id: 'logout', label: '로그아웃', variant: 'danger' as const },
];

describe('DropdownMenu items as links', () => {
  it('renders anchors for items with href, buttons for items without', () => {
    const html = renderToStaticMarkup(
      React.createElement(DropdownMenu, { trigger: '계정', items, defaultOpen: true } as never),
    );
    expect(html).toContain('href="/profile"');
    expect(html).toContain('role="menuitem"');
    // The href-less danger action stays a button.
    expect(html).toContain('<button');
    expect(html).toContain('로그아웃');
  });

  it('_blank link item merges noopener noreferrer', () => {
    const html = renderToStaticMarkup(
      React.createElement(DropdownMenu, { trigger: '계정', items, defaultOpen: true } as never),
    );
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
  });

  it('disabled link item drops href and leaves the tab order', () => {
    const html = renderToStaticMarkup(
      React.createElement(DropdownMenu, { trigger: '계정', items, defaultOpen: true } as never),
    );
    expect(html).not.toContain('href="/billing"');
    expect(html).toContain('aria-disabled="true"');
  });

  it('keeps button rendering unchanged without hrefs', () => {
    const html = renderToStaticMarkup(
      React.createElement(DropdownMenu, {
        trigger: '메뉴',
        items: [{ id: 'edit', label: '수정' }],
        defaultOpen: true,
      }),
    );
    expect(html).not.toContain('<a ');
    expect(html).toContain('<button');
  });

  it('plan items carry href as a third segment and codegen emits it', () => {
    const { plan, report } = validateCompositionRequest(
      {
        title: '계정 메뉴',
        root: {
          component: 'dropdown-menu',
          props: {
            trigger: '계정',
            items: 'profile:프로필:/profile, disabled:billing:결제:/billing, logout:로그아웃',
          },
        },
      },
      manifest,
    );
    expect(report.errors).toEqual([]);
    expect(plan).not.toBeNull();
    const react = planToReactCode(plan!, manifest);
    expect(react).toContain('href: "/profile"');
    expect(react).toContain('disabled: true');
    const html = planToHtmlCode(plan!, manifest);
    expect(html).toContain('href="/profile"');
    // Disabled item is not a link in HTML either.
    expect(html).not.toContain('href="/billing"');
    expect(html).toContain('aria-disabled="true"');
  });

  it('plan rejects an empty href segment', () => {
    const { report } = validateCompositionRequest(
      {
        title: '계정 메뉴',
        root: { component: 'dropdown-menu', props: { items: 'profile:프로필:, logout:로그아웃' } },
      },
      manifest,
    );
    expect(report.errors.length).toBeGreaterThan(0);
    expect(report.errors[0].message).toContain('href');
  });
});
