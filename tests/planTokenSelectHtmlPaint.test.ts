import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToVueCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;
const formsCss = fs.readFileSync(
  path.join(__dirname, '..', 'css', 'base', 'forms.css'),
  'utf-8',
);

function codeOf(props: Record<string, unknown>) {
  const { plan, report } = validateCompositionRequest(
    { root: { component: 'token-select', props } },
    manifest,
  );
  expect(report.ok, JSON.stringify(report.errors)).toBe(true);
  return { html: planToHtmlCode(plan!, manifest), vue: planToVueCode(plan!, manifest) };
}

// React TokenSelect paints its trigger button with size utilities
// (h-7/8/10 + text/padding, default md) and the shipped variant/type
// rules key off .atom-token-select-trigger.atom-token-select--<value>.
// The HTML/Vue emitter put a dead atom-token-select--<size> class on a
// native input (no shipped rule) and never the trigger class, so an
// explicit size was ignored and variant/type paint never matched.
describe('plan HTML/Vue token-select carries trigger paint and size', () => {
  it('size utilities mirror React, default md, no dead size class', () => {
    const plain = codeOf({ label: '토큰', options: 'a,b' });
    for (const code of [plain.html, plain.vue]) {
      expect(code).toContain('atom-u-h-8 atom-u-text-xs atom-u-px-2-5 atom-u-py-1-5');
      expect(code).not.toContain('atom-token-select--md');
    }
    const sm = codeOf({ label: '토큰', size: 'sm', options: 'a,b' });
    expect(sm.html).toContain('atom-u-h-7 atom-u-text-xs atom-u-px-2 atom-u-py-1');
    expect(sm.html).not.toContain('atom-token-select--sm');
    const lg = codeOf({ label: '토큰', size: 'lg', options: 'a,b' });
    expect(lg.html).toContain('atom-u-h-10 atom-u-text-sm atom-u-px-3 atom-u-py-2');
    expect(lg.html).not.toContain('atom-token-select--lg');
  });

  it('trigger class lets variant/type compound rules match', () => {
    const primary = codeOf({ label: '토큰', variant: 'primary', options: 'a,b' });
    for (const code of [primary.html, primary.vue]) {
      expect(code).toContain('atom-input atom-token-select-trigger');
      expect(code).toContain('atom-token-select--primary');
    }
    const filled = codeOf({ label: '토큰', type: 'filled', options: 'a,b' });
    expect(filled.html).toContain('atom-input atom-token-select-trigger');
    expect(filled.html).toContain('atom-token-select--filled');
  });

  it('shipped CSS lets the size height win over the input min-height', () => {
    expect(formsCss).toContain('.atom-input.atom-token-select-trigger');
    const rule = formsCss.match(/\.atom-input\.atom-token-select-trigger\s*\{([^}]*)\}/);
    expect(rule?.[1]).toContain('min-height: 0');
    expect(rule?.[1]).toContain('box-sizing: border-box');
  });
});
