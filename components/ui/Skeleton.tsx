import React from 'react';
import { pickDataAttrs, type DataAttrs } from './dataAttrs';

export interface SkeletonProps extends DataAttrs {
  width?: string | number;
  height?: string | number;
  circle?: boolean;
  className?: string;
}

export const Skeleton = React.forwardRef<HTMLDivElement, SkeletonProps>(function Skeleton({
  width = '100%',
  height = '1rem',
  circle = false,
  className = '',
  ...rest
}, ref) {
  return (
    <div
      ref={ref}
      className={`atom-skeleton ${circle ? 'atom-skeleton-circle' : ''} ${className}`}
      aria-hidden="true"
      {...pickDataAttrs(rest)}
      style={{
        width: typeof width === 'number' ? `${width}px` : width,
        height: typeof height === 'number' ? `${height}px` : height,
      }}
    />
  );
});
Skeleton.displayName = 'Skeleton';
