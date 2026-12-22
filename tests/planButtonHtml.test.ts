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

// React Button (components/ui/Button.tsx) styles itself with
// atom-btn-<variant> (default primary), atom-btn-danger for the
// destructive/danger variable, atom-btn--type-<componentType>,
// atom-btn-size-sm/lg and atom-btn-icon. The HTML/Vue emitter only
// wrote the generic atom-button--<value> suffixes, which match no
// shipped CSS rule, so a primary CTA rendered as a bare .atom-btn in
// static markup.
function buttonPlan(props: Record<string, unknown>) {
  const { plan, report } = validateCompositionRequest(
    { id: 'home', root: { component: 'button', props: { children: '시작하기', ...props } } },
    manifest,
  );
  expect(report.ok, JSON.stringify(report.errors)).toBe(true);
  return plan!;
}

describe('plan button HTML/Vue classes', () => {
  it('defaults to the primary variant class like React', () => {
    const html = planToHtmlCode(buttonPlan({}), manifest);
    expect(html).toContain('atom-btn-primary');
    expect(planToVueCode(buttonPlan({}), manifest)).toContain('atom-btn-primary');
  });

  it('maps variant, type, size and icon-only to shipped classes', () => {
    const html = planToHtmlCode(
      buttonPlan({ variant: 'secondary', type: 'outline', size: 'lg', isIconOnly: true }),
      manifest,
    );
    expect(html).toContain('atom-btn-secondary');
    expect(html).toContain('atom-btn--type-outline');
    expect(html).toContain('atom-btn-size-lg');
    expect(html).toContain('atom-btn-icon');
    expect(html).not.toContain('atom-button--outline');
    expect(html).not.toContain('atom-button--lg');
  });

  it('destructive variant carries the danger class like React', () => {
    const html = planToHtmlCode(buttonPlan({ variant: 'destructive', size: 'sm' }), manifest);
    expect(html).toContain('atom-btn-destructive');
    expect(html).toContain('atom-btn-danger');
    expect(html).toContain('atom-btn-size-sm');
  });

  it('every emitted button class exists in the shipped CSS', () => {
    const css = fs.readFileSync(path.join(REPO, 'css/atom-ui.css'), 'utf-8');
    const html = planToHtmlCode(
      buttonPlan({ variant: 'success', type: 'soft', size: 'sm' }),
      manifest,
    );
    const classAttr = html.match(/<button class="([^"]+)"/)?.[1] ?? '';
    for (const cls of classAttr.split(' ')) {
      if (cls === 'atom-button') continue; // data hook, React keeps atom-button--<variable>
      expect(css, cls).toContain(`.${cls}`);
    }
  });
});
