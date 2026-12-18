import React from 'react';
import { atomLabels, type AtomLocale } from './labels';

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
  /** Rows are being fetched: wrapper is aria-busy and a status line
   * shows, so a fetch in flight is not read as an empty table.
   * Existing rows stay visible during a refresh. */
  loading?: boolean;
  /** Status line shown while loading. Defaults to the locale string. */
  loadingText?: string;
  /** Internal strings language. Default 'ko'. */
  locale?: AtomLocale;
}

export const Table = React.forwardRef<HTMLTableElement, TableProps>(
  ({ className = '', children, striped = false, hoverable = true, regionLabel, loading, loadingText, locale, ...props }, ref) => (
    <div
      className="atom-table-wrap"
      tabIndex={0}
      role={regionLabel ? 'region' : undefined}
      aria-label={regionLabel}
      aria-busy={loading || undefined}
    >
      {loading && (
        <p className="atom-table-loading" role="status">{loadingText ?? atomLabels(locale).optionsLoading}</p>
      )}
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

export type TableSortDirection = 'asc' | 'desc';

export interface TableHeadProps
  extends Omit<React.ThHTMLAttributes<HTMLTableCellElement>, 'onClick'> {
  /** Render the header as a sort button (aria-sort on the cell). */
  sortable?: boolean;
  /** Current direction when this column is the sorted one; null/omitted = unsorted. */
  sortDirection?: TableSortDirection | null;
  /**
   * Called with the next direction on activation: unsorted/desc -> asc,
   * asc -> desc. The parent owns the data order and feeds sortDirection back.
   */
  onSort?: (next: TableSortDirection) => void;
  onClick?: React.MouseEventHandler<HTMLTableCellElement>;
}

export const TableHead = React.forwardRef<HTMLTableCellElement, TableHeadProps>(
  ({ className = '', children, scope = 'col', sortable = false, sortDirection, onSort, ...props }, ref) => {
    if (!sortable) {
      return (
        <th ref={ref} scope={scope} className={`atom-table-header-cell ${className}`} {...props}>
          {children}
        </th>
      );
    }
    const ariaSort = sortDirection === 'asc' ? 'ascending' : sortDirection === 'desc' ? 'descending' : 'none';
    const glyph = sortDirection === 'asc' ? '▲' : sortDirection === 'desc' ? '▼' : '↕';
    return (
      <th
        ref={ref}
        scope={scope}
        aria-sort={ariaSort}
        className={`atom-table-header-cell atom-table-header-cell--sortable ${className}`}
        {...props}
      >
        <button
          type="button"
          className="atom-table-sort-btn"
          onClick={() => onSort?.(sortDirection === 'asc' ? 'desc' : 'asc')}
        >
          <span>{children}</span>
          <span aria-hidden="true" className="atom-table-sort-glyph">{glyph}</span>
        </button>
      </th>
    );
  }
);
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
