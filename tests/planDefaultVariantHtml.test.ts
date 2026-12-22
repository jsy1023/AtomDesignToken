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

// React defaults (components/ui/*.tsx) always carry a variant/variable
// class: Toast info, Badge neutral, Card elevated, Input standard,
// Navbar/Sidebar/Nav default, Avatar size md (single-dash
// atom-avatar-<size>). The HTML/Vue emitter only wrote the generic
// atom-<id>--<value> suffix when the plan spelled the prop out, so the
// same plan rendered with no tone/surface/border paint in static
// markup, and an explicit avatar size came out as atom-avatar--lg,
// which matches no shipped rule.
function planOf(component: string, props: Record<string, unknown>) {
  const { plan, report } = validateCompositionRequest(
    { id: 'home', root: { component, props } },
    manifest,
  );
  expect(report.ok, JSON.stringify(report.errors)).toBe(true);
  return plan!;
}

describe('plan default variant HTML/Vue classes', () => {
  it('fills React variant defaults when the plan omits them', () => {
    expect(planToHtmlCode(planOf('toast', { title: '저장됨' }), manifest))
      .toContain('atom-toast--info');
    expect(planToHtmlCode(planOf('badge', { children: '신규' }), manifest))
      .toContain('atom-badge--neutral');
    expect(planToHtmlCode(planOf('card', { children: '내용' }), manifest))
      .toContain('atom-card--elevated');
    expect(planToHtmlCode(planOf('input', { label: '이름' }), manifest))
      .toContain('atom-input--standard');
    expect(planToHtmlCode(planOf('navbar', {}), manifest))
      .toContain('atom-navbar--default');
    expect(planToHtmlCode(planOf('sidebar', {}), manifest))
      .toContain('atom-sidebar--default');
    expect(planToVueCode(planOf('nav', {}), manifest))
      .toContain('atom-nav--default');
  });

  it('explicit variants win over the defaults', () => {
    const toast = planToHtmlCode(planOf('toast', { title: '완료', variant: 'success' }), manifest);
    expect(toast).toContain('atom-toast--success');
    expect(toast).not.toContain('atom-toast--info');
    const card = planToHtmlCode(planOf('card', { children: '내용', variant: 'surface-muted' }), manifest);
    expect(card).toContain('atom-card--surface-muted');
    expect(card).not.toContain('atom-card--elevated');
  });

  it('avatar size uses the single-dash React class, defaulting to md', () => {
    expect(planToHtmlCode(planOf('avatar', { fallback: 'SY' }), manifest))
      .toContain('atom-avatar-md');
    const lg = planToHtmlCode(planOf('avatar', { fallback: 'SY', size: 'lg' }), manifest);
    expect(lg).toContain('atom-avatar-lg');
    expect(lg).not.toContain('atom-avatar--lg');
  });

  it('every default class is painted by the shipped CSS', () => {
    const css = fs.readFileSync(path.join(REPO, 'css/atom-ui.css'), 'utf-8');
    for (const cls of [
      'atom-toast--info', 'atom-badge--neutral', 'atom-card--elevated',
      'atom-input--standard', 'atom-navbar--default', 'atom-sidebar--default',
      'atom-nav--default', 'atom-avatar-md', 'atom-avatar-lg',
    ]) {
      expect(css, cls).toMatch(new RegExp(`\\.${cls}[ ,{:.]`));
    }
  });
});
