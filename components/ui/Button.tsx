import React from 'react';
import { safeLinkRel } from './linkAttrs';
import { atomLabels, type AtomLocale } from './labels';

type ComponentInteractiveStatus =
  | 'default'
  | 'hover'
  | 'active'
  | 'focus'
  | 'disabled'
  | 'loading';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive' | 'danger' | 'success' | 'warning' | 'info' | (string & {});
  variable?: 'primary' | 'secondary' | 'destructive' | 'danger' | 'warning' | 'success' | 'info' | 'ghost' | 'outline' | (string & {});
  status?: ComponentInteractiveStatus;
  componentType?: string; // Type: e.g. 'primary-cta', 'secondary-action', 'destructive-action'
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  isIconOnly?: boolean;
  /** Navigation CTA: renders an <a> with button styling instead of a
   * <button> (no nested interactive elements, no hand-rolled anchor).
   * Disabled/loading links drop href and leave the tab order. */
  href?: string;
  /** Link target (e.g. '_blank' for external docs). _blank adds rel="noopener noreferrer". */
  target?: string;
  rel?: string;
  /** Download the linked file instead of navigating; a string sets the saved filename. Requires href. */
  download?: boolean | string;
  /** Internal strings language (new-tab screen-reader hint). Default 'ko'. */
  locale?: AtomLocale;
  /** Submit-button name: submitted as name=value so 저장/임시저장
   * buttons can be told apart server-side. Dropped on link buttons. */
  name?: string;
  /** Submit-button value paired with name. Dropped on link buttons. */
  value?: string;
  paddingX?: string;
  paddingY?: string;
}

export const Button = React.forwardRef<HTMLButtonElement | HTMLAnchorElement, ButtonProps>(
  (
    {
      variant = 'primary',
      variable,
      status = 'default',
      componentType,
      size = 'md',
      loading = false,
      isIconOnly = false,
      paddingX,
      paddingY,
      // HTML buttons default to type="submit" inside a form, so a plain
      // <Button>취소</Button> — and every internal trigger/close button
      // built on Button — submitted the form. Default to "button";
      // callers opt into submission with type="submit" explicitly.
      type = 'button',
      href,
      target,
      rel,
      download,
      locale,
      disabled,
      className = '',
      style,
      children,
      ...props
    },
    ref
  ) => {
    const activeVariable = variable || (variant === 'danger' ? 'destructive' : variant);
    const normalizedVariant = activeVariable === 'danger' ? 'destructive' : activeVariable;
    const variantClass = normalizedVariant === 'primary' ? 'atom-btn-primary' : `atom-btn-${normalizedVariant}`;
    const dangerClass = activeVariable === 'danger' || activeVariable === 'destructive' ? 'atom-btn-danger' : '';
    const variableClass = `atom-button--${activeVariable}`;
    const typeClass = componentType ? `atom-btn--type-${componentType}` : '';
    const statusClass = status && status !== 'default' ? `atom-status--${status}` : '';
    const sizeClass = size === 'sm' ? 'atom-btn-size-sm' : size === 'lg' ? 'atom-btn-size-lg' : '';
    const iconClass = isIconOnly ? 'atom-btn-icon' : '';

    const isActuallyDisabled = disabled || status === 'disabled' || loading || status === 'loading';
    const isActuallyLoading = loading || status === 'loading';

    const customStyle: React.CSSProperties = {
      ...style,
      ...(paddingX ? { paddingLeft: paddingX, paddingRight: paddingX } : {}),
      ...(paddingY ? { paddingTop: paddingY, paddingBottom: paddingY } : {}),
    };

    const alignClass = className.includes('justify-start') || className.includes('text-left')
      ? 'atom-btn--left'
      : className.includes('justify-between')
      ? 'atom-btn--between'
      : '';

    const content = (
      <>
        {isActuallyLoading && (
          <svg className="atom-spinner" fill="none" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <circle className="atom-opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="atom-opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
          </svg>
        )}
        {children}
      </>
    );
    const sharedClassName = `atom-btn ${typeClass} ${variantClass} ${dangerClass} ${variableClass} ${statusClass} ${sizeClass} ${iconClass} ${alignClass} ${className}`;

    if (href !== undefined) {
      const { name: _name, form: _form, value: _value, tabIndex: callerTabIndex, onClick: callerOnClick, ...anchorProps } = props as Record<string, unknown>;
      return (
        <a
          ref={ref as React.Ref<HTMLAnchorElement>}
          href={isActuallyDisabled ? undefined : href}
          target={isActuallyDisabled ? undefined : target}
          rel={isActuallyDisabled ? undefined : safeLinkRel(target, rel)}
          download={isActuallyDisabled ? undefined : download}
          tabIndex={isActuallyDisabled ? -1 : (callerTabIndex as number | undefined)}
          onClick={isActuallyDisabled ? (event) => event.preventDefault() : (callerOnClick as React.MouseEventHandler<HTMLAnchorElement> | undefined)}
          data-component="button"
          data-variable={activeVariable}
          data-status={status}
          data-type={componentType}
          aria-disabled={isActuallyDisabled || undefined}
          aria-busy={isActuallyLoading || undefined}
          className={sharedClassName}
          style={customStyle}
          {...(anchorProps as React.AnchorHTMLAttributes<HTMLAnchorElement>)}
        >
          {content}
          {target === '_blank' && !disabled && <span className="atom-sr-only"> {atomLabels(locale).opensInNewTab}</span>}
        </a>
      );
    }

    return (
      <button
        ref={ref as React.Ref<HTMLButtonElement>}
        type={type}
        data-component="button"
        data-variable={activeVariable}
        data-status={status}
        data-type={componentType}
        disabled={isActuallyDisabled}
        aria-disabled={isActuallyDisabled}
        aria-busy={isActuallyLoading}
        className={sharedClassName}
        style={customStyle}
        {...props}
      >
        {content}
      </button>
    );
  }
);
Button.displayName = 'Button';
