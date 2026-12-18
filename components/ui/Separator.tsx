import React from 'react';
import { pickDataAttrs, type DataAttrs } from './dataAttrs';

export interface SeparatorProps extends DataAttrs {
  orientation?: 'horizontal' | 'vertical';
  label?: string;
  className?: string;
}

export const Separator = React.forwardRef<HTMLDivElement, SeparatorProps>(function Separator({
  orientation = 'horizontal',
  label,
  className = '',
  ...rest
}, ref) {
  if (label && orientation === 'horizontal') {
    return (
      <div ref={ref} className={`atom-separator-with-label ${className}`} {...pickDataAttrs(rest)}>
        <span>{label}</span>
      </div>
    );
  }

  return (
    <div
      ref={ref}
      role="separator"
      {...pickDataAttrs(rest)}
      aria-orientation={orientation}
      className={`atom-separator atom-separator-${orientation} ${className}`}
    />
  );
});
Separator.displayName = 'Separator';
