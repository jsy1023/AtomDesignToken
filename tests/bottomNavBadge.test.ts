import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { BottomNav } from '../components/ui/BottomNav';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (bottom-nav badge): NavLink and Sidebar items carry a
// badge, but BottomNav — the mobile tab bar where unread counts matter
// most — had no badge at all. Items are data-driven, so an app could not
// show "알림 3" without hand-rolling the whole bar, and a plan could not
// express the count either.
const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

describe('BottomNav item badge', () => {
  it('renders a count badge next to the label with an accessible name', () => {
    const html = renderToStaticMarkup(
      React.createElement(BottomNav, {
        items: [
          { id: 'home', label: '홈', href: '/' },
          { id: 'alerts', label: '알림', href: '/alerts', badge: 3 },
          { id: 'cart', label: '장바구니', badge: 'NEW' },
        ],
        defaultValue: 'home',
      } as never),
    );
    expect(html).toContain('atom-bottom-nav-badge');
    expect(html).toContain('>3</span>');
    expect(html).toContain('>NEW</span>');
    // The count is part of the tab's accessible name, not a bare number
    // a screen reader would read without context.
    expect(html).toContain('aria-label="알림, 새 알림 3개"');
  });

  it('badgeLabel overrides the accessible name; zero/empty badges render nothing', () => {
    const html = renderToStaticMarkup(
      React.createElement(BottomNav, {
        items: [
          { id: 'cart', label: '장바구니', badge: 2, badgeLabel: '장바구니, 담긴 상품 2개' },
          { id: 'home', label: '홈', badge: 0 },
          { id: 'my', label: '마이', badge: '' },
        ],
      } as never),
    );
    expect(html).toContain('aria-label="장바구니, 담긴 상품 2개"');
    expect(html.match(/atom-bottom-nav-badge/g)).toHaveLength(1);
    expect(html).not.toContain('>0</span>');
  });

  it('badge text follows locale', () => {
    const html = renderToStaticMarkup(
      React.createElement(BottomNav, {
        items: [{ id: 'alerts', label: 'Alerts', badge: 5 }],
        locale: 'en',
      } as never),
    );
    expect(html).toContain('aria-label="Alerts, 5 new notifications"');
  });

  it('plan items carry the badge in brackets and codegen emits it', () => {
    const { plan, report } = validateCompositionRequest(
      {
        title: '모바일 홈',
        root: {
          component: 'bottom-nav',
          props: {
            items: 'home:홈:/, alerts:알림[3]:/alerts, disabled:chat:채팅[9], my:마이',
            active: 'home',
          },
        },
      },
      manifest,
    );
    expect(report.errors).toEqual([]);
    expect(plan).not.toBeNull();
    const react = planToReactCode(plan!, manifest);
    expect(react).toContain('badge: "3"');
    expect(react).toContain('badge: "9"');
    expect(react).toContain('disabled: true');
    const html = planToHtmlCode(plan!, manifest);
    expect(html).toContain('atom-bottom-nav-badge');
    expect(html).toContain('>3</span>');
    expect(html).toContain('aria-label="알림, 새 알림 3개"');
  });

  it('plan rejects an empty badge bracket', () => {
    const { report } = validateCompositionRequest(
      {
        title: '모바일 홈',
        root: { component: 'bottom-nav', props: { items: 'alerts:알림[], home:홈' } },
      },
      manifest,
    );
    expect(report.errors.length).toBeGreaterThan(0);
    expect(report.errors[0].message).toContain('badge');
  });

  it('other items components keep label brackets (no badge parsing)', () => {
    const { plan, report } = validateCompositionRequest(
      {
        title: '메뉴',
        root: { component: 'dropdown-menu', props: { items: 'edit:수정[초안], delete:삭제' } },
      },
      manifest,
    );
    expect(report.errors).toEqual([]);
    expect(planToReactCode(plan!, manifest)).toContain('수정[초안]');
  });
});
