import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Card } from '../components/ui/Card';
import type { AtomManifest } from '../lib/services/atomManifest';
import { COMPONENT_CONTENT_PROPS } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (link card): product/article cards navigate to a detail
// page, but Card could only be a div (role="button" with onClick). That
// loses middle-click / open-in-new-tab / copy-link, announces as a button
// instead of a link, and a plan could not express it at all — the
// generated screen had a dead card. Button got href last cycle; Card is
// the other surface whose whole job is often navigation.
const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

describe('Card as a link', () => {
  it('renders an anchor with card styling when href is set', () => {
    const html = renderToStaticMarkup(
      React.createElement(Card, { href: '/products/1' } as never, '상품'),
    );
    expect(html).toContain('<a ');
    expect(html).toContain('href="/products/1"');
    expect(html).toContain('atom-card');
    expect(html).toContain('atom-card-interactive');
    expect(html).not.toContain('role="button"');
  });

  it('adds noopener noreferrer for target=_blank, merging caller rel', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        Card,
        { href: 'https://example.com', target: '_blank', rel: 'nofollow' } as never,
        '외부',
      ),
    );
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="nofollow noopener noreferrer"');
  });

  it('disabled link card is not navigable or focusable', () => {
    const html = renderToStaticMarkup(
      React.createElement(Card, { href: '/products/1', disabled: true } as never, '준비 중'),
    );
    expect(html).not.toContain('href=');
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain('tabindex="-1"');
  });

  it('manifest exposes href/target/rel/disabled and plans validate + codegen them', () => {
    expect(COMPONENT_CONTENT_PROPS.card).toEqual(
      expect.arrayContaining(['href', 'target', 'rel', 'disabled']),
    );
    const { plan, report } = validateCompositionRequest(
      {
        root: {
          component: 'card',
          props: { children: '상품', href: 'https://example.com', target: '_blank' },
        },
      },
      manifest,
    );
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    const react = planToReactCode(plan!, manifest);
    expect(react).toContain('href="https://example.com"');
    expect(react).toContain('target="_blank"');
    const html = planToHtmlCode(plan!, manifest);
    expect(html).toContain('<a ');
    expect(html).toContain('href="https://example.com"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).not.toContain('<section');
  });

  it('rejects target/rel without href and bad target', () => {
    for (const props of [
      { children: '상품', target: '_blank' },
      { children: '상품', rel: 'nofollow' },
      { children: '상품', href: '/x', target: '_blnak' },
    ]) {
      const { report } = validateCompositionRequest(
        { root: { component: 'card', props } },
        manifest,
      );
      expect(report.ok, JSON.stringify(props)).toBe(false);
    }
  });

  it('HTML codegen drops href for a disabled link card', () => {
    const { plan, report } = validateCompositionRequest(
      {
        root: {
          component: 'card',
          props: { children: '준비 중', href: '/products/1', disabled: true },
        },
      },
      manifest,
    );
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    const html = planToHtmlCode(plan!, manifest);
    expect(html).toContain('<a ');
    expect(html).not.toContain('href=');
    expect(html).toContain('aria-disabled="true"');
  });
});
