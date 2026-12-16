/**
 * Breakpoint tokens (SSOT: tokens/tokens.json palette.breakpoint).
 * CSS variables cannot be used inside @media queries, so JS/TS code
 * should use these constants / media query strings instead of raw px.
 */
export const BREAKPOINTS = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
} as const;

export type BreakpointName = keyof typeof BREAKPOINTS;

export const breakpointVar = (name: BreakpointName): string =>
  `var(--atom-breakpoint-${name})`;

export const mediaUp = (name: BreakpointName): string =>
  `(min-width: ${BREAKPOINTS[name]}px)`;

export const mediaDown = (name: BreakpointName): string =>
  `(max-width: ${BREAKPOINTS[name] - 1}px)`;

export function activeBreakpoint(width: number): BreakpointName | 'base' {
  const entries = Object.entries(BREAKPOINTS) as [BreakpointName, number][];
  let current: BreakpointName | 'base' = 'base';
  for (const [name, px] of entries) if (width >= px) current = name;
  return current;
}
