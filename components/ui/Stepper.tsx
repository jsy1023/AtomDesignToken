import React from 'react';
import { atomLabels, type AtomLocale } from './labels';
import { pickDataAttrs, type DataAttrs } from './dataAttrs';
import { safeLinkRel } from './linkAttrs';

export interface StepperStep {
  label: string;
  /** Link target for this step. Done steps are navigation back to earlier
      pages in a checkout flow; without an anchor they cannot
      middle-click, copy a link, or be crawled. */
  href?: string;
  target?: React.AnchorHTMLAttributes<HTMLAnchorElement>['target'];
  rel?: string;
  /** A disabled step keeps its place but drops the href and leaves the
      tab order (anchors have no disabled attribute). */
  disabled?: boolean;
}

export interface StepperProps extends DataAttrs {
  steps: (string | StepperStep)[];
  /** 0-based index of the current step. `steps.length` means every step is done. */
  current: number;
  /** Accessible name for the step list. Defaults to the locale label. */
  'aria-label'?: string;
  /** @deprecated Use 'aria-label' (the spelling every other component and plan codegen use). */
  ariaLabel?: string;
  /** Internal strings language. Default 'ko'. */
  locale?: AtomLocale;
  className?: string;
}

export const Stepper = React.forwardRef<HTMLOListElement, StepperProps>(function Stepper({ steps, current, 'aria-label': ariaLabelProp, ariaLabel: ariaLabelAlias, 'aria-labelledby': ariaLabelledBy, locale, className = '', ...rest }, ref) {
  const labels = atomLabels(locale);
  if (steps.length === 0) return null;
  const active = Math.min(Math.max(current, 0), steps.length);
  return (
    <ol ref={ref} className={`atom-stepper ${className}`} aria-label={ariaLabelledBy ? undefined : (ariaLabelProp ?? ariaLabelAlias ?? labels.stepper)} aria-labelledby={ariaLabelledBy} {...pickDataAttrs(rest)}>
      {steps.map((step, i) => {
        const { label, href, target, rel, disabled } = typeof step === 'string' ? { label: step } as StepperStep : step;
        const state = i < active ? 'done' : i === active ? 'current' : 'upcoming';
        const inner = (
          <>
            <span className="atom-stepper-dot" aria-hidden="true">{state === 'done' ? '✓' : i + 1}</span>
            <span className="atom-stepper-label">{label}</span>
            <span className="atom-sr-only">
              {state === 'done' ? labels.stepDone : state === 'current' ? labels.stepCurrent : labels.stepUpcoming}
            </span>
          </>
        );
        return (
          <li
            key={`${i}-${label}`}
            className={`atom-stepper-step ${state === 'done' ? 'atom-stepper-done' : state === 'current' ? 'atom-stepper-current' : ''}`}
            aria-current={state === 'current' ? 'step' : undefined}
          >
            {href && !disabled ? (
              <a className="atom-stepper-link" href={href} target={target} rel={safeLinkRel(target, rel)}>{inner}{target === '_blank' && <span className="atom-sr-only"> {labels.opensInNewTab}</span>}</a>
            ) : href ? (
              <span className="atom-stepper-link" aria-disabled="true" tabIndex={-1}>{inner}</span>
            ) : inner}
          </li>
        );
      })}
    </ol>
  );
});
Stepper.displayName = 'Stepper';
