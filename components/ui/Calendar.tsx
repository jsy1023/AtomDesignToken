'use client';
import React, { useEffect, useRef, useState } from 'react';
import { calendarNavDate } from './keyboardNav';

export interface CalendarProps {
  /** Controlled selection. Omit for uncontrolled use (see defaultSelected). */
  selected?: Date;
  /** Initial selection when uncontrolled: picking a day highlights it
      itself, so generated screens without a parent state still work. */
  defaultSelected?: Date;
  onSelect?: (date: Date) => void;
  className?: string;
}

const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

/** An invalid Date (e.g. from parsing bad input) counts as no selection. */
export function validCalendarDate(date?: Date): Date | undefined {
  return date && Number.isFinite(date.getTime()) ? date : undefined;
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

export const Calendar: React.FC<CalendarProps> = ({ selected, defaultSelected, onSelect, className = '' }) => {
  const [uncontrolledSelected, setUncontrolledSelected] = useState<Date | undefined>(
    () => validCalendarDate(defaultSelected),
  );
  const validSelected = validCalendarDate(selected === undefined ? uncontrolledSelected : selected);
  const [currentDate, setCurrentDate] = useState(validSelected || new Date());
  // Roving focus: one tab stop for the whole grid, arrows move within it.
  const [focusedDate, setFocusedDate] = useState(validSelected || new Date());
  const dayRefs = useRef(new Map<string, HTMLButtonElement>());
  const pendingFocus = useRef(false);
  const previousSelectedTime = useRef(validSelected?.getTime());

  // Follow external selection changes: without this the view stayed on the
  // mount month and the new selection was simply not on screen. Focus is
  // not moved — the change did not come from keyboard use here.
  useEffect(() => {
    const next = calendarViewDateForSelectedChange(previousSelectedTime.current, selected);
    previousSelectedTime.current = validCalendarDate(selected)?.getTime();
    if (!next) return;
    setCurrentDate(next);
    setFocusedDate(next);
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

  const moveMonth = (delta: number) => {
    const target = new Date(year, month + delta, 1);
    const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
    setCurrentDate(target);
    setFocusedDate(
      new Date(target.getFullYear(), target.getMonth(), Math.min(focusedDate.getDate(), lastDay)),
    );
  };

  const handleDayKeyDown = (e: React.KeyboardEvent, d: Date) => {
    const next = calendarNavDate(e.key, d, e.shiftKey);
    if (!next) return;
    e.preventDefault();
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
  // Keep exactly one tab stop even if the roving date left the shown month.
  const tabbable =
    focusedDate.getFullYear() === year && focusedDate.getMonth() === month
      ? focusedDate
      : new Date(year, month, 1);

  return (
    <div className={`atom-calendar ${className}`} role="group" aria-label="달력">
      <div className="atom-calendar-header">
        <button
          type="button"
          onClick={() => moveMonth(-1)}
          className="atom-calendar-nav-btn"
          aria-label="이전 달"
        >
          &lt;
        </button>
        <span className="atom-calendar-title" aria-live="polite">
          {year}년 {month + 1}월
        </span>
        <button
          type="button"
          onClick={() => moveMonth(1)}
          className="atom-calendar-nav-btn"
          aria-label="다음 달"
        >
          &gt;
        </button>
      </div>
      <div className="atom-calendar-grid">
        {['일', '월', '화', '수', '목', '금', '토'].map((w) => (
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
              tabIndex={sameDay(d, tabbable) ? 0 : -1}
              onClick={() => {
                setFocusedDate(d);
                if (selected === undefined) setUncontrolledSelected(d);
                onSelect?.(d);
              }}
              onKeyDown={(e) => handleDayKeyDown(e, d)}
              aria-label={`${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`}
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
    </div>
  );
};
