import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Footer } from '../components/ui/Footer';
import { Section } from '../components/ui/Layout';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode, planToVueCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

const COLUMNS = '제품:기능=/features; 회사:소개=/about';

// General inspection 2026-12-20: the Footer link-column <nav> had no
// accessible name, so on a landing page it was indistinguishable from
// the Navbar nav landmark, and React Footer silently dropped
// aria-label/locale. Section accepted aria-label in React but the plan
// manifest did not register it, so a named section landmark could not
// be expressed in a composition plan at all.
describe('Footer/Section landmark names', () => {
  it('Footer nav carries a locale landmark name by default', () => {
    const ko = renderToStaticMarkup(
      React.createElement(Footer, {
        brand: 'AtomSystem',
        columns: [{ title: '제품', links: [{ label: '기능', href: '/features' }] }],
      }),
    );
    expect(ko).toMatch(/<nav[^>]*aria-label="푸터 탐색"/);
    const en = renderToStaticMarkup(
      React.createElement(Footer, {
        locale: 'en',
        columns: [{ title: 'Product', links: [{ label: 'Features', href: '/features' }] }],
      } as React.ComponentProps<typeof Footer>),
    );
    expect(en).toMatch(/<nav[^>]*aria-label="Footer navigation"/);
    const ja = renderToStaticMarkup(
      React.createElement(Footer, {
        locale: 'ja',
        columns: [{ title: '製品', links: [{ label: '機能', href: '/features' }] }],
      } as React.ComponentProps<typeof Footer>),
    );
    expect(ja).toMatch(/<nav[^>]*aria-label="フッターナビゲーション"/);
  });

  it('Footer aria-label overrides the nav landmark name', () => {
    const html = renderToStaticMarkup(
      React.createElement(Footer, {
        'aria-label': '사이트맵',
        columns: [{ title: '제품', links: [{ label: '기능', href: '/features' }] }],
      } as React.ComponentProps<typeof Footer>),
    );
    expect(html).toMatch(/<nav[^>]*aria-label="사이트맵"/);
  });

  it('Section renders its aria-label as a named region', () => {
    const html = renderToStaticMarkup(
      React.createElement(Section, { 'aria-label': '요금제', surface: 'subtle' }, '본문'),
    );
    expect(html).toMatch(/<section[^>]*aria-label="요금제"/);
  });

  it('manifest registers footer aria-label/locale and section aria-label', () => {
    const footer = manifest.components.find((c) => c.id === 'footer');
    expect(footer?.props).toEqual(expect.arrayContaining(['aria-label', 'locale']));
    const section = manifest.components.find((c) => c.id === 'section');
    expect(section?.props).toEqual(expect.arrayContaining(['aria-label']));
  });

  it('plan footer/section landmark names validate and survive codegen', () => {
    const { plan, report } = validateCompositionRequest(
      {
        id: 'home',
        root: {
          component: 'container',
          children: [
            {
              component: 'section',
              props: { 'aria-label': '요금제', surface: 'subtle' },
              children: [{ component: 'text', props: { children: '요금 안내' } }],
            },
            {
              component: 'footer',
              props: { brand: 'AtomSystem', columns: COLUMNS, locale: 'en' },
            },
          ],
        },
      },
      manifest,
    );
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);

    const react = planToReactCode(plan!, manifest);
    expect(react).toContain('aria-label="요금제"');
    expect(react).toContain('locale="en"');

    const html = planToHtmlCode(plan!, manifest);
    expect(html).toMatch(/<section[^>]*aria-label="요금제"/);
    expect(html).toMatch(/<nav[^>]*class="atom-footer-nav"[^>]*aria-label="Footer navigation"|<nav[^>]*aria-label="Footer navigation"[^>]*class="atom-footer-nav"/);

    const vue = planToVueCode(plan!, manifest);
    expect(vue).toContain('aria-label="요금제"');
    expect(vue).toContain('Footer navigation');
  });

  it('plan footer aria-label overrides the generated nav name', () => {
    const { plan, report } = validateCompositionRequest(
      {
        id: 'home',
        root: {
          component: 'footer',
          props: { columns: COLUMNS, 'aria-label': '사이트맵' },
        },
      },
      manifest,
    );
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    const html = planToHtmlCode(plan!, manifest);
    expect(html).toContain('aria-label="사이트맵"');
    expect(html).not.toContain('aria-label="푸터 탐색"');
  });
});
