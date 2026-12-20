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

function htmlOf(component: string, props: Record<string, unknown>): string {
  const { plan, report } = validateCompositionRequest(
    { id: 'nav-html', root: { component: 'container', children: [{ component, props }] } },
    manifest,
  );
  expect(report.ok, JSON.stringify(report.errors)).toBe(true);
  return planToHtmlCode(plan!, manifest);
}

// React Tabs/Breadcrumb/Stepper/BottomNav style their inner elements
// (atom-tabs-list/-trigger, atom-breadcrumb-list/-item/-separator,
// atom-stepper-step/-dot/-label, atom-bottom-nav-item/-label). The HTML
// codegen emitted bare <div role="tablist">/<li>/<a> with no inner
// classes, so generated HTML nav surfaces rendered unstyled: no tab
// pill, no breadcrumb separator/current weight, no stepper dot/state,
// no bottom-nav item layout or label ellipsis.
describe('plan HTML nav surfaces carry their inner atom classes', () => {
  it('tabs list and triggers (active/inactive, link and button)', () => {
    const html = htmlOf('tabs', { children: '프로필[/settings/profile] / 보안 / disabled:결제' });
    expect(html).toContain('class="atom-tabs-list" role="tablist"');
    expect(html).toContain('class="atom-tabs-trigger atom-tabs-trigger-active" role="tab" aria-selected="true" href="/settings/profile"');
    expect(html).toContain('class="atom-tabs-trigger atom-tabs-trigger-inactive" type="button" role="tab" aria-selected="false"');
    expect(html).toMatch(/atom-tabs-trigger atom-tabs-trigger-inactive[^>]*disabled/);
  });

  it('breadcrumb list, items, separator and current page', () => {
    const html = htmlOf('breadcrumb', { items: '홈:/, 설정:/settings, 프로필', separator: '›' });
    expect(html).toContain('<ol class="atom-breadcrumb-list">');
    expect(html).toContain('<li class="atom-breadcrumb-item"><a href="/">홈</a></li>');
    expect(html).toContain('<span class="atom-breadcrumb-separator" aria-hidden="true">›</span>');
    expect(html).toContain('<li class="atom-breadcrumb-item atom-breadcrumb-current" aria-current="page">');
    expect(html).toContain('프로필');
  });

  it('stepper steps with dot, label and done/current state', () => {
    const html = htmlOf('stepper', { children: '장바구니 / 결제 / 완료', current: 1 });
    expect(html).toContain('<li class="atom-stepper-step atom-stepper-done">');
    expect(html).toContain('<span class="atom-stepper-dot" aria-hidden="true">✓</span>');
    expect(html).toContain('<li class="atom-stepper-step atom-stepper-current" aria-current="step">');
    expect(html).toContain('<span class="atom-stepper-dot" aria-hidden="true">2</span>');
    expect(html).toContain('<span class="atom-stepper-label">결제</span>');
    expect(html).toContain('<li class="atom-stepper-step">');
  });

  it('bottom-nav items and labels (active, disabled, badge row)', () => {
    const html = htmlOf('bottom-nav', {
      items: 'home:홈, alerts:알림[3]:/alerts, disabled:search:검색',
      active: 'home',
    });
    expect(html).toMatch(/<a class="atom-bottom-nav-item"[^>]*aria-current="page"[^>]*><span class="atom-bottom-nav-label">홈<\/span><\/a>/);
    expect(html).toContain('<span class="atom-bottom-nav-label-row"><span class="atom-bottom-nav-label">알림</span>');
    expect(html).toMatch(/<span class="atom-bottom-nav-item"[^>]*aria-disabled="true"[^>]*><span class="atom-bottom-nav-label">검색<\/span><\/span>/);
  });
});
