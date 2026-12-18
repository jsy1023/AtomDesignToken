'use client';
import React, { useEffect, useId, useRef, useState } from 'react';
import { useFormReset } from './formReset';
import { calendarNavDate } from './keyboardNav';
import { atomLabels, type AtomLocale } from './labels';
import { pickDataAttrs, type DataAttrs } from './dataAttrs';

export interface CalendarProps extends DataAttrs {
  /** Controlled selection. Omit for uncontrolled use (see defaultSelected). */
  selected?: Date;
  /** Initial selection when uncontrolled: picking a day highlights it
      itself, so generated screens without a parent state still work. */
  defaultSelected?: Date;
  onSelect?: (date: Date) => void;
  /** Earliest selectable day (inclusive, by calendar day). Days before it
      are disabled and month navigation stops at its month. */
  min?: Date;
  /** Latest selectable day (inclusive, by calendar day). */
  max?: Date;
  /** Individual unavailable days (holidays, sold-out dates), by calendar
      day. Invalid entries are ignored. */
  disabledDates?: Date[];
  /** Group name override — name each calendar when a screen has two
      (depart/return) so a screen reader can tell them apart.
      Defaults to the locale calendar string. */
  'aria-label'?: string;
  /** Form field name: submits the picked day as a hidden ISO
      (yyyy-mm-dd) input, like DatePicker. */
  name?: string;
  /** Id of the form this control submits with from outside the <form>. */
  form?: string;
  /** Required day: group gets aria-required. */
  required?: boolean;
  /** Validation message under the grid; marks the group aria-invalid. */
  error?: string;
  /** Hint under the grid when there is no error. */
  helperText?: string;
  /** Show a clear (×) button while a day is picked (filter bars). */
  clearable?: boolean;
  /** Fires after clearing; a controlled parent clears `selected` here
      (onSelect keeps its Date signature, so clearing is not an onSelect). */
  onClear?: () => void;
  'aria-describedby'?: string;
  /** Internal strings language. Default 'ko'. */
  locale?: AtomLocale;
  className?: string;
}

const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

/** An invalid Date (e.g. from parsing bad input) counts as no selection. */
export function validCalendarDate(date?: Date): Date | undefined {
  return date && Number.isFinite(date.getTime()) ? date : undefined;
}

const dayStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/** Effective [min, max] day bounds; an inverted pair reads as the range
    between them rather than disabling every day (plan validation rejects
    inverted ranges outright). */
function calendarBounds(min?: Date, max?: Date): { lo?: Date; hi?: Date } {
  let lo = validCalendarDate(min) ? dayStart(min!) : undefined;
  let hi = validCalendarDate(max) ? dayStart(max!) : undefined;
  if (lo && hi && lo.getTime() > hi.getTime()) [lo, hi] = [hi, lo];
  return { lo, hi };
}

/**
 * Whether a day is unselectable under min/max/disabledDates, compared by
 * calendar day so a min of "Dec 10 15:00" still allows Dec 10.
 */
export function isCalendarDateDisabled(
  date: Date,
  min?: Date,
  max?: Date,
  disabledDates?: Date[],
): boolean {
  const day = dayStart(date).getTime();
  const { lo, hi } = calendarBounds(min, max);
  if (lo && day < lo.getTime()) return true;
  if (hi && day > hi.getTime()) return true;
  return (disabledDates ?? []).some((d) => {
    const valid = validCalendarDate(d);
    return !!valid && sameDay(valid, date);
  });
}

/** Clamp a date into the min/max range (by calendar day). */
export function clampCalendarDate(date: Date, min?: Date, max?: Date): Date {
  const { lo, hi } = calendarBounds(min, max);
  if (lo && dayStart(date).getTime() < lo.getTime()) return lo;
  if (hi && dayStart(date).getTime() > hi.getTime()) return hi;
  return date;
}

/**
 * Month to show when the controlled `selected` prop changes from outside
 * (a "today" button, a form reset, a date picked elsewhere). Returns null
 * when the selection did not actually change — including a fresh Date
 * object for the same moment — so month navigation the user did by hand
 * is never yanked back on re-render.
 */
export function calendarViewDateForSelectedChange(
  previousSelectedTime: number | undefined,
  selected?: Date,
): Date | null {
  const next = validCalendarDate(selected);
  if (!next || next.getTime() === previousSelectedTime) return null;
  return next;
}

