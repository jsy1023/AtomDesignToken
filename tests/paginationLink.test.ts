import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Pagination } from '../components/ui/Pagination';
import type { AtomManifest } from '../lib/services/atomManifest';
import { COMPONENT_CONTENT_PROPS } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (pagination links): Pagination only rendered <button>s, so
// a page list could not be middle-clicked into a new tab, link-copied,
// shared as ?page=2, or crawled, and a plan could not express page URLs
// at all — the generated screen's pagination was detached from the URL.
// Button (href) and Card (href) got link rendering in the previous
// cycles; Pagination is the remaining navigation surface.
const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

const getPageHref = (page: number) => `/posts?page=${page}`;

describe('Pagination as links', () => {
  it('renders prev/page/next anchors when getPageHref is set', () => {
    const html = renderToStaticMarkup(
      React.createElement(Pagination, { currentPage: 2, totalPages: 3, getPageHref } as never),
    );
    expect(html).not.toContain('<button');
    expect(html).toContain('href="/posts?page=1"');
    expect(html).toContain('href="/posts?page=2"');
    expect(html).toContain('href="/posts?page=3"');
    expect(html).toContain('atom-pagination-btn');
    expect(html).toContain('atom-pagination-active');
    expect(html).toContain('aria-current="page"');
    expect(html).toContain('aria-label="이전 페이지"');
    expect(html).toContain('aria-label="다음 페이지"');
    expect(html).toContain('aria-label="2 페이지"');
  });

  it('disabled prev/next are href-less anchors outside the tab order', () => {
    const first = renderToStaticMarkup(
      React.createElement(Pagination, { currentPage: 1, totalPages: 3, getPageHref } as never),
    );
    expect(first).not.toContain('href="/posts?page=0"');
    expect(first).toContain('aria-disabled="true"');
    expect(first).toContain('tabindex="-1"');
    const last = renderToStaticMarkup(
      React.createElement(Pagination, { currentPage: 3, totalPages: 3, getPageHref } as never),
    );
    expect(last).not.toContain('href="/posts?page=4"');
    expect(last).toContain('aria-disabled="true"');
    expect(last).toContain('tabindex="-1"');
  });

  it('keeps button rendering unchanged without getPageHref', () => {
    const html = renderToStaticMarkup(
      React.createElement(Pagination, { currentPage: 1, totalPages: 3 }),
    );
    expect(html).not.toContain('<a ');
    expect(html).toContain('<button');
    expect(html).toContain('disabled=""');
    expect(html).toContain('aria-current="page"');
  });

  it('link clicks notify onPageChange without blocking navigation; modifier/middle clicks stay native', () => {
    const source = fs.readFileSync(path.join(REPO, 'components/ui/Pagination.tsx'), 'utf-8');
    // Plain click: goTo (state + onPageChange) and no preventDefault, so
    // the browser still follows the href. Modified/middle clicks return
    // early so the new tab/window does not also move this page.
    expect(source).toMatch(/metaKey|ctrlKey/);
    expect(source).toMatch(/event\.button !== 0/);
    expect(source).not.toMatch(/preventDefault\(\)[\s\S]{0,80}goTo/);
  });

  it('manifest exposes pageHrefTemplate and plans validate + codegen it', () => {
    expect(COMPONENT_CONTENT_PROPS.pagination).toContain('pageHrefTemplate');
    const { plan, report } = validateCompositionRequest(
      {
        root: {
          component: 'pagination',
          props: { totalPages: 3, currentPage: 1, pageHrefTemplate: '/posts?page={page}' },
        },
      },
      manifest,
    );
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    const react = planToReactCode(plan!, manifest);
    expect(react).toContain('getPageHref={(page) => `/posts?page=${page}`}');
    expect(react).not.toContain('pageHrefTemplate');
    const html = planToHtmlCode(plan!, manifest);
    expect(html).toContain('href="/posts?page=1"');
    expect(html).toContain('href="/posts?page=2"');
    expect(html).toContain('href="/posts?page=3"');
    expect(html).toContain('aria-current="page"');
    // First page: prev is a disabled, href-less anchor; next links to 2.
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain('tabindex="-1"');
    expect(html).not.toContain('href="/posts?page=0"');
  });

  it('HTML codegen substitutes every {page} and disables next on the last page', () => {
    const { plan, report } = validateCompositionRequest(
      {
        root: {
          component: 'pagination',
          props: { totalPages: 3, currentPage: 3, pageHrefTemplate: '/p/{page}?from={page}' },
        },
      },
      manifest,
    );
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    const html = planToHtmlCode(plan!, manifest);
    expect(html).toContain('href="/p/2?from=2"');
    expect(html).not.toContain('{page}');
    expect(html).toContain('aria-disabled="true"');
    expect(html).not.toContain('href="/p/4?from=4"');
  });

  it('rejects a pageHrefTemplate without the {page} placeholder', () => {
    for (const pageHrefTemplate of ['/posts', '/posts?page=', '']) {
      const { report } = validateCompositionRequest(
        { root: { component: 'pagination', props: { totalPages: 3, pageHrefTemplate } } },
        manifest,
      );
      expect(report.ok, JSON.stringify(pageHrefTemplate)).toBe(false);
    }
  });

  it('React codegen escapes template-literal metacharacters in the template', () => {
    const { plan, report } = validateCompositionRequest(
      {
        root: {
          component: 'pagination',
          props: { totalPages: 3, pageHrefTemplate: '/posts/`x`\\?page={page}&q=${q}' },
        },
      },
      manifest,
    );
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    const react = planToReactCode(plan!, manifest);
    expect(react).toContain('getPageHref={(page) => `/posts/\\`x\\`\\\\?page=${page}&q=\\${q}`}');
  });
});
