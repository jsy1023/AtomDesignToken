'use client';
import React, { useId, useState } from 'react';
import { pickDataAttrs, type DataAttrs } from './dataAttrs';

export interface TooltipProps extends DataAttrs {
  content: React.ReactNode;
  children: React.ReactNode;
  position?: 'top' | 'bottom';
  /** Registered variant (manifest): light = light bubble. Omit for the default dark bubble. */
  variant?: 'default' | 'light';
  className?: string;
}

export const Tooltip = React.forwardRef<HTMLDivElement, TooltipProps>(function Tooltip({ content, children, position = 'top', variant, className = '', ...rest }, ref) {
  const [isVisible, setIsVisible] = useState(false);
  // Escape로 닫은 뒤에는 포커스/호버가 벗어났다 다시 들어올 때까지 다시 열지 않는다.
  const [isDismissed, setIsDismissed] = useState(false);
  const tooltipId = useId();
  const show = isVisible && !isDismissed;

  const open = () => setIsVisible(true);
  const close = () => {
    setIsVisible(false);
    setIsDismissed(false);
  };

  // 트리거에 aria-describedby를 연결해야 스크린리더가 툴팁 내용을 읽는다.
  // 기존 aria-describedby가 있으면 덮지 않고 뒤에 이어 붙인다.
  const trigger = React.isValidElement(children)
    ? React.cloneElement(children as React.ReactElement<Record<string, unknown>>, {
        'aria-describedby': [
          (children.props as Record<string, unknown>)['aria-describedby'],
          show ? tooltipId : undefined,
        ]
          .filter(Boolean)
          .join(' ') || undefined,
      })
    : children;

  return (
    <div
      ref={ref}
      {...pickDataAttrs(rest)}
      className={`atom-tooltip-wrapper${variant ? ` atom-tooltip--${variant}` : ''} ${className}`}
      onMouseEnter={open}
      onMouseLeave={close}
      onFocus={open}
      onBlur={close}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && show) {
          e.stopPropagation();
          setIsDismissed(true);
        }
      }}
    >
      {trigger}
      {show && (
        <div id={tooltipId} className={`atom-tooltip-bubble atom-tooltip-${position}`} role="tooltip">
          {content}
        </div>
      )}
    </div>
  );
});
Tooltip.displayName = 'Tooltip';
