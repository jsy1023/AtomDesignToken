import React from 'react';
import { pickDataAttrs, type DataAttrs } from './dataAttrs';

/**
 * Homepage media frame (Media/Figure). A product screenshot or photo in
 * a fixed aspect frame with an optional caption: with `caption` the
 * frame is a semantic <figure> + <figcaption>, without it a plain frame
 * div — the split raw figure-with-utility-classes markup could not
 * express inside a composition plan. `alt` is required whenever
 * `src` is set (plan validation rejects a missing alt; pass alt="" for
 * a decorative image). Without `src`, children render inside the frame
 * (custom media such as a video element). All styling is atom-*
 * classes over semantic tokens; no utility classes, no raw values.
 */

export type MediaAspect = '16/9' | '4/3' | '1/1' | '21/9' | 'auto';

const ASPECT_CLASS: Record<MediaAspect, string> = {
  '16/9': 'atom-media-aspect-16-9',
  '4/3': 'atom-media-aspect-4-3',
  '1/1': 'atom-media-aspect-1-1',
  '21/9': 'atom-media-aspect-21-9',
  auto: 'atom-media-aspect-auto',
};

export interface MediaProps extends DataAttrs {
  /** Image source. Without it, children render inside the frame. */
  src?: string;
  /**
   * Alternative text for `src`. Required with `src` (plan validation
   * enforces it); pass "" for a decorative image so assistive tech
   * skips it instead of reading the file name.
   */
  alt?: string;
  /** Caption under the frame; switches the root to <figure>. */
  caption?: React.ReactNode;
  /** Frame aspect ratio. Default '16/9'; 'auto' keeps natural height. */
  aspect?: MediaAspect;
  /** Semantic border around the frame (screenshot framing). */
  bordered?: boolean;
  className?: string;
  children?: React.ReactNode;
}

export const Media = React.forwardRef<HTMLElement, MediaProps>(
  function Media(
    { src, alt, caption, aspect = '16/9', bordered, className = '', children, ...rest },
    ref,
  ) {
    const frameClass = `atom-media ${ASPECT_CLASS[aspect]}${bordered ? ' atom-media-bordered' : ''}`;
    const content = src ? (
      <img className="atom-media-img" src={src} alt={alt ?? ''} />
    ) : (
      children
    );
    if (caption !== undefined && caption !== null && caption !== '') {
      return (
        <figure
          ref={ref as React.Ref<HTMLElement>}
          data-component="media"
          {...pickDataAttrs(rest)}
          className={`atom-media-figure ${className}`}
        >
          <div className={frameClass}>{content}</div>
          <figcaption className="atom-media-caption">{caption}</figcaption>
        </figure>
      );
    }
    return (
      <div
        ref={ref as React.Ref<HTMLDivElement>}
        data-component="media"
        {...pickDataAttrs(rest)}
        className={`${frameClass} ${className}`}
      >
        {content}
      </div>
    );
  },
);
Media.displayName = 'Media';
