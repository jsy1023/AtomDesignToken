'use client';
import React, { useState } from 'react';

export interface AvatarProps {
  src?: string;
  alt?: string;
  fallback?: string;
  size?: 'sm' | 'md' | 'lg';
  status?: 'online' | 'offline' | 'busy';
  className?: string;
}

const statusLabels: Record<NonNullable<AvatarProps['status']>, string> = {
  online: '온라인',
  offline: '오프라인',
  busy: '바쁨',
};

export const Avatar: React.FC<AvatarProps> = ({
  src,
  alt = 'Avatar',
  fallback,
  size = 'md',
  status,
  className = '',
}) => {
  // Remember which src failed instead of a sticky boolean: a profile
  // photo that arrives (or changes) after mount must get its chance to
  // load instead of staying on the fallback forever.
  const [errorSrc, setErrorSrc] = useState<string | null>(null);
  const showImage = Boolean(src) && errorSrc !== src;

  return (
    <div className={`atom-avatar atom-avatar-${size} ${className}`}>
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
          aria-label={statusLabels[status]}
        />
      )}
    </div>
  );
};
