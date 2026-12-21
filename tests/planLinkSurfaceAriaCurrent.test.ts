import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode, planToVueCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (link-surface aria-current): Button link CTAs got
// aria-current last cycle, but the other href surfaces — Badge (topic
// chip for the current filter), Card (current-page nav card), Avatar
// (own profile link) — were still rejected by plan validation, and
// React Avatar dropped the prop entirely (DataAttrs has no aria-current).
const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

const CASES = [
  { component: 'badge', props: { children: '디자인', href: '/topics/design' } },
  { component: 'card', props: { children: '홈', href: '/' } },
  { component: 'avatar', props: { fallback: '수', href: '/me', 'aria-label': '내 프로필' } },
];

describe('plan link-surface aria-current', () => {
  it('validates and every codegen keeps it', () => {
    for (const { component, props } of CASES) {
      const { plan, report } = validateCompositionRequest(
        { root: { component, props: { ...props, 'aria-current': 'page' } } },
        manifest,
      );
      expect(report.ok, `${component}: ${JSON.stringify(report.errors)}`).toBe(true);
      expect(planToReactCode(plan!, manifest), component).toContain('aria-current="page"');
      expect(planToHtmlCode(plan!, manifest), component).toContain('aria-current="page"');
      expect(planToVueCode(plan!, manifest), component).toContain('aria-current="page"');
    }
  });

  it('React Avatar forwards aria-current to the anchor', () => {
    const src = fs.readFileSync(
      path.join(__dirname, '..', 'components', 'ui', 'Avatar.tsx'),
      'utf-8',
    );
    expect(src).toContain("'aria-current'");
  });

  it('rejects mistyped values', () => {
    for (const { component, props } of CASES) {
      const bad = validateCompositionRequest(
        { root: { component, props: { ...props, 'aria-current': 'banana' } } },
        manifest,
      );
      expect(bad.report.ok, component).toBe(false);
    }
  });
});
