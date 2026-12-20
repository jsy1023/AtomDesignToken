import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

function progressHtml(props: Record<string, unknown>): string {
  const { plan, report } = validateCompositionRequest(
    {
      id: 'progress-fill',
      root: {
        component: 'container',
        children: [{ component: 'progress', props }],
      },
    },
    manifest,
  );
  expect(report.ok, JSON.stringify(report.errors)).toBe(true);
  return planToHtmlCode(plan!, manifest);
}

// React Progress renders the fill as
// `atom-progress-bar atom-progress-<variant>`, and the fill color lives on
// the atom-progress-primary/success/warning classes. The HTML codegen
// emitted only `atom-progress-bar`, so generated HTML bars were
// transparent; the bar is also a <span> while .atom-progress-bar had no
// display:block, so its width/height were ignored and the bar collapsed.
describe('plan HTML Progress bar carries its fill class and box', () => {
  it('defaults to the primary fill', () => {
    expect(progressHtml({ value: 40 })).toContain(
      'atom-progress-bar atom-progress-primary',
    );
  });

  it('maps the manifest default variant to the primary fill', () => {
    expect(progressHtml({ value: 40, variant: 'default' })).toContain(
      'atom-progress-bar atom-progress-primary',
    );
  });

  it('keeps the success fill', () => {
    expect(progressHtml({ value: 40, variant: 'success' })).toContain(
      'atom-progress-bar atom-progress-success',
    );
  });

  it('indeterminate bars still carry a fill class', () => {
    expect(progressHtml({ indeterminate: true })).toContain(
      'atom-progress-bar atom-progress-primary atom-progress-indeterminate',
    );
  });

  it('.atom-progress-bar is a block box so width/height apply', () => {
    const css = fs.readFileSync(
      path.join(REPO, 'css/base/surfaces.css'),
      'utf-8',
    );
    const rule = css.match(/\.atom-progress-bar\s*\{([^}]*)\}/)?.[1] ?? '';
    expect(rule).toContain('display: block');
  });
});
