import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Core-flow gap (prototype assembly): a link card (card + href renders an
// <a>) could contain a button or form control and still pass validation.
// The generated screen is <a><button></a> — invalid HTML where clicking
// "장바구니 담기" navigates to the detail page instead of acting, and
// assistive tech announces one tangled link. Interactive descendants of a
// link surface must be rejected; plain content stays fine.
const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

const validate = (root: unknown) => validateCompositionRequest({ root }, manifest);
const linkCard = (children: unknown[], props: Record<string, unknown> = {}) => ({
  component: 'card',
  props: { href: '/products/1', 'aria-label': '상품 상세', ...props },
  children,
});

describe('plan validation rejects interactive content inside a link card', () => {
  it('a button inside a link card fails', () => {
    const { plan, report } = validate(linkCard([
      { component: 'text', props: { children: '상품명' } },
      { component: 'button', props: { children: '장바구니 담기' } },
    ]));
    expect(plan).toBeNull();
    expect(report.errors.some((e) => e.code === 'nested-interactive')).toBe(true);
  });

  it('a form control nested deeper inside a link card fails', () => {
    const { report } = validate(linkCard([
      {
        component: 'stack',
        children: [{ component: 'input', props: { label: '수량', name: 'qty' } }],
      },
    ]));
    expect(report.ok).toBe(false);
    expect(report.errors.some((e) => e.code === 'nested-interactive')).toBe(true);
  });

  it('a nested link surface inside a link card fails', () => {
    for (const child of [
      { component: 'badge', props: { children: '태그', href: '/tags/1' } },
      { component: 'card', props: { href: '/products/2', children: '다른 상품' } },
      { component: 'breadcrumb', props: { items: '홈:/, 상품:/products' } },
    ]) {
      const { report } = validate(linkCard([child]));
      expect(report.ok, JSON.stringify(child)).toBe(false);
      expect(report.errors.some((e) => e.code === 'nested-interactive')).toBe(true);
    }
  });

  it('plain content inside a link card passes', () => {
    const { report } = validate(linkCard([
      { component: 'text', props: { children: '상품명' } },
      { component: 'badge', props: { children: '신상' } },
      { component: 'breadcrumb', props: { items: '홈, 상품' } },
    ]));
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
  });

  it('a button inside a card without href passes', () => {
    const { report } = validate({
      component: 'card',
      children: [{ component: 'button', props: { children: '장바구니 담기' } }],
    });
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
  });

  it('a button inside a disabled link card passes (href is dropped)', () => {
    const { report } = validate(linkCard(
      [{ component: 'button', props: { children: '입고 알림' } }],
      { disabled: true },
    ));
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
  });
});
