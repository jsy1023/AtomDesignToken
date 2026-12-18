import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { supportModuleImports } from '../lib/services/componentDeps';
import { calendarNavDate } from '../components/ui/keyboardNav';

const read = (f: string) => fs.readFileSync(path.join(process.cwd(), 'components/ui', f), 'utf-8');
const ymd = (d: Date | null) =>
  d && `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

describe('Calendar keyboard pattern', () => {
  it('arrows move by day/week across month boundaries', () => {
    const dec31 = new Date(2026, 11, 31); // Thursday
    expect(ymd(calendarNavDate('ArrowRight', dec31))).toBe('2027-1-1');
    expect(ymd(calendarNavDate('ArrowLeft', new Date(2027, 0, 1)))).toBe('2026-12-31');
    expect(ymd(calendarNavDate('ArrowDown', dec31))).toBe('2027-1-7');
    expect(ymd(calendarNavDate('ArrowUp', dec31))).toBe('2026-12-24');
    expect(calendarNavDate('Enter', dec31)).toBeNull();
  });

  it('Home/End land on the week edges, PageUp/PageDown move month/year clamped', () => {
    const wed = new Date(2026, 11, 16); // Wednesday
    expect(ymd(calendarNavDate('Home', wed))).toBe('2026-12-13');
    expect(ymd(calendarNavDate('End', wed))).toBe('2026-12-19');
    expect(ymd(calendarNavDate('PageDown', new Date(2027, 0, 31)))).toBe('2027-2-28');
    expect(ymd(calendarNavDate('PageUp', new Date(2027, 2, 31)))).toBe('2027-2-28');
    expect(ymd(calendarNavDate('PageDown', wed, true))).toBe('2027-12-16');
    expect(ymd(calendarNavDate('PageUp', wed, true))).toBe('2025-12-16');
  });

  it('grid has one tab stop, full-date labels, selected/today state', () => {
    const src = read('Calendar.tsx');
    expect(src).toContain('calendarNavDate');
    expect(src).toContain('onKeyDown');
    expect(src).toContain('tabIndex={tabbable && sameDay(d, tabbable) ? 0 : -1}');
    expect(src).toContain('aria-label={labels.dayLabel(d.getFullYear(), d.getMonth() + 1, d.getDate())}');
    expect(src).toContain('aria-pressed={isSelected(d)}');
    expect(src).toContain("aria-current={sameDay(d, today) ? 'date' : undefined}");
    expect(src).toContain('aria-live="polite"');
    // `atomsystem add calendar` must copy the keyboardNav support module along.
    expect(supportModuleImports(src)).toContain('keyboardNav.ts');
  });

  it('shipped CSS shows keyboard focus and today', () => {
    const css = fs.readFileSync(path.join(process.cwd(), 'css/base/surfaces.css'), 'utf-8');
    expect(css).toContain('.atom-calendar-day:focus-visible');
    expect(css).toContain('.atom-calendar-nav-btn:focus-visible');
    expect(css).toContain('.atom-calendar-day-today');
  });
});
