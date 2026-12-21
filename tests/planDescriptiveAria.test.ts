import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (plan descriptive aria): React components accept the
// full descriptive aria set through DataAttrs (aria-hidden for a
// decorative Skeleton/Avatar, aria-details/errormessage references,
// aria-live/atomic/relevant for status roots, roledescription,
// keyshortcuts), but the plan common props registered only
// aria-describedby/labelledby — a plan setting any of the rest was
// rejected as an unknown prop, so a generated screen could not hide a
// decorative skeleton from assistive tech or tune a live region.
const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

const PROPS = {
  'aria-hidden': true,
  'aria-details': 'details-1',
  'aria-errormessage': 'error-1',
  'aria-live': 'polite',
  'aria-atomic': true,
  'aria-relevant': 'additions text',
  'aria-roledescription': 'carousel',
  'aria-keyshortcuts': 'Alt+K',
};

describe('plan descriptive aria props', () => {
  it('validates and both codegens keep every descriptive aria prop', () => {
    const { plan, report } = validateCompositionRequest(
      { root: { component: 'skeleton', props: PROPS } },
      manifest,
    );
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    const react = planToReactCode(plan!, manifest);
    const html = planToHtmlCode(plan!, manifest);
    for (const key of Object.keys(PROPS)) {
      expect(react, key).toContain(key);
      expect(html.match(new RegExp(`${key}=`, 'g')), key).toHaveLength(1);
    }
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('aria-live="polite"');
  });

  it('rejects wrong-typed descriptive aria values', () => {
    for (const props of [
      { 'aria-hidden': 'yes' },
      { 'aria-atomic': 'true' },
      { 'aria-live': 'loud' },
      { 'aria-relevant': 'everything' },
      { 'aria-details': 42 },
      { 'aria-keyshortcuts': '' },
    ]) {
      const bad = validateCompositionRequest(
        { root: { component: 'skeleton', props } },
        manifest,
      );
      expect(bad.report.ok, JSON.stringify(props)).toBe(false);
    }
  });

  it('alert live prop and aria-live do not duplicate in HTML', () => {
    const { plan, report } = validateCompositionRequest(
      { root: { component: 'alert', props: { title: '주의', live: 'assertive', 'aria-live': 'polite' } } },
      manifest,
    );
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    const html = planToHtmlCode(plan!, manifest);
    expect(html.match(/aria-live=/g)).toHaveLength(1);
    expect(html).toContain('aria-live="polite"');
  });
});
