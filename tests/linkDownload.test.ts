import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Avatar } from '../components/ui/Avatar';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (link download): Button/Card/Badge/Avatar render real
// anchors via href, but none could carry the download attribute, so a
// PDF/CSV download CTA needed a hand-rolled anchor and a plan could not
// express it at all — the generated screen navigated instead of saving.
const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

describe('download attribute on link components', () => {
  it('Button link carries download filename', () => {
    const html = renderToStaticMarkup(
      React.createElement(Button, { href: '/files/report.pdf', download: '보고서.pdf' } as never, '다운로드'),
    );
    expect(html).toContain('href="/files/report.pdf"');
    expect(html).toContain('download="보고서.pdf"');
  });

  it('Card/Badge/Avatar links carry bare download when true', () => {
    const card = renderToStaticMarkup(
      React.createElement(Card, { href: '/files/a.csv', download: true } as never, 'CSV'),
    );
    expect(card).toContain('download=""');
    const badge = renderToStaticMarkup(
      React.createElement(Badge, { href: '/files/a.csv', download: true } as never, 'CSV'),
    );
    expect(badge).toContain('download=""');
    const avatar = renderToStaticMarkup(
      React.createElement(Avatar, { href: '/files/a.png', download: 'a.png', fallback: 'A' } as never),
    );
    expect(avatar).toContain('download="a.png"');
  });

  it('disabled link drops download with href', () => {
    const html = renderToStaticMarkup(
      React.createElement(Button, { href: '/files/report.pdf', download: true, disabled: true } as never, '다운로드'),
    );
    expect(html).not.toContain('download');
    expect(html).not.toContain('href="/files/report.pdf"');
  });

  it('no download attribute without the prop', () => {
    const html = renderToStaticMarkup(
      React.createElement(Button, { href: '/guide' } as never, '가이드'),
    );
    expect(html).not.toContain('download');
  });

  it('plan button carries download into React and HTML codegen', () => {
    const { plan, report } = validateCompositionRequest(
      {
        title: '다운로드',
        root: {
          component: 'button',
          props: { children: '보고서 다운로드', href: '/files/report.pdf', download: '보고서.pdf' },
        },
      },
      manifest,
    );
    expect(report.errors).toEqual([]);
    expect(plan).not.toBeNull();
    expect(planToReactCode(plan!, manifest)).toContain('download="보고서.pdf"');
    const html = planToHtmlCode(plan!, manifest);
    expect(html).toContain('<a ');
    expect(html).toContain('download="보고서.pdf"');
  });

  it('plan rejects download without href and non-boolean/string download', () => {
    const noHref = validateCompositionRequest(
      { title: 'x', root: { component: 'badge', props: { children: 'CSV', download: true } } },
      manifest,
    );
    expect(noHref.report.errors.length).toBeGreaterThan(0);
    const badType = validateCompositionRequest(
      {
        title: 'x',
        root: { component: 'button', props: { children: 'x', href: '/a.pdf', download: 42 } },
      },
      manifest,
    );
    expect(badType.report.errors.length).toBeGreaterThan(0);
  });
});
