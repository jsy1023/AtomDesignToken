import React from 'react';
import { pickDataAttrs, type DataAttrs } from './dataAttrs';

export interface ProgressProps extends DataAttrs {
  /** Current progress. Clamped into 0..max; omit for indeterminate. */
  value?: number;
  max?: number;
  variant?: 'primary' | 'success' | 'warning';
  /** Unknown duration: animated bar, no aria-valuenow (per ARIA). */
  indeterminate?: boolean;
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

  return (
    <div
      ref={ref}
      className={`atom-progress ${className}`}
      {...pickDataAttrs(rest)}
      role="progressbar"
      aria-valuenow={indeterminate ? undefined : safeValue}
      aria-valuemin={0}
      aria-valuemax={safeMax}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
    >
      <div
        className={`atom-progress-bar atom-progress-${variant}${indeterminate ? ' atom-progress-indeterminate' : ''}`}
        style={indeterminate ? undefined : { width: `${percent}%` }}
      />
    </div>
  );
});
Progress.displayName = 'Progress';
