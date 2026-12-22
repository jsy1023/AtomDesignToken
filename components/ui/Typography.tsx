import React from 'react';
import { pickDataAttrs, type DataAttrs } from './dataAttrs';

/**
 * Homepage typography primitives. Semantic level and visual size are
 * separate props on Heading (`as="h2" size="display-md"`), so a page can
 * keep a correct h1→h2→h3 outline while the hero headline uses the fluid
 * display scale — the split raw <h1 className="text-6xl …"> markup could
 * not express inside a composition plan. All styling is atom-* classes
 * over the typography/measure tokens; no utility classes, no raw values.
 */

export type HeadingLevel = 'h1' | 'h2' | 'h3' | 'h4';
export type HeadingSize = 'display-lg' | 'display-md' | 'display-sm' | 'h1' | 'h2' | 'h3' | 'h4';
export type TextSize = 'lead' | 'body' | 'small' | 'caption';
export type TextMeasure = 'narrow' | 'base' | 'wide' | 'none';
export type TextTone = 'primary' | 'secondary' | 'muted' | 'inverse';
export type TextAlign = 'start' | 'center' | 'end';

const HEADING_SIZE_CLASS: Record<HeadingSize, string> = {
  'display-lg': 'atom-display-lg',
  'display-md': 'atom-display-md',
  'display-sm': 'atom-display-sm',
  h1: 'atom-h1',
  h2: 'atom-h2',
  h3: 'atom-h3',
  h4: 'atom-h4',
};

function toneClass(tone?: TextTone): string {
  return tone ? ` atom-tone-${tone}` : '';
}

function alignClass(align?: TextAlign): string {
  return align && align !== 'start' ? ` atom-text-align-${align}` : '';
}

function measureClass(measure?: TextMeasure): string {
  return measure && measure !== 'none' ? ` atom-measure-${measure}` : '';
}

export interface HeadingProps extends DataAttrs {
  /** Semantic heading level (document outline). Default 'h2'. */
  as?: HeadingLevel;
  /** Visual size, independent of `as`. Defaults to the `as` level's size. */
  size?: HeadingSize;
  /** Readable line-length cap (measure tokens). Default 'none'. Without
   * it a hero headline wraps the full container width. */
  measure?: TextMeasure;
  align?: TextAlign;
  tone?: TextTone;
  className?: string;
  children?: React.ReactNode;
}

export const Heading = React.forwardRef<HTMLHeadingElement, HeadingProps>(
  function Heading({ as = 'h2', size, measure, align, tone, className = '', children, ...rest }, ref) {
    const Tag = as;
    return (
      <Tag
        ref={ref}
        data-component="heading"
        {...pickDataAttrs(rest)}
        className={`atom-heading ${HEADING_SIZE_CLASS[size ?? as]}${measureClass(measure)}${toneClass(tone)}${alignClass(align)} ${className}`}
      >
        {children}
      </Tag>
    );
  },
);
Heading.displayName = 'Heading';

export interface TextProps extends DataAttrs {
  /** Semantic element: paragraph copy or inline span. Default 'p'. */
  as?: 'p' | 'span';
  size?: TextSize;
  /** Readable line-length cap (measure tokens). Default 'none'. */
  measure?: TextMeasure;
  align?: TextAlign;
  tone?: TextTone;
  className?: string;
  children?: React.ReactNode;
}

export const Text = React.forwardRef<HTMLParagraphElement | HTMLSpanElement, TextProps>(
  function Text(
    { as = 'p', size = 'body', measure = 'none', align, tone, className = '', children, ...rest },
    ref,
  ) {
    const Tag = as;
    return (
      <Tag
        ref={ref as React.Ref<HTMLParagraphElement>}
        data-component="text"
        {...pickDataAttrs(rest)}
        className={`atom-text atom-text-${size}${measureClass(measure)}${toneClass(tone)}${alignClass(align)} ${className}`}
      >
        {children}
      </Tag>
    );
  },
);
Text.displayName = 'Text';

export interface EyebrowProps extends DataAttrs {
  /** Semantic element: paragraph label or inline span. Default 'p'. */
  as?: 'p' | 'span';
  /** Readable line-length cap (measure tokens). Default 'none'. */
  measure?: TextMeasure;
  align?: TextAlign;
  tone?: TextTone;
  className?: string;
  children?: React.ReactNode;
}

export const Eyebrow = React.forwardRef<HTMLParagraphElement | HTMLSpanElement, EyebrowProps>(
  function Eyebrow({ as = 'p', measure, align, tone, className = '', children, ...rest }, ref) {
    const Tag = as;
    return (
      <Tag
        ref={ref as React.Ref<HTMLParagraphElement>}
        data-component="eyebrow"
        {...pickDataAttrs(rest)}
        className={`atom-eyebrow${measureClass(measure)}${toneClass(tone)}${alignClass(align)} ${className}`}
      >
        {children}
      </Tag>
    );
  },
);
Eyebrow.displayName = 'Eyebrow';
