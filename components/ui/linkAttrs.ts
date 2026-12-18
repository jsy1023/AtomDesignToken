/**
 * Safe `rel` for links that open a new browsing context.
 *
 * `target="_blank"` without `rel="noopener"` leaves `window.opener`
 * pointing at the host page, so the opened page can navigate the host
 * tab (reverse tabnabbing). Merge the safety tokens into any rel the
 * caller supplied instead of replacing it, and leave same-tab links
 * untouched.
 */
export function safeLinkRel(target?: string, rel?: string): string | undefined {
  if (target !== '_blank') return rel;
  const tokens = (rel ?? '').split(/\s+/).filter(Boolean);
  for (const token of ['noopener', 'noreferrer']) {
    if (!tokens.includes(token)) tokens.push(token);
  }
  return tokens.join(' ');
}
