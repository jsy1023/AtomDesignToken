import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Stepper } from '../components/ui/Stepper';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (stepper step links): Button/Card/Pagination/BottomNav/
// Sidebar/DropdownMenu/CommandPalette/Badge/Avatar gained link rendering,
// but Stepper steps were plain <li> text. In a checkout flow the done
// steps are navigation back to earlier pages, yet they could not
// middle-click, copy a link, or be crawled, and a plan could not express
// a step URL at all.
const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

const plan = (props: Record<string, unknown>) => ({
  title: 'checkout',
  root: { component: 'stepper', props },
});

describe('Stepper step links', () => {
  it('renders an anchor for a step with href, plain text otherwise', () => {
    const html = renderToStaticMarkup(
      React.createElement(Stepper, {
        steps: [{ label: '장바구니', href: '/cart' }, '결제', '완료'],
        current: 1,
      } as never),
    );
    expect(html).toContain('<a ');
    expect(html).toContain('href="/cart"');
    expect(html).toContain('장바구니');
    expect(html).toContain('aria-current="step"');
    expect(html.match(/<a /g)).toHaveLength(1);
  });

  it('_blank step merges noopener noreferrer', () => {
    const html = renderToStaticMarkup(
      React.createElement(Stepper, {
        steps: [{ label: '약관', href: 'https://example.com/terms', target: '_blank', rel: 'nofollow' }, '완료'],
        current: 1,
      } as never),
    );
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="nofollow noopener noreferrer"');
  });

  it('disabled step drops href and leaves the tab order', () => {
    const html = renderToStaticMarkup(
      React.createElement(Stepper, {
        steps: [{ label: '장바구니', href: '/cart', disabled: true }, '결제'],
        current: 1,
      } as never),
    );
    expect(html).not.toContain('href="/cart"');
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain('tabindex="-1"');
  });

  it('keeps plain rendering unchanged for string steps', () => {
    const html = renderToStaticMarkup(
      React.createElement(Stepper, { steps: ['장바구니', '결제'], current: 0 }),
    );
    expect(html).not.toContain('<a ');
    expect(html).toContain('장바구니');
  });

  it('plan items carry step hrefs through validation and React codegen', () => {
    const props = { items: 'cart:장바구니:/cart, pay:결제:/pay, done:완료', current: 1 };
    const { plan: validated, report } = validateCompositionRequest(plan(props), manifest);
    expect(report.errors).toEqual([]);
    const code = planToReactCode(validated!, manifest);
    expect(code).toContain("href: \"/cart\"");
    expect(code).toContain('장바구니');
  });

  it('plan HTML codegen emits anchors for linked steps only', () => {
    const { plan: validated, report } = validateCompositionRequest(
      plan({ items: 'cart:장바구니:/cart, disabled:pay:결제:/pay, done:완료', current: 2 }),
      manifest,
    );
    expect(report.errors).toEqual([]);
    const html = planToHtmlCode(validated!, manifest);
    expect(html).toContain('<a class="atom-stepper-link" href="/cart">');
    expect(html).toContain('<span class="atom-stepper-label">장바구니</span>');
    expect(html).not.toContain('href="/pay"');
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain('완료');
  });

  it('plan validation rejects current beyond the items step count', () => {
    const { report } = validateCompositionRequest(
      plan({ items: 'cart:장바구니:/cart, pay:결제', current: 3 }),
      manifest,
    );
    expect(report.errors.length).toBeGreaterThan(0);
  });
});
