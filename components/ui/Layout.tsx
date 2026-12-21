import React, { ElementType } from 'react';

export interface LayoutProps extends React.HTMLAttributes<HTMLDivElement> {
  as?: ElementType;
  /** Registered variant (manifest): dense/spacious set shell density. Omit for the default shell. */
  variant?: 'balanced' | 'dense' | 'spacious';
  /** Registered type (manifest): stack direction, 3-column grid, or
   * app shell (header/content/footer rows). Omit for the plain shell. */
  componentType?: 'stack-vertical' | 'stack-horizontal' | 'grid-3col' | 'app-shell';
  children?: React.ReactNode;
}

export interface LayoutHeaderProps extends React.HTMLAttributes<HTMLElement> {
  sticky?: boolean;
}

export interface LayoutSidebarProps extends React.HTMLAttributes<HTMLElement> {
  width?: 'sm' | 'md' | 'lg';
}

export interface LayoutContentProps extends React.HTMLAttributes<HTMLElement> {}

export interface LayoutFooterProps extends React.HTMLAttributes<HTMLElement> {}

export interface StackProps extends React.HTMLAttributes<HTMLDivElement> {
  direction?: 'vertical' | 'horizontal';
  gap?: '1' | '2' | '3' | '4' | '6' | '8' | '12';
  align?: 'start' | 'center' | 'end' | 'stretch';
  justify?: 'start' | 'center' | 'end' | 'between' | 'around';
  wrap?: boolean;
}

export interface GridProps extends React.HTMLAttributes<HTMLDivElement> {
  cols?: 1 | 2 | 3 | 4 | 6 | 12;
  gap?: '1' | '2' | '3' | '4' | '6' | '8' | '12';
}

export interface SectionProps extends React.HTMLAttributes<HTMLElement> {
  spacing?: 'sm' | 'md' | 'lg' | 'none';
  /** Accessible name turning the band into a named region landmark. */
  'aria-label'?: string;
  /** Homepage band surface: semantic background token, no raw color. */
  surface?: 'primary' | 'secondary' | 'subtle' | 'inverse';
  /** Top/bottom semantic border separating adjacent bands. */
  bordered?: boolean;
}

export interface SplitProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Asymmetric two-column ratio on md+; stacks to one column on mobile. */
  ratio?: '50-50' | '40-60' | '60-40' | '45-55';
  gap?: '1' | '2' | '3' | '4' | '6' | '8' | '12';
  align?: 'start' | 'center' | 'end' | 'stretch';
}

const SIDEBAR_WIDTH_MAP = {
  sm: 'atom-layout-sidebar-sm',
  md: 'atom-layout-sidebar-md',
  lg: 'atom-layout-sidebar-lg',
};

const STACK_GAP_MAP: Record<string, string> = {
  '1': 'atom-gap-1',
  '2': 'atom-gap-2',
  '3': 'atom-gap-3',
  '4': 'atom-gap-4',
  '6': 'atom-gap-6',
  '8': 'atom-gap-8',
  '12': 'atom-gap-12',
};

const STACK_ALIGN_MAP = {
  start: 'atom-align-start',
  center: 'atom-align-center',
  end: 'atom-align-end',
  stretch: 'atom-align-stretch',
};

const STACK_JUSTIFY_MAP = {
  start: 'atom-justify-start',
  center: 'atom-justify-center',
  end: 'atom-justify-end',
  between: 'atom-justify-between',
  around: 'atom-justify-around',
};

const GRID_COLS_MAP = {
  1: 'atom-grid-cols-1',
  2: 'atom-grid-cols-2',
  3: 'atom-grid-cols-3',
  4: 'atom-grid-cols-4',
  6: 'atom-grid-cols-6',
  12: 'atom-grid-cols-12',
};

const SECTION_SPACING_MAP = {
  none: '',
  sm: 'atom-section-sm',
  md: 'atom-section-md',
  lg: 'atom-section-lg',
};

const LayoutHeader = React.forwardRef<HTMLElement, LayoutHeaderProps>(({ sticky = true, className = '', children, ...props }, ref) => (
  <header
    ref={ref}
    className={`${
      sticky ? 'atom-layout-header-sticky' : ''
    } atom-layout-header ${className}`.trim()}
    {...props}
  >
    {children}
  </header>
));

const LayoutSidebar = React.forwardRef<HTMLElement, LayoutSidebarProps>(({ width = 'md', className = '', children, ...props }, ref) => (
  <aside
    ref={ref}
    className={`atom-layout-sidebar ${SIDEBAR_WIDTH_MAP[width]} ${className}`.trim()}
    {...props}
  >
    {children}
  </aside>
));

