'use client';
import React, { useState } from 'react';
import { atomLabels, type AtomLocale } from './labels';
import { pickDataAttrs, type DataAttrs } from './dataAttrs';

export interface AvatarProps extends DataAttrs {
  src?: string;
  alt?: string;
  fallback?: string;
  size?: 'sm' | 'md' | 'lg';
  status?: 'online' | 'offline' | 'busy';
  /** Internal strings language. Default 'ko'. */
  locale?: AtomLocale;
  className?: string;
}

export const Avatar = React.forwardRef<HTMLDivElement, AvatarProps>(function Avatar({
  src,
  alt: altProp,
  fallback,
  size = 'md',
  status,
  locale,
  className = '',
  ...rest
}, ref) {
  // Remember which src failed instead of a sticky boolean: a profile
  // photo that arrives (or changes) after mount must get its chance to
  // load instead of staying on the fallback forever.
  const [errorSrc, setErrorSrc] = useState<string | null>(null);
  const alt = altProp ?? atomLabels(locale).avatarAlt;
  const showImage = Boolean(src) && errorSrc !== src;

  return (
    <div ref={ref} className={`atom-avatar atom-avatar-${size} ${className}`} {...pickDataAttrs(rest)}>
      {showImage ? (
        <img
          src={src}
          alt={alt}
          onError={() => setErrorSrc(src ?? null)}
          className="atom-avatar-img"
        />
      ) : (
        <span className="atom-avatar-fallback" role="img" aria-label={alt}>
          <span aria-hidden="true">{fallback || alt.slice(0, 2).toUpperCase()}</span>
        </span>
      )}
      {status && (
        <span
          className={`atom-avatar-status atom-avatar-status-${status}`}
          role="img"
          aria-label={atomLabels(locale)[status]}
        />
      )}
    </div>
  );
});
Avatar.displayName = 'Avatar';
