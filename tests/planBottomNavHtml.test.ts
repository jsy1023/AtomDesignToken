import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToVueCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (plan BottomNav HTML/Vue variant paint): React
// BottomNav defaults variant to 'default' and paints the bar
// (surface, top border, safe-area padding, width cap) and each item
// (44px target, variant text/active colors, radius, padding, tabs
// underline) inline. The static emitter dropped the default variant
// class, and the shipped .atom-bottom-nav--<variant> rules only
// define scoped variables nothing consumes, so a static tab bar had
// no surface/padding and the active tab was indistinguishable.
const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;
const css = fs.readFileSync(
  path.join(__dirname, '..', 'css', 'base', 'surfaces.css'),
  'utf-8',
);

const plan = (props: Record<string, unknown>) => {
  const result = validateCompositionRequest(
    { root: { component: 'bottom-nav', props: { items: 'home:홈, search:검색', active: 'home', ...props } } },
    manifest,
  );
  expect(result.report.ok, JSON.stringify(result.report.errors)).toBe(true);
  return result.plan!;
};

describe('plan bottom-nav HTML/Vue variant paint', () => {
  it('a default bottom-nav carries the default variant class', () => {
    expect(planToHtmlCode(plan({}), manifest)).toContain('atom-bottom-nav--default');
  });

  it('an explicit variant is kept as-is', () => {
    const code = planToHtmlCode(plan({ variant: 'pills' }), manifest);
    expect(code).toContain('atom-bottom-nav--pills');
    expect(code).not.toContain('atom-bottom-nav--default');
  });

  it('Vue output carries the default variant class', () => {
    expect(planToVueCode(plan({}), manifest)).toContain('atom-bottom-nav--default');
  });

  it('shipped CSS paints the bar surface, safe-area padding and width cap', () => {
    const bar = css.match(/\.atom-bottom-nav \{[^}]*\}/)?.[0] ?? '';
    expect(bar).toContain('background: var(--atom-bg-primary)');
    expect(bar).toContain('border-top: 1px solid var(--atom-border-subtle)');
    expect(bar).toContain('env(safe-area-inset-bottom)');
    expect(bar).toContain('max-width: var(--atom-container-md, 430px)');
  });

  it('shipped CSS consumes every variant variable for items and the active tab', () => {
    for (const variant of ['default', 'pills', 'segmented', 'tabs']) {
      expect(css).toContain(`.atom-bottom-nav--${variant} { --atom-bottom-nav-textColor: var(--atom-bottom-nav-${variant}-textColor`);
      expect(css).toContain(`--atom-bottom-nav-activeBackground: var(--atom-bottom-nav-${variant}-activeBackground`);
      expect(css).toContain(`--atom-bottom-nav-activeText: var(--atom-bottom-nav-${variant}-activeText`);
    }
    expect(css).toContain('.atom-bottom-nav-item[aria-current="page"] {');
    expect(css).toContain('background: var(--atom-bottom-nav-activeBackground');
    expect(css).toContain('color: var(--atom-bottom-nav-activeText');
    const item = css.match(/\.atom-bottom-nav-item \{[^}]*\}/)?.[0] ?? '';
    expect(item).toContain('min-height: 44px');
    expect(item).toContain('text-decoration: none');
  });
});
