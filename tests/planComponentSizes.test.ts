import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (plan size vocabulary): plan validation used one global
// size list (xs..xl) for every component, while the real prop surfaces
// differ. Container size="2xl"/"full", Modal size="2xl" and Offcanvas
// size="full" — all real values — were rejected as unknown, while
// Button size="xl", Avatar size="xs" and Card size="md" (no size prop at
// all) passed validation and were then silently dropped by codegen, so
// the generated screen differed from the validated plan.
const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

const validate = (component: string, props: Record<string, unknown>) =>
  validateCompositionRequest({ root: { component, props } }, manifest);

describe('plan component size vocabulary', () => {
  it('accepts the wide sizes Container, Modal and Offcanvas really take', () => {
    for (const [component, size, tag] of [
      ['container', '2xl', 'Container'],
      ['container', 'full', 'Container'],
      ['modal', '2xl', 'Modal'],
      ['offcanvas', 'full', 'Offcanvas'],
    ] as const) {
      const result = validate(component, { size, children: '내용' });
      expect(result.report.ok, `${component} ${size}: ${JSON.stringify(result.report.errors)}`).toBe(true);
      expect(planToReactCode(result.plan!, manifest)).toContain(`<${tag} size="${size}"`);
    }
  });

  it('rejects sizes the component does not take instead of dropping them', () => {
    // Button/Avatar top out at lg; xs exists on no component; Card has
    // no size prop at all. All of these used to validate, then vanish.
    expect(validate('button', { size: 'xl', children: '확인' }).report.ok).toBe(false);
    expect(validate('avatar', { size: 'xs' }).report.ok).toBe(false);
    expect(validate('toggle-group', { size: 'lg', options: 'a:A, b:B' }).report.ok).toBe(false);
    expect(validate('card', { size: 'md', children: '내용' }).report.ok).toBe(false);
  });

  it('still accepts each component\'s ordinary sizes', () => {
    expect(validate('button', { size: 'lg', children: '확인' }).report.ok).toBe(true);
    expect(validate('toggle-group', { size: 'sm', options: 'a:A, b:B' }).report.ok).toBe(true);
    expect(validate('container', { size: 'xl', children: '내용' }).report.ok).toBe(true);
  });
});
