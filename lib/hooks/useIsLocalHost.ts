'use client';

import { useState, useEffect } from 'react';

export function checkIsLocalHost(hostname?: string): boolean {
  if (!hostname) return false;
  return (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '::1' ||
    hostname === '0.0.0.0' ||
    hostname.endsWith('.local')
  );
}

export function useIsLocalHost(): { isLocalHost: boolean; checked: boolean } {
  const [state, setState] = useState<{ isLocalHost: boolean; checked: boolean }>({
    isLocalHost: false,
    checked: false,
  });

  useEffect(() => {
    const host = typeof window !== 'undefined' ? window.location.hostname : '';
    setState({
      isLocalHost: checkIsLocalHost(host),
      checked: true,
    });
  }, []);

  return state;
}
