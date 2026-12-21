import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToVueCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

function codeOf(component: string, props: Record<string, unknown>) {
  const { plan, report } = validateCompositionRequest(
    { root: { component, props } },
    manifest,
  );
  expect(report.ok, JSON.stringify(report.errors)).toBe(true);
  return { html: planToHtmlCode(plan!, manifest), vue: planToVueCode(plan!, manifest) };
}

// Nav/ThemeSwitcher size is a valid plan prop (COMPONENT_SIZES) and React
// codegen emits size="lg", where NavLink/trigger metrics follow it. The
// HTML/Vue emitter wrote the generic atom-nav--<size> /
// atom-theme-switcher--<size> suffix, which matches no shipped CSS rule,
// so an explicit size was silently ignored in static markup.
describe('plan HTML/Vue nav and theme-switcher size metrics', () => {
  it('nav size becomes the React link text scale on the container', () => {
    const lg = codeOf('nav', { variant: 'pills', size: 'lg', children: '전체' });
    for (const code of [lg.html, lg.vue]) {
      expect(code).toContain('atom-u-text-base');
      expect(code).not.toContain('atom-nav--lg');
    }
    const sm = codeOf('nav', { size: 'sm', children: '전체' });
    expect(sm.html).toContain('atom-u-text-xs');
    expect(sm.html).not.toContain('atom-nav--sm');
    // React Nav defaults size to md (text-sm links).
    const plain = codeOf('nav', { children: '전체' });
    expect(plain.html).toContain('atom-u-text-sm');
    expect(plain.html).not.toContain('atom-nav--md');
  });

  it('theme-switcher size becomes the React trigger height/text scale', () => {
    const lg = codeOf('theme-switcher', { size: 'lg' });
    for (const code of [lg.html, lg.vue]) {
      expect(code).toContain('atom-u-h-11 atom-u-text-sm');
      expect(code).not.toContain('atom-theme-switcher--lg');
    }
    const sm = codeOf('theme-switcher', { size: 'sm', variant: 'pills' });
    expect(sm.html).toContain('atom-u-h-8 atom-u-text-xs');
    expect(sm.html).not.toContain('atom-theme-switcher--sm');
    // React ThemeSwitcher defaults size to md.
    const plain = codeOf('theme-switcher', {});
    expect(plain.html).toContain('atom-u-h-9 atom-u-text-xs atom-u-sm-text-sm');
    expect(plain.html).not.toContain('atom-theme-switcher--md');
  });
});
