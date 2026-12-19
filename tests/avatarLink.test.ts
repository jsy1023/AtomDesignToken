import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Avatar } from '../components/ui/Avatar';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (avatar links): Button/Card/Pagination/BottomNav/Sidebar/
// DropdownMenu/CommandPalette/Badge gained link rendering, but Avatar only
// rendered a <div>. A profile avatar is navigation (comment author →
// profile page), yet it could not middle-click, copy a link, or be
// crawled, and a plan could not express an avatar URL at all.
const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

describe('Avatar as a link', () => {
  it('renders an anchor with avatar styling when href is set', () => {
    const html = renderToStaticMarkup(
      React.createElement(Avatar, { href: '/users/kim', alt: '김철수', fallback: 'CS' } as never),
    );
    expect(html).toContain('<a ');
    expect(html).toContain('href="/users/kim"');
    expect(html).toContain('atom-avatar');
    expect(html).toContain('CS');
  });

  it('_blank avatar merges noopener noreferrer', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        Avatar,
        { href: 'https://example.com/kim', target: '_blank', rel: 'nofollow', alt: '김철수' } as never,
      ),
    );
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="nofollow noopener noreferrer"');
  });

  it('disabled link avatar drops href and leaves the tab order', () => {
    const html = renderToStaticMarkup(
      React.createElement(Avatar, { href: '/users/kim', disabled: true, alt: '김철수' } as never),
    );
    expect(html).not.toContain('href="/users/kim"');
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain('tabindex="-1"');
  });

  it('keeps div rendering unchanged without href', () => {
    const html = renderToStaticMarkup(
      React.createElement(Avatar, { alt: '김철수', fallback: 'CS' }),
    );
    expect(html).toContain('<div');
    expect(html).not.toContain('<a ');
  });

  it('plan avatar carries href and codegen emits the anchor', () => {
    const { plan, report } = validateCompositionRequest(
      {
        title: '프로필',
        root: {
          component: 'avatar',
          props: { alt: '김철수', fallback: 'CS', href: '/users/kim', target: '_blank' },
        },
      },
      manifest,
    );
    expect(report.errors).toEqual([]);
    expect(plan).not.toBeNull();
    const react = planToReactCode(plan!, manifest);
    expect(react).toContain('href="/users/kim"');
    const html = planToHtmlCode(plan!, manifest);
    expect(html).toContain('<a ');
    expect(html).toContain('href="/users/kim"');
    expect(html).toContain('rel="noopener noreferrer"');
  });

  it('plan rejects target/rel without href', () => {
    const { report } = validateCompositionRequest(
      {
        title: '프로필',
        root: { component: 'avatar', props: { alt: '김철수', target: '_blank' } },
      },
      manifest,
    );
    expect(report.errors.length).toBeGreaterThan(0);
    expect(report.errors[0].message).toContain('href');
  });
});
