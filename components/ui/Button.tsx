import React from 'react';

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
  paddingX?: string;
  paddingY?: string;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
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

    return (
      <button
        ref={ref}
        type={type}
        data-component="button"
        data-variable={activeVariable}
        data-status={status}
        data-type={componentType}
        disabled={isActuallyDisabled}
        aria-disabled={isActuallyDisabled}
        aria-busy={isActuallyLoading}
        className={`atom-btn ${typeClass} ${variantClass} ${dangerClass} ${variableClass} ${statusClass} ${sizeClass} ${iconClass} ${alignClass} ${className}`}
        style={customStyle}
        {...props}
      >
        {isActuallyLoading && (
          <svg className="atom-spinner" fill="none" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <circle className="atom-opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="atom-opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
          </svg>
        )}
        {children}
      </button>
    );
  }
);
Button.displayName = 'Button';
