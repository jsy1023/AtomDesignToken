import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToVueCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (plan Modal HTML/Vue size class): React Modal defaults
// size to md and styles the panel via the single-dash shipped classes
// .atom-modal-sm/md/lg/xl/2xl (max-width caps). The static emitter's
// generic suffix rule emitted atom-modal--<size>, which matches no
// shipped rule, and emitted nothing when size was unspecified, so a
// static modal had no width cap at any size.
const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

const html = (props: Record<string, unknown>) => {
  const result = validateCompositionRequest(
    { root: { component: 'modal', props: { title: '확인', ...props } } },
    manifest,
  );
  expect(result.report.ok, JSON.stringify(result.report.errors)).toBe(true);
  return planToHtmlCode(result.plan!, manifest);
};

describe('plan modal HTML/Vue size class', () => {
  it('a default modal carries the md width cap class', () => {
    const code = html({});
    expect(code).toContain('atom-modal-md');
    expect(code).not.toContain('atom-modal--md');
  });

  it('an explicit size maps to the shipped single-dash class', () => {
    const code = html({ size: 'lg' });
    expect(code).toContain('atom-modal-lg');
    expect(code).not.toContain('atom-modal--lg');
  });

  it('the 2xl size maps to the shipped class', () => {
    expect(html({ size: '2xl' })).toContain('atom-modal-2xl');
  });

  it('Vue output carries the same default', () => {
    const result = validateCompositionRequest(
      { root: { component: 'modal', props: { title: '확인' } } },
      manifest,
    );
    expect(result.report.ok, JSON.stringify(result.report.errors)).toBe(true);
    expect(planToVueCode(result.plan!, manifest)).toContain('atom-modal-md');
  });
});
