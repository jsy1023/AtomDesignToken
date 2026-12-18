import React, { ElementType } from 'react';

export interface ContainerProps extends React.HTMLAttributes<HTMLDivElement> {
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full';
  gutters?: boolean;
  center?: boolean;
  as?: ElementType;
  children?: React.ReactNode;
}

const SIZE_MAP: Record<NonNullable<ContainerProps['size']>, string> = {
  sm: 'atom-u-max-w-container-sm',
  md: 'atom-u-max-w-container-md',
  lg: 'atom-u-max-w-container-lg',
  xl: 'atom-u-max-w-container-xl',
  '2xl': 'atom-u-max-w-container-2xl',
  full: 'atom-u-max-w-full',
};

export const Container = React.forwardRef<HTMLElement, ContainerProps>(({
  size = 'xl',
  gutters = true,
  center = true,
  as: Component = 'div',
  className = '',
  children,
  ...props
}, ref) => {
  const sizeClass = SIZE_MAP[size] || SIZE_MAP.xl;
  const gutterClass = gutters
    ? 'atom-u-px-gutter atom-u-sm-px-gutter-lg'
    : '';
  const centerClass = center ? 'atom-u-mx-auto' : '';

  return (
    <Component
      ref={ref}
      className={`atom-u-w-full ${sizeClass} ${gutterClass} ${centerClass} ${className}`.trim()}
      {...props}
    >
      {children}
    </Component>
  );
});

Container.displayName = 'Container';
