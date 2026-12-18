import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

// Pattern audit (plan content props, round 3): Separator/Skeleton were
// the last display components with no content props in the manifest, and
// Input lacked the maxLength Textarea already had. A plan could not say
// "또는" between login options (label unregistered, children dropped by
// the component), could not ask for a vertical divider (only the
// horizontal variant is registered), could not size a loading skeleton
// or make it circular (variant "circle" is not a real Skeleton prop),
// and could not cap an input's length — each validated as a hollow
// default or was rejected as an unknown prop.
function planOf(root: Record<string, unknown>) {
  return validateCompositionRequest({ id: 'round3', root }, manifest);
}

describe('plan content props round 3 (separator/skeleton/input)', () => {
  it('separator label reaches React and HTML code', () => {
    const { plan, report } = planOf({ component: 'separator', props: { label: '또는' } });
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    expect(planToReactCode(plan!, manifest)).toContain('label="또는"');
    const html = planToHtmlCode(plan!, manifest);
    expect(html).toContain('atom-separator-with-label');
    expect(html).toContain('<span>또는</span>');
  });

  it('separator orientation vertical validates and renders; bad values rejected', () => {
    const { plan, report } = planOf({ component: 'separator', props: { orientation: 'vertical' } });
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    expect(planToReactCode(plan!, manifest)).toContain('orientation="vertical"');
    const html = planToHtmlCode(plan!, manifest);
    expect(html).toContain('atom-separator-vertical');
    expect(html).toContain('aria-orientation="vertical"');
    expect(planOf({ component: 'separator', props: { orientation: 'diagonal' } }).report.ok).toBe(false);
  });

  it('separator label with vertical orientation is rejected (component drops it)', () => {
    const bad = planOf({ component: 'separator', props: { label: '또는', orientation: 'vertical' } });
    expect(bad.report.ok).toBe(false);
    expect(JSON.stringify(bad.report.errors)).toContain('label');
  });

  it('skeleton circle and numeric size reach React and HTML code', () => {
    const { plan, report } = planOf({
      component: 'skeleton',
      props: { circle: true, width: 48, height: 48 },
    });
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    const react = planToReactCode(plan!, manifest);
    expect(react).toContain('circle={true}');
    expect(react).toContain('width={48}');
    expect(react).toContain('height={48}');
    const html = planToHtmlCode(plan!, manifest);
    expect(html).toContain('atom-skeleton-circle');
    expect(html).toContain('width: 48px');
    expect(html).toContain('height: 48px');
    expect(html).toContain('aria-hidden="true"');
  });

  it('skeleton circle/size values are type-checked', () => {
    expect(planOf({ component: 'skeleton', props: { circle: 'yes' } }).report.ok).toBe(false);
    expect(planOf({ component: 'skeleton', props: { width: '48px' } }).report.ok).toBe(false);
    expect(planOf({ component: 'skeleton', props: { height: 0 } }).report.ok).toBe(false);
    expect(planOf({ component: 'skeleton', props: { width: -10 } }).report.ok).toBe(false);
  });

  it('input maxLength validates, is type-checked, and reaches both codegens', () => {
    const { plan, report } = planOf({
      component: 'input',
      props: { label: '인증번호', inputType: 'text', maxLength: 6 },
    });
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    expect(planToReactCode(plan!, manifest)).toContain('maxLength={6}');
    expect(planToHtmlCode(plan!, manifest)).toContain('maxlength="6"');
    expect(planOf({ component: 'input', props: { label: '인증번호', maxLength: '여섯' } }).report.ok).toBe(false);
    expect(planOf({ component: 'input', props: { label: '인증번호', maxLength: 0 } }).report.ok).toBe(false);
  });
});
