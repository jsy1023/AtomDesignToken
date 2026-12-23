import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';
import { fixCompositionPlan } from '../lib/services/planFix';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import type { AtomManifest } from '../lib/services/atomManifest';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8')) as AtomManifest;

describe('plan layout token keys', () => {
  it('rejects layout *Token keys codegen cannot emit instead of dropping them', () => {
    for (const key of ['marginToken', 'widthToken', 'gapsToken']) {
      const { plan, report } = validateCompositionRequest(
        { component: 'card', layout: { [key]: '--atom-space-4' }, text: '본문' }, manifest);
      expect(report.ok, key).toBe(false);
      expect(plan, key).toBeNull();
      expect(report.errors).toContainEqual(expect.objectContaining({
        path: `root.layout.${key}`, code: 'unknown-layout-key',
      }));
    }
  });

  it('still accepts the four supported layout token keys and emits them', () => {
    const { plan, report } = validateCompositionRequest(
      {
        component: 'card',
        layout: {
          gapToken: '--atom-space-4',
          paddingToken: '--atom-space-4',
          backgroundToken: '--atom-color-primary-subtle',
          radiusToken: '--atom-radius-lg',
        },
        text: '본문',
      }, manifest);
    expect(report.ok).toBe(true);
    const react = planToReactCode(plan!, manifest);
    expect(react).toContain('var(--atom-space-4)');
    expect(react).toContain('var(--atom-color-primary-subtle)');
    const html = planToHtmlCode(plan!, manifest);
    expect(html).toContain('border-radius: var(--atom-radius-lg)');
  });

  it('plan --fix removes unsupported layout token keys and reports it', () => {
    const fixed = fixCompositionPlan(
      { component: 'card', layout: { marginToken: '--atom-space-4', gapToken: '--atom-space-3' }, text: '본문' },
      manifest);
    expect(fixed.ok).toBe(true);
    expect(fixed.fixes.map((f) => f.path)).toContain('root.layout.marginToken');
    expect(JSON.stringify(fixed.fixed)).not.toContain('marginToken');
    expect(JSON.stringify(fixed.fixed)).toContain('gapToken');
  });

  it('plan --fix does not rename an unsupported bare layout key into a token key', () => {
    const fixed = fixCompositionPlan(
      { component: 'card', layout: { margin: '--atom-space-4' }, text: '본문' }, manifest);
    expect(JSON.stringify(fixed.fixed)).not.toContain('marginToken');
  });

  it('rejects layout tokens whose value type cannot fill the slot', () => {
    // A color token in gapToken validates today, then every consumer
    // silently drops it: browsers discard `gap: var(--atom-color-*)`,
    // Figma bindLayoutToken swallows the bind error, and
    // backgroundPaints returns [] for a non-COLOR variable. The plan
    // reports success while the spacing/background never appears.
    const mismatches: Array<[string, string]> = [
      ['gapToken', '--atom-color-primary'],
      ['paddingToken', '--atom-palette-blue-600'],
      ['backgroundToken', '--atom-space-4'],
      ['radiusToken', '--atom-color-primary'],
      ['gapToken', '--atom-shadow-md'],
      ['backgroundToken', '--atom-duration-fast'],
    ];
    for (const [key, ref] of mismatches) {
      const { plan, report } = validateCompositionRequest(
        { component: 'card', layout: { [key]: ref }, text: '본문' }, manifest);
      expect(report.ok, `${key}=${ref}`).toBe(false);
      expect(plan, `${key}=${ref}`).toBeNull();
      expect(report.errors, `${key}=${ref}`).toContainEqual(expect.objectContaining({
        path: `root.layout.${key}`, code: 'layout-token-type-mismatch',
      }));
    }
  });

  it('still accepts role-correct and custom-named layout tokens', () => {
    const { report } = validateCompositionRequest(
      {
        component: 'card',
        layout: {
          gapToken: '--atom-layout-gap',
          paddingToken: '--atom-space-4',
          backgroundToken: '--atom-bg-surface',
          radiusToken: '--atom-radius-lg',
        },
        text: '본문',
      }, manifest);
    expect(report.ok).toBe(true);
  });
});
