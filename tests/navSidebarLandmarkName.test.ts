import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Nav } from '../components/ui/Nav';
import { Sidebar } from '../components/ui/Sidebar';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode, planToVueCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

// General inspection 2026-12-20: Nav (<nav>) and Sidebar (<aside>) are
// landmarks with aria-label registered in the plan manifest, but unlike
// Breadcrumb/BottomNav/Footer they had no locale default name and no
// locale prop at all — a page with a navbar, a nav, and a footer nav
// announced three indistinguishable navigation landmarks, and passing
// locale leaked onto the DOM element instead of localizing anything.
describe('Nav/Sidebar landmark names', () => {
  it('Nav carries a locale landmark name by default', () => {
    expect(renderToStaticMarkup(React.createElement(Nav, null, '홈')))
      .toMatch(/<nav[^>]*aria-label="탐색"/);
    const en = renderToStaticMarkup(
      React.createElement(Nav, { locale: 'en' } as React.ComponentProps<typeof Nav>, 'Home'),
    );
    expect(en).toMatch(/<nav[^>]*aria-label="Navigation"/);
    expect(en).not.toContain('locale=');
    const ja = renderToStaticMarkup(
      React.createElement(Nav, { locale: 'ja' } as React.ComponentProps<typeof Nav>, 'ホーム'),
    );
    expect(ja).toMatch(/<nav[^>]*aria-label="ナビゲーション"/);
  });

  it('Sidebar carries a locale landmark name by default', () => {
    expect(renderToStaticMarkup(React.createElement(Sidebar, null, '메뉴')))
      .toMatch(/<aside[^>]*aria-label="사이드바"/);
    const en = renderToStaticMarkup(
      React.createElement(Sidebar, { locale: 'en' } as React.ComponentProps<typeof Sidebar>, 'Menu'),
    );
    expect(en).toMatch(/<aside[^>]*aria-label="Sidebar"/);
    expect(en).not.toContain('locale=');
    const ja = renderToStaticMarkup(
      React.createElement(Sidebar, { locale: 'ja' } as React.ComponentProps<typeof Sidebar>, 'メニュー'),
    );
    expect(ja).toMatch(/<aside[^>]*aria-label="サイドバー"/);
  });

  it('explicit aria-label overrides, aria-labelledby suppresses the default', () => {
    const nav = renderToStaticMarkup(
      React.createElement(Nav, { 'aria-label': '카테고리' }, '홈'),
    );
    expect(nav).toMatch(/<nav[^>]*aria-label="카테고리"/);
    const labelled = renderToStaticMarkup(
      React.createElement(Sidebar, { 'aria-labelledby': 'side-title' }, '메뉴'),
    );
    expect(labelled).toContain('aria-labelledby="side-title"');
    expect(labelled).not.toContain('aria-label=');
  });

  it('manifest registers locale for nav and sidebar', () => {
    for (const id of ['nav', 'sidebar']) {
      const component = manifest.components.find((c) => c.id === id);
      expect(component?.props, id).toEqual(expect.arrayContaining(['aria-label', 'locale']));
    }
  });

  it('plan nav/sidebar locale validates and survives codegen with default names', () => {
    const { plan, report } = validateCompositionRequest(
      {
        id: 'app',
        root: {
          component: 'container',
          children: [
            { component: 'nav', props: { locale: 'en' }, children: [{ component: 'text', props: { children: 'Home' } }] },
            { component: 'sidebar', props: { locale: 'ja' }, children: [{ component: 'text', props: { children: 'メニュー' } }] },
          ],
        },
      },
      manifest,
    );
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);

    const react = planToReactCode(plan!, manifest);
    expect(react).toContain('locale="en"');
    expect(react).toContain('locale="ja"');

    const html = planToHtmlCode(plan!, manifest);
    expect(html).toMatch(/<nav[^>]*aria-label="Navigation"/);
    expect(html).toMatch(/<aside[^>]*aria-label="サイドバー"/);

    const vue = planToVueCode(plan!, manifest);
    expect(vue).toContain('Navigation');
    expect(vue).toContain('サイドバー');
  });

  it('plan aria-label overrides the generated default name', () => {
    const { plan, report } = validateCompositionRequest(
      {
        id: 'app',
        root: { component: 'nav', props: { 'aria-label': '카테고리', locale: 'en' } },
      },
      manifest,
    );
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    const html = planToHtmlCode(plan!, manifest);
    expect(html).toMatch(/<nav[^>]*aria-label="카테고리"/);
    expect(html).not.toContain('aria-label="Navigation"');
  });
});
