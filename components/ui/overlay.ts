'use client';

/**
 * Portal for overlay surfaces (Modal / Sheet / Offcanvas /
 * CommandPalette / Toaster).
 *
 * Rendering an overlay inline lets any ancestor with transform,
 * filter, or overflow break its fixed positioning and stacking
 * context, so after hydration the overlay is portaled to
 * document.body. Server rendering (and the hydration pass) keeps the
 * markup inline via useSyncExternalStore's server snapshot, so an
 * initially-open dialog still has SSR markup and accessible names;
 * it moves into the portal right after hydration.
 */
import React, { useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';

const subscribeNever = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;

export function OverlayPortal({ children }: { children: React.ReactNode }) {
  const hydrated = useSyncExternalStore(subscribeNever, clientSnapshot, serverSnapshot);
  if (!hydrated || typeof document === 'undefined') {
    return React.createElement(React.Fragment, null, children);
  }
  return createPortal(children, document.body);
}
