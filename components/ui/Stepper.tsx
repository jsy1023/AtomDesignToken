import React from 'react';

export interface StepperProps {
  steps: string[];
  /** 0-based index of the current step. `steps.length` means every step is done. */
  current: number;
  ariaLabel?: string;
  className?: string;
}

export const Stepper: React.FC<StepperProps> = ({ steps, current, ariaLabel = '진행 단계', className = '' }) => {
  if (steps.length === 0) return null;
  const active = Math.min(Math.max(current, 0), steps.length);
  return (
    <ol className={`atom-stepper ${className}`} aria-label={ariaLabel}>
      {steps.map((label, i) => {
        const state = i < active ? 'done' : i === active ? 'current' : 'upcoming';
        return (
          <li
            key={`${i}-${label}`}
            className={`atom-stepper-step ${state === 'done' ? 'atom-stepper-done' : state === 'current' ? 'atom-stepper-current' : ''}`}
            aria-current={state === 'current' ? 'step' : undefined}
          >
            <span className="atom-stepper-dot" aria-hidden="true">{state === 'done' ? '✓' : i + 1}</span>
            <span className="atom-stepper-label">{label}</span>
            <span className="atom-sr-only">
              {state === 'done' ? '(완료)' : state === 'current' ? '(현재 단계)' : '(예정)'}
            </span>
          </li>
        );
      })}
    </ol>
  );
};
