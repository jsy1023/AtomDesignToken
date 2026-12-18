import React from 'react';

export interface TableProps extends React.TableHTMLAttributes<HTMLTableElement> {
  /** Shade odd body rows. Documented in the gallery props spec. */
  striped?: boolean;
  /** Highlight the row under the pointer. Defaults to true, as documented. */
  hoverable?: boolean;
  /**
   * Accessible name for the scrollable wrapper. The wrapper scrolls
   * horizontally on narrow screens, so it is keyboard-focusable; give it
   * a label (e.g. the table's subject) so it is announced as a region.
   */
  regionLabel?: string;
}

export const Table = React.forwardRef<HTMLTableElement, TableProps>(
  ({ className = '', children, striped = false, hoverable = true, regionLabel, ...props }, ref) => (
    <div
      className="atom-table-wrap"
      tabIndex={0}
      role={regionLabel ? 'region' : undefined}
      aria-label={regionLabel}
    >
      <table
        ref={ref}
        className={`atom-table${striped ? ' atom-table-striped' : ''}${hoverable ? ' atom-table-hoverable' : ''} ${className}`}
        {...props}
      >
        {children}
      </table>
    </div>
  )
);
Table.displayName = 'Table';

export const TableCaption = React.forwardRef<
  HTMLTableCaptionElement,
  React.HTMLAttributes<HTMLTableCaptionElement>
>(({ className = '', children, ...props }, ref) => (
  <caption ref={ref} className={`atom-table-caption ${className}`} {...props}>
    {children}
  </caption>
));
TableCaption.displayName = 'TableCaption';

export const TableHeader = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className = '', children, ...props }, ref) => (
  <thead
    ref={ref}
    className={`atom-table-head ${className}`}
    {...props}
  >
    {children}
  </thead>
));
TableHeader.displayName = 'TableHeader';

export const TableBody = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className = '', children, ...props }, ref) => (
  <tbody
    ref={ref}
    className={`atom-table-body ${className}`}
    {...props}
  >
    {children}
  </tbody>
));
TableBody.displayName = 'TableBody';

export const TableRow = React.forwardRef<
  HTMLTableRowElement,
  React.HTMLAttributes<HTMLTableRowElement>
>(({ className = '', children, ...props }, ref) => (
  <tr
    ref={ref}
    className={`atom-table-row ${className}`}
    {...props}
  >
    {children}
  </tr>
));
TableRow.displayName = 'TableRow';

export const TableHead = React.forwardRef<
  HTMLTableCellElement,
  React.ThHTMLAttributes<HTMLTableCellElement>
>(({ className = '', children, scope = 'col', ...props }, ref) => (
  <th
    ref={ref}
    scope={scope}
    className={`atom-table-header-cell ${className}`}
    {...props}
  >
    {children}
  </th>
));
TableHead.displayName = 'TableHead';

export const TableCell = React.forwardRef<
  HTMLTableCellElement,
  React.TdHTMLAttributes<HTMLTableCellElement>
>(({ className = '', children, ...props }, ref) => (
  <td
    ref={ref}
    className={`atom-table-cell ${className}`}
    {...props}
  >
    {children}
  </td>
));
TableCell.displayName = 'TableCell';
