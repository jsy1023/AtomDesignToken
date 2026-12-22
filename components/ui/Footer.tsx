import React from 'react';
import { pickDataAttrs, type DataAttrs } from './dataAttrs';
import { atomLabels, type AtomLocale } from './labels';

/**
 * Homepage site footer. Brand block, link columns, and the legal line
 * in one semantic <footer>: one column on mobile, brand beside the
 * link columns from the md breakpoint — the responsive switch raw
 * raw grid utility markup could not express inside a
 * composition plan. Column titles are plain text, never headings, so
 * the footer adds nothing to the page heading outline. All styling is
 * atom-* classes over semantic tokens; no utility classes, no raw
 * values, no shadow/gradient.
 */

export interface FooterLink {
  label: string;
  href: string;
}

export interface FooterColumn {
  title: string;
  links: FooterLink[];
}

export interface FooterProps extends DataAttrs {
  /** Brand name or logo node shown at the top of the brand block. */
  brand?: React.ReactNode;
  /** Short brand description under the brand name. */
  description?: React.ReactNode;
  /** Link groups; each renders as a titled list inside one <nav>. */
  columns?: FooterColumn[];
  /** Copyright / legal line in the bottom bar. */
  copyright?: React.ReactNode;
  /** Accessible name for the link-column <nav> landmark; defaults to
   *  the locale footer-navigation label so it is distinguishable from
   *  the page Navbar nav. */
  'aria-label'?: string;
  /** Locale for the default nav landmark name (default 'ko'). */
  locale?: AtomLocale;
  className?: string;
  children?: React.ReactNode;
}

export const Footer = React.forwardRef<HTMLElement, FooterProps>(
  function Footer({ brand, description, columns, copyright, 'aria-label': ariaLabel, locale, className = '', children, ...rest }, ref) {
    const hasBrand = brand !== undefined && brand !== null && brand !== '';
    const hasDescription = description !== undefined && description !== null && description !== '';
    const hasCopyright = copyright !== undefined && copyright !== null && copyright !== '';
    return (
      <footer
        ref={ref}
        data-component="footer"
        {...pickDataAttrs(rest)}
        className={`atom-footer ${className}`}
      >
        {(hasBrand || hasDescription || (columns && columns.length > 0)) && (
          <div className="atom-footer-main">
            {(hasBrand || hasDescription) && (
              <div className="atom-footer-brand-block">
                {hasBrand && <p className="atom-footer-brand">{brand}</p>}
                {hasDescription && <p className="atom-footer-description">{description}</p>}
              </div>
            )}
            {columns && columns.length > 0 && (
              <nav className="atom-footer-nav" aria-label={ariaLabel ?? atomLabels(locale).footerNav}>
                {columns.map((column) => (
                  <div key={column.title} className="atom-footer-column">
                    <p className="atom-footer-column-title">{column.title}</p>
                    <ul className="atom-footer-list">
                      {column.links.map((link) => (
                        <li key={`${link.label}:${link.href}`}>
                          <a className="atom-footer-link" href={link.href}>{link.label}</a>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </nav>
            )}
          </div>
        )}
        {children}
        {hasCopyright && (
          <div className="atom-footer-bottom">
            <p className="atom-footer-copyright">{copyright}</p>
          </div>
        )}
      </footer>
    );
  },
);
Footer.displayName = 'Footer';
