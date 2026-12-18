import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Calendar } from '../components/ui/Calendar';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

// Pattern audit (Calendar date range): DatePicker takes min/max, but the
// Calendar grid had no way to block past days, cap booking windows, or mark
// holidays unavailable — every day stayed clickable and plans could not
// express a range at all, so generated booking screens accepted any date.
describe('Calendar min/max/disabledDates', () => {
  it('disables days outside min/max and listed disabledDates', () => {
    const html = renderToStaticMarkup(
      React.createElement(Calendar, {
        defaultSelected: new Date(2026, 11, 15),
        min: new Date(2026, 11, 10),
        max: new Date(2026, 11, 20),
        disabledDates: [new Date(2026, 11, 15), new Date('not-a-date')],
      } as never),
    );
    const day = (label: string) =>
      html.match(new RegExp(`<button[^>]*aria-label="${label}"[^>]*>`))?.[0] ?? '';
    expect(day('2026년 12월 9일')).toContain('disabled');
    expect(day('2026년 12월 10일')).not.toContain('disabled');
    expect(day('2026년 12월 15일')).toContain('disabled');
    expect(day('2026년 12월 20일')).not.toContain('disabled');
    expect(day('2026년 12월 21일')).toContain('disabled');
    // The one tab stop must land on an enabled day, not a disabled one.
    expect(html).toMatch(/tabindex="0"[^>]*aria-label="2026년 12월 16일"|aria-label="2026년 12월 16일"[^>]*tabindex="0"/);
  });

  it('disables month navigation that would leave the range entirely', () => {
    const html = renderToStaticMarkup(
      React.createElement(Calendar, {
        defaultSelected: new Date(2026, 11, 15),
        min: new Date(2026, 11, 1),
        max: new Date(2026, 11, 31),
      } as never),
    );
    expect(html).toMatch(/<button[^>]*disabled[^>]*aria-label="이전 달"|<button[^>]*aria-label="이전 달"[^>]*disabled/);
    expect(html).toMatch(/<button[^>]*disabled[^>]*aria-label="다음 달"|<button[^>]*aria-label="다음 달"[^>]*disabled/);
  });

  it('plan min/max/disabledDates validate and reach React and HTML code', () => {
    const node = {
      component: 'calendar',
      props: {
        selected: '2026-12-15',
        min: '2026-12-10',
        max: '2026-12-20',
        disabledDates: '2026-12-13, 2026-12-14',
      },
    };
    const { plan, report } = validateCompositionRequest(
      { id: 'range', root: { component: 'container', children: [node] } },
      manifest,
    );
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    const code = planToReactCode(plan!, manifest);
    expect(code).toContain('min={new Date("2026-12-10T00:00:00")}');
    expect(code).toContain('max={new Date("2026-12-20T00:00:00")}');
    expect(code).toContain(
      'disabledDates={[new Date("2026-12-13T00:00:00"), new Date("2026-12-14T00:00:00")]}',
    );
    const html = planToHtmlCode(plan!, manifest);
    expect(html).toContain('data-min="2026-12-10"');
    expect(html).toContain('data-max="2026-12-20"');
    expect(html).toContain('data-disabled-dates="2026-12-13,2026-12-14"');
  });

  it('rejects impossible dates, inverted ranges and out-of-range selection', () => {
    const bad = (props: Record<string, string>) =>
      validateCompositionRequest(
        {
          id: 'bad',
          root: { component: 'container', children: [{ component: 'calendar', props }] },
        },
        manifest,
      ).report;
    expect(bad({ min: '2026-02-30' }).ok).toBe(false);
    expect(bad({ disabledDates: '2026-12-13, 휴일' }).ok).toBe(false);
    expect(bad({ min: '2026-12-20', max: '2026-12-10' }).ok).toBe(false);
    expect(bad({ selected: '2026-12-09', min: '2026-12-10' }).ok).toBe(false);
    expect(bad({ selected: '2026-12-13', disabledDates: '2026-12-13' }).ok).toBe(false);
  });
});
