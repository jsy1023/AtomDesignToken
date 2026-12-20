import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { fixCompositionPlan } from '../lib/services/planFix';
import { planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

/**
 * Pattern audit (2026-12-19, residual of the status-manifest audit):
 * manifest props list variant/variable/componentType/type/size/status for
 * every component, but the real prop surfaces are narrower. Size already
 * rejects components without a size prop (unknown-size); the other axes
 * did not:
 * - status: components with no registered statuses have an empty enum, and
 *   resolveEnum passes any string unchecked for an empty list, so
 *   Card status="loading" (or even "bogus") validated, then React codegen
 *   silently dropped it while HTML emitted atom-status--loading.
 * - variable: only Alert/Badge/Button/Card/Input/Navbar/Sheet/Sidebar take
 *   a React `variable` prop, yet Tabs variable="pills" validated against
 *   the variant list, React codegen dropped it (default underlined tabs),
 *   and HTML emitted the pills class — the two codegens disagreed silently
 *   (criteria 1, 2, 3).
 * Validation now rejects both with a pointer to the axis that works, and
 * plan --fix safely renames variable -> variant where variant is absent.
 */
function planWith(component: string, props: Record<string, unknown>) {
  return validateCompositionRequest(
    { id: 'axis', root: { component: 'container', children: [{ component, props }] } },
    manifest,
  );
}

describe('plan axis support (status/variable)', () => {
  it('rejects status on components with no registered statuses', () => {
    for (const [component, props] of [
      ['card', { status: 'loading' }],
      ['card', { status: 'bogus' }],
      ['tabs', { status: 'hover', children: '전체 / 완료' }],
      ['accordion', { status: 'default', items: '제목:내용' }],
    ] as const) {
      const { report } = planWith(component, { ...props });
      expect(report.ok, `${component}: ${JSON.stringify(report.errors)}`).toBe(false);
      expect(report.errors.map((e) => e.code)).toContain('unknown-status');
    }
  });

  it('still accepts status where statuses are registered', () => {
    for (const [component, props] of [
      ['button', { status: 'loading', children: '저장' }],
      ['badge', { status: 'disabled', children: '새 글' }],
      ['theme-switcher', { status: 'hover' }],
    ] as const) {
      const { report } = planWith(component, { ...props });
      expect(report.ok, `${component}: ${JSON.stringify(report.errors)}`).toBe(true);
    }
  });

  it('rejects variable on components without a variable prop, pointing at variant', () => {
    const { report } = planWith('tabs', { variable: 'pills', children: '전체 / 완료' });
    expect(report.ok).toBe(false);
    const err = report.errors.find((e) => e.code === 'unknown-variable');
    expect(err?.message).toContain('variant');
  });

  it('still accepts variable where the prop exists and React codegen keeps it', () => {
    const { plan, report } = planWith('card', { variable: 'accent-brand', children: '본문' });
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    expect(planToReactCode(plan!, manifest)).toContain('variable="accent-brand"');
  });

  it('plan --fix renames variable to variant when variant is absent', () => {
    const result = fixCompositionPlan(
      {
        id: 'fix-axis',
        root: {
          component: 'container',
          children: [{ component: 'tabs', props: { variable: 'pills', children: '전체 / 완료' } }],
        },
      },
      manifest,
    );
    expect(result.ok, JSON.stringify(result.report.errors)).toBe(true);
    expect(result.fixes.map((f) => f.code)).toContain('prop-fixed');
    const fixed = result.fixed as { root: { children: { props: Record<string, string> }[] } };
    expect(fixed.root.children[0].props.variant).toBe('pills');
    expect(fixed.root.children[0].props.variable).toBeUndefined();
  });

  it('plan --fix does not guess when both variant and variable are set', () => {
    const result = fixCompositionPlan(
      {
        id: 'fix-axis-ambiguous',
        root: {
          component: 'container',
          children: [
            { component: 'tabs', props: { variant: 'underlined', variable: 'pills', children: '전체 / 완료' } },
          ],
        },
      },
      manifest,
    );
    expect(result.ok).toBe(false);
    expect(result.report.errors.map((e) => e.code)).toContain('unknown-variable');
  });

  it('rejects componentType/type on components without that prop and generic placeholders', () => {
    for (const [component, props] of [
      ['accordion', { componentType: 'outlined-type', items: '제목:내용' }],
      ['tabs', { type: 'default-type', children: '전체 / 완료' }],
      ['chart', { componentType: 'default-type', data: '월:10, 화:20' }],
      ['sidebar', { componentType: 'default-type', children: '메뉴' }],
    ] as const) {
      const { report } = planWith(component, { ...props });
      expect(report.ok, `${component}: ${JSON.stringify(report.errors)}`).toBe(false);
      expect(report.errors.map((e) => e.code)).toContain('unknown-type');
    }
  });

  it('still accepts a real componentType where the prop exists', () => {
    const { plan, report } = planWith('card', { componentType: 'outlined', children: '본문' });
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    expect(planToReactCode(plan!, manifest)).toContain('componentType="outlined"');
  });

  it('plan --fix safely removes an unsupported/generic componentType', () => {
    const result = fixCompositionPlan(
      {
        id: 'fix-type',
        root: {
          component: 'container',
          children: [{ component: 'tabs', props: { componentType: 'default-type', children: '전체 / 완료' } }],
        },
      },
      manifest,
    );
    expect(result.ok, JSON.stringify(result.report.errors)).toBe(true);
    const fixed = result.fixed as { root: { children: { props: Record<string, string> }[] } };
    expect(fixed.root.children[0].props.componentType).toBeUndefined();
  });

  it('rejects size on components without a size prop, accepts real sizes', () => {
    for (const [component, props] of [
      ['accordion', { size: 'md', items: '제목:내용' }],
      ['card', { size: 'lg', children: '본문' }],
      ['button', { size: 'xl', children: '저장' }],
    ] as const) {
      const { report } = planWith(component, { ...props });
      expect(report.ok, `${component}: ${JSON.stringify(report.errors)}`).toBe(false);
      expect(report.errors.map((e) => e.code)).toContain('unknown-size');
    }
    const { plan, report } = planWith('container', { size: '2xl', children: '본문' });
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    expect(planToReactCode(plan!, manifest)).toContain('size="2xl"');
  });

  it('plan --fix safely removes unsupported size/status instead of leaving them unfixable', () => {
    const result = fixCompositionPlan(
      {
        id: 'fix-size-status',
        root: {
          component: 'container',
          children: [
            { component: 'accordion', props: { size: 'md', status: 'loading', items: '제목:내용' } },
            { component: 'button', props: { size: 'md', status: 'loading', children: '저장' } },
          ],
        },
      },
      manifest,
    );
    expect(result.ok, JSON.stringify(result.report.errors)).toBe(true);
    const fixed = result.fixed as {
      root: { children: { props: Record<string, string> }[] };
    };
    expect(fixed.root.children[0].props.size).toBeUndefined();
    expect(fixed.root.children[0].props.status).toBeUndefined();
    // Supported axes on the sibling are untouched.
    expect(fixed.root.children[1].props.size).toBe('md');
    expect(fixed.root.children[1].props.status).toBe('loading');
  });

  it('shipped templates carry no generic componentType placeholders', () => {
    for (const file of fs.readdirSync(path.join(REPO, 'templates'))) {
      const text = fs.readFileSync(path.join(REPO, 'templates', file), 'utf-8');
      expect(text, file).not.toContain('"componentType":"default-type"');
      expect(text, file).not.toContain('"componentType":"outlined-type"');
    }
  });
});
