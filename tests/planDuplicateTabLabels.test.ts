import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';
import { parsePlanTabLabels } from '../packages/figma-plugin/src/planOptions';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

// A tab's label is its identity in the plan spelling: defaultValue names
// the tab to open by label, and the Figma selection variant is
// active=<label>. Two tabs sharing one label ("전체 / 진행 중 / 전체")
// validated clean, so defaultValue silently opened the first match and
// the generated screen showed two indistinguishable tabs — the same
// identity collision items/options/chart data already reject as repeats.
function planOf(children: string, defaultValue?: string) {
  return validateCompositionRequest(
    {
      id: 'dup-tabs',
      root: {
        component: 'tabs',
        props: { children, ...(defaultValue ? { defaultValue } : {}) },
      },
    },
    manifest,
  );
}

describe('duplicate tab labels in plans', () => {
  it('parser rejects a repeated label, naming it', () => {
    const parsed = parsePlanTabLabels('전체 / 진행 중 / 전체');
    expect(parsed.tabs).toBeNull();
    expect(parsed.error).toContain('repeats "전체"');
  });

  it('a disabled twin still collides with the enabled label', () => {
    expect(parsePlanTabLabels('disabled:전체 / 전체').error).toContain('repeats "전체"');
    expect(parsePlanTabLabels('프로필[/a] / 프로필[/b]').error).toContain('repeats "프로필"');
  });

  it('validation rejects the plan instead of opening the first match', () => {
    const { plan, report } = planOf('전체 / 진행 중 / 전체', '전체');
    expect(plan).toBeNull();
    expect(report.ok).toBe(false);
    expect(report.errors.some((e) => e.message.includes('repeats "전체"'))).toBe(true);
  });

  it('distinct labels still validate, including a disabled tab', () => {
    const { report } = planOf('전체 / 진행 중 / disabled:완료', '진행 중');
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
  });
});
