import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';
import { parsePlanTabLabels } from '../packages/figma-plugin/src/planOptions';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

// Slash-separated children (tabs/breadcrumb/stepper/bottom-nav) had no
// escape for a label that itself contains a slash: a reservation plan's
// "입실/퇴실" tab silently split into two tabs ("입실", "퇴실") while
// validation passed, and naming it in defaultValue was rejected. The
// comma spellings already escape as "\,"; slash labels escape as "\/".
function planOf(component: string, props: Record<string, unknown>) {
  return validateCompositionRequest(
    { id: 'slash-label', root: { component, props } },
    manifest,
  );
}

describe('escaped slash in slash-separated plan labels', () => {
  it('parser keeps an escaped slash inside one tab label', () => {
    expect(parsePlanTabLabels('입실\\/퇴실 / 예약 / disabled:취소\\/환불').tabs).toEqual([
      { label: '입실/퇴실' },
      { label: '예약' },
      { label: '취소/환불', disabled: true },
    ]);
    expect(parsePlanTabLabels('전체 / 진행 중').tabs).toEqual([
      { label: '전체' },
      { label: '진행 중' },
    ]);
  });

  it('tabs defaultValue can name the slashed label and codegen emits one tab', () => {
    const { plan, report } = planOf('tabs', {
      children: '예약 / 입실\\/퇴실 / 취소',
      defaultValue: '입실/퇴실',
    });
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    const code = planToReactCode(plan!, manifest);
    expect(code).toContain('defaultValue="tab-2"');
    expect(code).toContain('>입실/퇴실</TabsTrigger>');
    expect(code).not.toContain('>입실</TabsTrigger>');
    const html = planToHtmlCode(plan!, manifest);
    expect(html).toContain('>입실/퇴실</button>');
    expect(html).not.toContain('>퇴실</button>');
  });

  it('stepper, breadcrumb and bottom-nav slash children keep the label whole', () => {
    const stepper = planOf('stepper', { children: '장바구니 / 결제\\/확인 / 완료', current: 2 });
    expect(stepper.report.ok, JSON.stringify(stepper.report.errors)).toBe(true);
    expect(planToReactCode(stepper.plan!, manifest)).toContain('"결제/확인"');
    expect(planToHtmlCode(stepper.plan!, manifest)).toContain('결제/확인');

    const crumb = planOf('breadcrumb', { children: '홈 / 예약\\/취소' });
    expect(crumb.report.ok, JSON.stringify(crumb.report.errors)).toBe(true);
    expect(planToReactCode(crumb.plan!, manifest)).toContain('label: "예약/취소"');
    expect(planToHtmlCode(crumb.plan!, manifest)).toContain('예약/취소');

    const nav = planOf('bottom-nav', { children: '홈 / 입실\\/퇴실' });
    expect(nav.report.ok, JSON.stringify(nav.report.errors)).toBe(true);
    expect(planToReactCode(nav.plan!, manifest)).toContain('label: "입실/퇴실"');
    expect(planToHtmlCode(nav.plan!, manifest)).toContain('입실/퇴실');
  });

  it('stepper current counts escaped labels once, not per slash', () => {
    const over = planOf('stepper', { children: '결제\\/확인 / 완료', current: 3 });
    expect(over.report.ok).toBe(false);
    expect(JSON.stringify(over.report.errors)).toContain('beyond the 2 steps');
  });
});
