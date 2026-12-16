import React from 'react';
export interface StepperProps { steps: string[]; current: number; className?: string; }
export const Stepper: React.FC<StepperProps> = ({ steps, current, className = '' }) => (
  <ol className={`atom-stepper ${className}`}>
    {steps.map((label, i) => (
      <li key={label} className={`atom-stepper-step ${i < current ? 'atom-stepper-done' : i === current ? 'atom-stepper-current' : ''}`} aria-current={i === current ? 'step' : undefined}>
        <span className="atom-stepper-dot">{i < current ? '✓' : i + 1}</span>
        <span className="atom-stepper-label">{label}</span>
      </li>
    ))}
  </ol>
);
