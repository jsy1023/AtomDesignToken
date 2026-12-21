import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToVueCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (plan Sidebar HTML/Vue width defaults): React Sidebar
// defaults size to md (260px via .atom-sidebar--md) and collapsedWidth
// to 72px, and collapsed wins over width/size. The static emitter only
// spelled a width when width/collapsedWidth were explicit, and fell
// back to the other state's width, so a default sidebar shrank to its
// content, a collapsed-only sidebar stayed expanded, and an expanded
// sidebar with only collapsedWidth rendered at the collapsed width.
const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

const html = (props: Record<string, unknown>) => {
  const result = validateCompositionRequest(
    { root: { component: 'sidebar', props } },
    manifest,
  );
  expect(result.report.ok, JSON.stringify(result.report.errors)).toBe(true);
  return planToHtmlCode(result.plan!, manifest);
};

describe('plan sidebar HTML/Vue width defaults', () => {
  it('a default sidebar carries the md size class', () => {
    const code = html({});
    expect(code).toContain('atom-sidebar--md');
    expect(code).not.toContain('style="width:');
  });

  it('a collapsed sidebar without collapsedWidth uses the 72px default', () => {
    expect(html({ collapsed: true })).toContain('style="width:72px"');
  });

  it('collapsed wins over an explicit expanded width', () => {
    const code = html({ collapsed: true, width: '20rem' });
    expect(code).toContain('style="width:72px"');
    expect(code).toContain('data-width="20rem"');
  });

  it('collapsedWidth alone does not shrink an expanded sidebar', () => {
    const code = html({ collapsedWidth: '4.5rem' });
    expect(code).toContain('atom-sidebar--md');
    expect(code).not.toContain('style="width:4.5rem"');
    expect(code).toContain('data-collapsed-width="4.5rem"');
  });

  it('Vue output carries the same defaults', () => {
    const result = validateCompositionRequest(
      { root: { component: 'sidebar', props: { collapsed: true } } },
      manifest,
    );
    expect(result.report.ok, JSON.stringify(result.report.errors)).toBe(true);
    expect(planToVueCode(result.plan!, manifest)).toContain('width:72px');
  });
});
