/**
 * data-* / id / descriptive aria-* passthrough for custom components.
 * Native fields (Input, Textarea, Checkbox) spread HTML attributes, so
 * data-testid / data-analytics hooks, an id anchor, and aria-describedby
 * work; the custom components destructure named props only, which silently
 * dropped those hooks, the id (external <label htmlFor>, error-summary
 * anchor links, scrollIntoView targets), and every descriptive aria
 * attribute (a Calendar could not point at the booking-rules text beside
 * it, a Tree could not be named by the heading above it, a decorative
 * Avatar/Skeleton could not be aria-hidden). Props interfaces extend
 * DataAttrs, the component collects the rest props, and pickDataAttrs
 * forwards only data-* entries, id, and the descriptive aria allowlist
 * onto the root/interactive element (groups: the radiogroup) — unknown
 * props never leak onto the DOM.
 *
 * State aria (aria-expanded, aria-checked, aria-selected, aria-invalid,
 * aria-busy, aria-valuenow, ...) is deliberately NOT forwarded: the
 * component owns its state announcement, and a stale caller value would
 * override the live one wherever the spread lands after the internal
 * attribute. Components that destructure their own id or
 * aria-describedby/aria-labelledby (form controls, dialogs) remove them
 * from the rest props and merge them with their internal label/message
 * ids, so nothing is forwarded twice or clobbered by an undefined.
 */
export interface DataAttrs {
  /** Anchor id on the root element (external label / anchor link / scroll target). */
  id?: string;
  /** BCP 47 language of this subtree when it differs from the page (e.g. lang="ja" on a Japanese Calendar in a Korean page: screen-reader pronunciation, font fallback, hyphenation). */
  lang?: string;
  /** Text direction of this subtree (e.g. dir="rtl" for an embedded RTL quote). */
  dir?: 'ltr' | 'rtl' | 'auto';
  /** Keep the subtree mounted but not rendered (form state/scroll survive), like native hidden. The CSS bundle guards [hidden] against display utilities. */
  hidden?: boolean;
  /** Make the subtree unfocusable and unclickable (behind a modal, during submit), like native inert. */
  inert?: boolean;
  /** Keyboard focus order: 0 for a scrollable region, -1 for a programmatic focus target. */
  tabIndex?: number;
  /** Id(s) of external description text (e.g. booking rules beside a Calendar). Merged with any internal helper/error message. */
  'aria-describedby'?: string;
  /** Id(s) of an existing heading that names this component. Internal title/label wins where one is rendered. */
  'aria-labelledby'?: string;
  /** Id of extended description content (aria-details). */
  'aria-details'?: string;
  /** Id of an external error message element. */
  'aria-errormessage'?: string;
  /** Hide a decorative instance (Avatar beside a name, Skeleton) from assistive tech. */
  'aria-hidden'?: boolean | 'true' | 'false';
  /** Live-region politeness for status-like roots. */
  'aria-live'?: 'off' | 'polite' | 'assertive';
  'aria-atomic'?: boolean | 'true' | 'false';
  'aria-relevant'?: 'text' | 'additions' | 'removals' | 'all' | 'additions removals' | 'additions text' | 'removals additions' | 'removals text' | 'text additions' | 'text removals';
  /** Human-readable role description override. */
  'aria-roledescription'?: string;
  /** Keyboard shortcut announcement, e.g. "Alt+K". */
  'aria-keyshortcuts'?: string;
  [key: `data-${string}`]: string | number | boolean | undefined;
}

const DESCRIPTIVE_ARIA = new Set([
  'aria-describedby',
  'aria-labelledby',
  'aria-details',
  'aria-errormessage',
  'aria-hidden',
  'aria-live',
  'aria-atomic',
  'aria-relevant',
  'aria-roledescription',
  'aria-keyshortcuts',
]);

export function pickDataAttrs(props: Record<string, unknown>): DataAttrs {
  const out: DataAttrs = {};
  for (const [key, value] of Object.entries(props)) {
    if (key === 'id' || key === 'lang' || key === 'dir' || key === 'hidden' || key === 'inert' || key === 'tabIndex' || key.startsWith('data-') || DESCRIPTIVE_ARIA.has(key)) {
      (out as Record<string, unknown>)[key] = value;
    }
  }
  return out;
}
