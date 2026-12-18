import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Breadcrumb } from '../components/ui/Breadcrumb';
import { BottomNav } from '../components/ui/BottomNav';
import { Avatar } from '../components/ui/Avatar';
import fs from 'fs';
import path from 'path';
import { COMPONENT_CONTENT_PROPS, type AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

// Pattern audit (component internal strings, round 3): the locale pass
// covered Korean defaults, but three English defaults were left behind —
// Breadcrumb's landmark defaults to aria-label="Breadcrumb", BottomNav
// hardcodes aria-label="Bottom navigation" with no override at all, and
// Avatar's default alt is "Avatar". A Korean (default) or Japanese screen
// announces English landmark names it cannot change, while every other
// component follows `locale` (default 'ko').
describe('landmark/avatar internal strings follow locale', () => {
  it('Breadcrumb landmark label follows locale, explicit ariaLabel wins', () => {
    const items = [{ label: '홈', href: '/' }, { label: '설정' }];
    const ko = renderToStaticMarkup(React.createElement(Breadcrumb, { items } as never));
    expect(ko).toContain('aria-label="탐색 경로"');
    const en = renderToStaticMarkup(React.createElement(Breadcrumb, { items, locale: 'en' } as never));
    expect(en).toContain('aria-label="Breadcrumb"');
    const ja = renderToStaticMarkup(React.createElement(Breadcrumb, { items, locale: 'ja' } as never));
    expect(ja).toContain('aria-label="パンくずリスト"');
    const custom = renderToStaticMarkup(
      React.createElement(Breadcrumb, { items, locale: 'en', ariaLabel: 'You are here' } as never),
    );
    expect(custom).toContain('aria-label="You are here"');
  });

  it('BottomNav landmark label follows locale and can be overridden', () => {
    const items = [{ id: 'home', label: '홈' }, { id: 'search', label: '검색' }];
    const ko = renderToStaticMarkup(React.createElement(BottomNav, { items } as never));
    expect(ko).toContain('aria-label="하단 탐색"');
    expect(ko).not.toContain('Bottom navigation');
    const en = renderToStaticMarkup(React.createElement(BottomNav, { items, locale: 'en' } as never));
    expect(en).toContain('aria-label="Bottom navigation"');
    const ja = renderToStaticMarkup(React.createElement(BottomNav, { items, locale: 'ja' } as never));
    expect(ja).toContain('aria-label="下部ナビゲーション"');
    const custom = renderToStaticMarkup(
      React.createElement(BottomNav, { items, 'aria-label': '주요 탭' } as never),
    );
    expect(custom).toContain('aria-label="주요 탭"');
  });

  it('Avatar default alt follows locale, explicit alt wins', () => {
    const ko = renderToStaticMarkup(React.createElement(Avatar, {} as never));
    expect(ko).toContain('aria-label="아바타"');
    const ja = renderToStaticMarkup(React.createElement(Avatar, { locale: 'ja' } as never));
    expect(ja).toContain('aria-label="アバター"');
    const en = renderToStaticMarkup(React.createElement(Avatar, { locale: 'en' } as never));
    expect(en).toContain('aria-label="Avatar"');
    const named = renderToStaticMarkup(React.createElement(Avatar, { alt: '정수영' } as never));
    expect(named).toContain('aria-label="정수영"');
  });

  it('HTML codegen names the nav landmarks in the plan locale', () => {
    const { plan, report } = validateCompositionRequest({
      id: 'nav-demo', name: 'Nav demo',
      root: {
        component: 'container',
        children: [
          { component: 'breadcrumb', props: { items: '홈:/, 설정', locale: 'ja' } },
          { component: 'bottom-nav', props: { items: 'home:홈, search:검색' } },
        ],
      },
    }, manifest);
    expect(report.errors).toEqual([]);
    const html = planToHtmlCode(plan!, manifest);
    expect(html).toContain('aria-label="パンくずリスト"');
    expect(html).toContain('aria-label="하단 탐색"');
  });

  it('plan manifest exposes locale for breadcrumb and bottom-nav', () => {
    expect(COMPONENT_CONTENT_PROPS.breadcrumb).toContain('locale');
    expect(COMPONENT_CONTENT_PROPS['bottom-nav']).toContain('locale');
  });
});