export const Calendar = React.forwardRef<HTMLDivElement, CalendarProps>(function Calendar({ selected, defaultSelected, onSelect, min, max, disabledDates, name, form, required, error, helperText, clearable, onClear, 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledBy, 'aria-describedby': ariaDescribedBy, locale, className = '', ...rest }, ref) {
  const labels = atomLabels(locale);
  const [uncontrolledSelected, setUncontrolledSelected] = useState<Date | undefined>(
    () => validCalendarDate(defaultSelected),
  );
  const validSelected = validCalendarDate(selected === undefined ? uncontrolledSelected : selected);
  const isDisabled = (d: Date) => isCalendarDateDisabled(d, min, max, disabledDates);
  // Open inside the selectable range: a booking calendar whose min is next
  // month must not open on this month with every day disabled.
  const initialDate = clampCalendarDate(validSelected || new Date(), min, max);
  const [currentDate, setCurrentDate] = useState(initialDate);
  // Roving focus: one tab stop for the whole grid, arrows move within it.
  const [focusedDate, setFocusedDate] = useState(initialDate);
  const dayRefs = useRef(new Map<string, HTMLButtonElement>());
  const pendingFocus = useRef(false);
  const previousSelectedTime = useRef(validSelected?.getTime());
  const rootRef = useRef<HTMLDivElement | null>(null);
  useFormReset(rootRef, () => {
    if (selected === undefined) setUncontrolledSelected(validCalendarDate(defaultSelected));
  }, form);
  const uid = useId().replace(/:/g, '');
  const messageId = error || helperText ? `atom-calendar-${uid}-message` : undefined;
  const describedBy = [ariaDescribedBy, messageId].filter(Boolean).join(' ') || undefined;
  const isoDay = validSelected
    ? `${validSelected.getFullYear()}-${String(validSelected.getMonth() + 1).padStart(2, '0')}-${String(validSelected.getDate()).padStart(2, '0')}`
    : '';
  const clearSelection = () => {
    if (selected === undefined) setUncontrolledSelected(undefined);
    onClear?.();
  };

  // Follow external selection changes: without this the view stayed on the
  // mount month and the new selection was simply not on screen. Focus is
  // not moved — the change did not come from keyboard use here.
  useEffect(() => {
    const next = calendarViewDateForSelectedChange(previousSelectedTime.current, selected);
    previousSelectedTime.current = validCalendarDate(selected)?.getTime();
    if (!next) return;
    const clamped = clampCalendarDate(next, min, max);
    setCurrentDate(clamped);
    setFocusedDate(clamped);
  }, [selected]);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const today = new Date();

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  useEffect(() => {
    if (!pendingFocus.current) return;
    pendingFocus.current = false;
    dayRefs.current.get(focusedDate.toDateString())?.focus();
  }, [focusedDate]);

  const { lo, hi } = calendarBounds(min, max);
  const canPrevMonth = !lo || new Date(year, month, 0).getTime() >= lo.getTime();
  const canNextMonth = !hi || new Date(year, month + 1, 1).getTime() <= hi.getTime();

  const moveMonth = (delta: number) => {
    if (delta < 0 && !canPrevMonth) return;
    if (delta > 0 && !canNextMonth) return;
    const target = new Date(year, month + delta, 1);
    const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
    setCurrentDate(target);
    setFocusedDate(
      clampCalendarDate(
        new Date(target.getFullYear(), target.getMonth(), Math.min(focusedDate.getDate(), lastDay)),
        min,
        max,
      ),
    );
  };

  const handleDayKeyDown = (e: React.KeyboardEvent, d: Date) => {
    const navTarget = calendarNavDate(e.key, d, e.shiftKey);
    if (!navTarget) return;
    let next: Date = navTarget;
    e.preventDefault();
    // Skip disabled days in the direction of travel; stop at the range
    // edge instead of landing on a day that cannot be picked.
    const step = next.getTime() >= d.getTime() ? 1 : -1;
    for (let i = 0; i < 366 && isDisabled(next); i++) {
      const candidate = new Date(next.getFullYear(), next.getMonth(), next.getDate() + step);
      if ((lo && candidate.getTime() < lo.getTime()) || (hi && candidate.getTime() > hi.getTime())) {
        return;
      }
      next = candidate;
    }
    if (isDisabled(next)) return;
    pendingFocus.current = true;
    setFocusedDate(next);
    setCurrentDate(next);
  };

  const days: (Date | null)[] = [];
  for (let i = 0; i < firstDay; i++) {
    days.push(null);
  }
  for (let i = 1; i <= daysInMonth; i++) {
    days.push(new Date(year, month, i));
  }

  const isSelected = (d: Date) => !!validSelected && sameDay(d, validSelected);
  // Keep exactly one tab stop even if the roving date left the shown month,
  // and never on a disabled day (a disabled button cannot take focus, so
  // the whole grid would drop out of the tab order). Search forward from
  // the roving date, then backward, within the shown month.
  const tabbable = (() => {
    const start =
      focusedDate.getFullYear() === year && focusedDate.getMonth() === month
        ? focusedDate.getDate()
        : 1;
    for (let day = start; day <= daysInMonth; day++) {
      const d = new Date(year, month, day);
      if (!isDisabled(d)) return d;
    }
    for (let day = start - 1; day >= 1; day--) {
      const d = new Date(year, month, day);
      if (!isDisabled(d)) return d;
    }
    return null;
  })();

  return (
    <div ref={(el) => { rootRef.current = el; if (typeof ref === 'function') ref(el); else if (ref) (ref as React.MutableRefObject<HTMLDivElement | null>).current = el; }} className={`atom-calendar ${className}`} role="group" aria-label={ariaLabelledBy ? undefined : (ariaLabel ?? labels.calendar)} aria-labelledby={ariaLabelledBy} aria-required={required || undefined} aria-invalid={error ? true : undefined} aria-describedby={describedBy} {...pickDataAttrs(rest)}>
      {name && <input type="hidden" name={name} form={form} value={isoDay} />}
      <div className="atom-calendar-header">
        <button
          type="button"
          onClick={() => moveMonth(-1)}
          disabled={!canPrevMonth}
          className="atom-calendar-nav-btn"
          aria-label={labels.prevMonth}
        >
          &lt;
        </button>
        <span className="atom-calendar-title" aria-live="polite">
          {labels.monthTitle(year, month + 1)}
        </span>
        <button
          type="button"
          onClick={() => moveMonth(1)}
          disabled={!canNextMonth}
          className="atom-calendar-nav-btn"
          aria-label={labels.nextMonth}
        >
          &gt;
        </button>
        {clearable && validSelected && (
          <button type="button" className="atom-field-action" aria-label={labels.clearDate} onClick={clearSelection}>
            <span aria-hidden="true">×</span>
          </button>
        )}
      </div>
      <div className="atom-calendar-grid">
        {labels.weekdays.map((w) => (
          <div key={w} className="atom-calendar-weekday" aria-hidden="true">
            {w}
          </div>
        ))}
        {days.map((d, idx) =>
          d ? (
            <button
              key={idx}
              ref={(el) => {
                if (el) dayRefs.current.set(d.toDateString(), el);
                else dayRefs.current.delete(d.toDateString());
              }}
              type="button"
              tabIndex={tabbable && sameDay(d, tabbable) ? 0 : -1}
              disabled={isDisabled(d)}
              onClick={() => {
                setFocusedDate(d);
                if (selected === undefined) setUncontrolledSelected(d);
                onSelect?.(d);
              }}
              onKeyDown={(e) => handleDayKeyDown(e, d)}
              aria-label={labels.dayLabel(d.getFullYear(), d.getMonth() + 1, d.getDate())}
              aria-pressed={isSelected(d)}
              aria-current={sameDay(d, today) ? 'date' : undefined}
              className={`atom-calendar-day ${isSelected(d) ? 'atom-calendar-day-selected' : ''} ${sameDay(d, today) ? 'atom-calendar-day-today' : ''}`}
            >
              {d.getDate()}
            </button>
          ) : (
            <div key={idx} aria-hidden="true" />
          ),
        )}
      </div>
      {error ? <span id={messageId} className="atom-field-error">{error}</span> : helperText ? <span id={messageId} className="atom-field-help">{helperText}</span> : null}
    </div>
  );
});
Calendar.displayName = 'Calendar';
