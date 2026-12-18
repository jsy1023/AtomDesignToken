import React from 'react';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
  variable?: string;
}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ interactive = false, variable = 'elevated', className = '', children, onClick, onKeyDown, role, tabIndex, ...props }, ref) => {
    // An interactive card with a click handler is a button for keyboard
    // and screen-reader users too, not a mouse-only div: the CSS already
    // ships a :focus-visible outline for .atom-card-interactive, but a
    // plain div is never focusable so it could never show. Interactive
    // without onClick stays a hover-only surface (no fake button).
    const activatable = interactive && !!onClick;
    return (
      <div
        ref={ref}
        data-component="card"
        data-variable={variable}
        className={`atom-card ${interactive ? 'atom-card-interactive' : ''} atom-card--${variable} ${className}`}
        role={role ?? (activatable ? 'button' : undefined)}
        tabIndex={tabIndex ?? (activatable ? 0 : undefined)}
        onClick={onClick}
        onKeyDown={
          activatable
            ? (e) => {
                onKeyDown?.(e);
                if (e.defaultPrevented) return;
                // Keydowns bubbling from a nested control belong to it.
                if (e.target !== e.currentTarget) return;
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  e.currentTarget.click();
                }
              }
            : onKeyDown
        }
        {...props}
      >
        {children}
      </div>
    );
  }
);
Card.displayName = 'Card';

export const CardHeader = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className = '', ...props }, ref) => (
    <div ref={ref} data-slot="card-header" className={`atom-card-header ${className}`} {...props} />
  )
);
CardHeader.displayName = 'CardHeader';

export const CardTitle = React.forwardRef<HTMLHeadingElement, React.HTMLAttributes<HTMLHeadingElement>>(
  ({ className = '', ...props }, ref) => (
    <h3 ref={ref} data-slot="card-title" className={`atom-card-title ${className}`} {...props} />
  )
);
CardTitle.displayName = 'CardTitle';

export const CardDescription = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLParagraphElement>>(
  ({ className = '', ...props }, ref) => (
    <p ref={ref} data-slot="card-description" className={`atom-card-description ${className}`} {...props} />
  )
);
CardDescription.displayName = 'CardDescription';

export const CardContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className = '', ...props }, ref) => (
    <div ref={ref} data-slot="card-content" className={`atom-card-content ${className}`} {...props} />
  )
);
CardContent.displayName = 'CardContent';

export const CardFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className = '', ...props }, ref) => (
    <div ref={ref} data-slot="card-footer" className={`atom-card-footer ${className}`} {...props} />
  )
);
CardFooter.displayName = 'CardFooter';