const LayoutContent = React.forwardRef<HTMLElement, LayoutContentProps>(({ className = '', children, ...props }, ref) => (
  <main ref={ref} className={`atom-layout-content ${className}`.trim()} {...props}>
    {children}
  </main>
));

const LayoutFooter = React.forwardRef<HTMLElement, LayoutFooterProps>(({ className = '', children, ...props }, ref) => (
  <footer
    ref={ref}
    className={`atom-layout-footer ${className}`.trim()}
    {...props}
  >
    {children}
  </footer>
));

export const Stack = React.forwardRef<HTMLDivElement, StackProps>(({
  direction = 'vertical',
  gap = '4',
  align = 'stretch',
  justify = 'start',
  wrap = false,
  className = '',
  children,
  ...props
}, ref) => {
  const dirClass = direction === 'horizontal' ? 'atom-stack atom-stack-horizontal' : 'atom-stack atom-stack-vertical';
  const gapClass = STACK_GAP_MAP[gap] || STACK_GAP_MAP['4'];
  const alignClass = STACK_ALIGN_MAP[align] || '';
  const justifyClass = STACK_JUSTIFY_MAP[justify] || '';
  const wrapClass = wrap ? 'atom-stack-wrap' : 'atom-stack-nowrap';

  return (
    <div
      ref={ref}
      className={`${dirClass} ${gapClass} ${alignClass} ${justifyClass} ${wrapClass} ${className}`.trim()}
      {...props}
    >
      {children}
    </div>
  );
});

export const Grid = React.forwardRef<HTMLDivElement, GridProps>(({
  cols = 3,
  gap = '4',
  className = '',
  children,
  ...props
}, ref) => {
  const colsClass = GRID_COLS_MAP[cols] || GRID_COLS_MAP[3];
  const gapClass = STACK_GAP_MAP[gap] || STACK_GAP_MAP['4'];
  return (
    <div ref={ref} className={`atom-grid ${colsClass} ${gapClass} ${className}`.trim()} {...props}>
      {children}
    </div>
  );
});

export const Section = React.forwardRef<HTMLElement, SectionProps>(({
  spacing = 'md',
  surface,
  bordered = false,
  className = '',
  children,
  ...props
}, ref) => {
  const spacingClass = SECTION_SPACING_MAP[spacing];
  const surfaceClass = surface ? `atom-section-surface-${surface}` : '';
  const borderedClass = bordered ? 'atom-section-bordered' : '';
  return (
    <section ref={ref} className={`atom-section ${spacingClass} ${surfaceClass} ${borderedClass} ${className}`.trim()} {...props}>
      {children}
    </section>
  );
});

export const Split = React.forwardRef<HTMLDivElement, SplitProps>(({
  ratio = '50-50',
  gap = '6',
  align = 'center',
  className = '',
  children,
  ...props
}, ref) => {
  const gapClass = STACK_GAP_MAP[gap] || STACK_GAP_MAP['6'];
  const alignClass = STACK_ALIGN_MAP[align] || '';
  return (
    <div ref={ref} className={`atom-split atom-split-${ratio} ${gapClass} ${alignClass} ${className}`.trim()} {...props}>
      {children}
    </div>
  );
});

const LayoutRoot = React.forwardRef<HTMLElement, LayoutProps>(
  ({ as: Component = 'div', variant, componentType, className = '', children, ...props }, ref) => (
    <Component ref={ref} data-type={componentType} className={`atom-layout${variant ? ` atom-layout--${variant}` : ''}${componentType ? ` atom-layout--${componentType}` : ''} ${className}`.trim()} {...props}>
      {children}
    </Component>
  ),
);
LayoutRoot.displayName = 'Layout';
LayoutHeader.displayName = 'LayoutHeader';
LayoutSidebar.displayName = 'LayoutSidebar';
LayoutContent.displayName = 'LayoutContent';
LayoutFooter.displayName = 'LayoutFooter';
Stack.displayName = 'Stack';
Grid.displayName = 'Grid';
Section.displayName = 'Section';
Split.displayName = 'Split';

export const Layout = Object.assign(LayoutRoot, {
  Header: LayoutHeader,
  Sidebar: LayoutSidebar,
  Content: LayoutContent,
  Footer: LayoutFooter,
  Stack,
  Grid,
  Section,
  Split,
});
