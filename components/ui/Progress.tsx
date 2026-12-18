import React from 'react';
import { pickDataAttrs, type DataAttrs } from './dataAttrs';

export interface ProgressProps extends DataAttrs {
  /** Current progress. Clamped into 0..max; omit for indeterminate. */
  value?: number;
  max?: number;
  variant?: 'primary' | 'success' | 'warning';
  /** Unknown duration: animated bar, no aria-valuenow (per ARIA). */
  indeterminate?: boolean;
  /** Show the percent as text beside the bar (and as aria-valuetext);
      a fill width alone is not a readable number. Hidden while
      indeterminate, where the percent is unknown. */
  showValue?: boolean;
  className?: string;
  /** Accessible name for the progressbar (e.g. what is progressing). */
  'aria-label'?: string;
  'aria-labelledby'?: string;
}

export const Progress = React.forwardRef<HTMLDivElement, ProgressProps>(function Progress({
  value = 0,
  max = 100,
  variant = 'primary',
  indeterminate = false,
  showValue = false,
  className = '',
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  ...rest
}, ref) {
  // Keep the bar and the ARIA value in agreement: both derive from the
  // same clamped number, and a non-positive/NaN max falls back to 100
  // instead of producing aria-valuemax="0" or width:NaN%.
  const safeMax = Number.isFinite(max) && max > 0 ? max : 100;
  const safeValue = Number.isFinite(value)
    ? Math.min(safeMax, Math.max(0, value))
    : 0;
  const percent = (safeValue / safeMax) * 100;

  const percentText = `${Math.round(percent)}%`;
  const bar = (
    <div
      className={`atom-progress-bar atom-progress-${variant}${indeterminate ? ' atom-progress-indeterminate' : ''}`}
      style={indeterminate ? undefined : { width: `${percent}%` }}
    />
  );
  const trackProps = {
    role: 'progressbar' as const,
    'aria-valuenow': indeterminate ? undefined : safeValue,
    'aria-valuemin': 0,
    'aria-valuemax': safeMax,
    'aria-valuetext': showValue && !indeterminate ? percentText : undefined,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
  };

  if (!showValue || indeterminate) {
    return (
      <div ref={ref} className={`atom-progress ${className}`} {...pickDataAttrs(rest)} {...trackProps}>
        {bar}
      </div>
    );
  }
  return (
    <div ref={ref} className={`atom-progress-with-value ${className}`} {...pickDataAttrs(rest)}>
      <div className="atom-progress" {...trackProps}>
        {bar}
      </div>
      <span className="atom-progress-value" aria-hidden="true">{percentText}</span>
    </div>
  );
});
Progress.displayName = 'Progress';
