import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToVueCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

// React Alert (components/ui/Alert.tsx) paints tone/type with inline
// styles and carries atom-alert--<tone> + atom-alert--type-<type> +
// atom-alert-layout. The HTML/Vue emitter wrote only the generic
// atom-alert--<value> suffixes (atom-alert--solid matches no shipped
// rule, the tone classes only define unused scoped vars), dropped the
// layout class, and omitted the React defaults (info/soft), so a static
// alert rendered as an unstyled, unpadded div.
function alertPlan(props: Record<string, unknown>) {
  const { plan, report } = validateCompositionRequest(
    { id: 'home', root: { component: 'alert', props: { title: '안내', ...props } } },
    manifest,
  );
  expect(report.ok, JSON.stringify(report.errors)).toBe(true);
  return plan!;
}

describe('plan alert HTML/Vue classes', () => {
  it('defaults to the info tone, soft type and layout class like React', () => {
    const html = planToHtmlCode(alertPlan({}), manifest);
    expect(html).toContain('atom-alert--info');
    expect(html).toContain('atom-alert--type-soft');
    expect(html).toContain('atom-alert-layout');
    expect(planToVueCode(alertPlan({}), manifest)).toContain('atom-alert--type-soft');
  });

  it('maps tone and type to the React class names', () => {
    const html = planToHtmlCode(
      alertPlan({ variant: 'success', type: 'solid' }),
      manifest,
    );
    expect(html).toContain('atom-alert--success');
    expect(html).toContain('atom-alert--type-solid');
    expect(html).not.toContain('atom-alert--solid"');
    expect(html).not.toContain('atom-alert--solid ');
  });

  it('accent-border and outlined types survive', () => {
    expect(planToHtmlCode(alertPlan({ variant: 'warning', type: 'accent-border' }), manifest))
      .toContain('atom-alert--type-accent-border');
    expect(planToHtmlCode(alertPlan({ variant: 'destructive', type: 'outlined' }), manifest))
      .toContain('atom-alert--type-outlined');
  });

  it('every emitted alert class is painted by the shipped CSS', () => {
    const css = fs.readFileSync(path.join(REPO, 'css/atom-ui.css'), 'utf-8');
    // Tone classes must set a tone var and type classes must paint with
    // it; a bare scoped-var definition leaves the alert unstyled.
    for (const tone of ['info', 'success', 'warning', 'destructive', 'neutral']) {
      expect(css, tone).toMatch(
        new RegExp(`\\.atom-alert--${tone}\\s*\\{[^}]*--atom-alert-tone:`),
      );
    }
    for (const type of ['soft', 'outlined', 'solid', 'accent-border']) {
      expect(css, type).toMatch(
        new RegExp(`\\.atom-alert--type-${type}\\s*\\{[^}]*(background|border)`),
      );
    }
    expect(css).toContain('.atom-alert-layout');
  });
});
