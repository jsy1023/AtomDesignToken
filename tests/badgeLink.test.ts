import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Badge } from '../components/ui/Badge';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (badge links): Button/Card/Pagination/BottomNav/Sidebar/
// DropdownMenu gained link rendering, but Badge only rendered a <span>.
// Tag/topic chips are navigation (a topic badge leads to the filtered
// list), yet they could not middle-click, copy a link, or be crawled,
// and a plan could not express a badge URL at all.
const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

describe('Badge as a link', () => {
  it('renders an anchor with badge styling when href is set', () => {
    const html = renderToStaticMarkup(
      React.createElement(Badge, { href: '/topics/react', variant: 'primary' } as never, 'React'),
    );
    expect(html).toContain('<a ');
    expect(html).toContain('href="/topics/react"');
    expect(html).toContain('atom-badge');
    expect(html).toContain('React');
  });

  it('_blank badge merges noopener noreferrer', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        Badge,
        { href: 'https://example.com', target: '_blank', rel: 'nofollow' } as never,
        '외부',
      ),
    );
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="nofollow noopener noreferrer"');
  });

  it('disabled link badge drops href and leaves the tab order', () => {
    const html = renderToStaticMarkup(
      React.createElement(Badge, { href: '/topics/react', disabled: true } as never, 'React'),
    );
    expect(html).not.toContain('href="/topics/react"');
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain('tabindex="-1"');
  });

  it('keeps span rendering unchanged without href', () => {
    const html = renderToStaticMarkup(React.createElement(Badge, { variant: 'success' }, '온라인'));
    expect(html).toContain('<span');
    expect(html).not.toContain('<a ');
  });

  it('plan badge carries href and codegen emits the anchor', () => {
    const { plan, report } = validateCompositionRequest(
      {
        title: '주제',
        root: {
          component: 'badge',
          props: { children: 'React', href: '/topics/react', target: '_blank' },
        },
      },
      manifest,
    );
    expect(report.errors).toEqual([]);
    expect(plan).not.toBeNull();
    const react = planToReactCode(plan!, manifest);
    expect(react).toContain('href="/topics/react"');
    const html = planToHtmlCode(plan!, manifest);
    expect(html).toContain('<a ');
    expect(html).toContain('href="/topics/react"');
    expect(html).toContain('rel="noopener noreferrer"');
  });

  it('plan rejects target/rel without href', () => {
    const { report } = validateCompositionRequest(
      {
        title: '주제',
        root: { component: 'badge', props: { children: 'React', target: '_blank' } },
      },
      manifest,
    );
    expect(report.errors.length).toBeGreaterThan(0);
    expect(report.errors[0].message).toContain('href');
  });
});
