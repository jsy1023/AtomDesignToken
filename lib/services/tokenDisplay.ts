// Shared token-display helpers for the site (/tokens) and the studio.
// Pure except copyTextToClipboard, whose browser dependencies are injectable
// so tests can prove success/failure is reported honestly.

/**
 * Normalize a search string so the ways people actually type a token all
 * match: `var(--atom-color-primary)`, `--atom color primary`,
 * `atom_color_primary`, a hex value with or without the hash are equivalent.
 */
export function normalizeTokenSearchText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/var\(\s*/g, ' ')
    .replace(/[()#]/g, ' ')
    .replace(/[-_/.\s]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

/**
 * Multi-term AND search over token fields (name, variable, value, tier,
 * category, description, reference...). Empty query matches everything.
 */
export function matchesTokenQuery(
  fields: Array<string | number | null | undefined>,
  query: string
): boolean {
  const terms = normalizeTokenSearchText(query).split(' ').filter(Boolean);
  if (terms.length === 0) return true;
  const haystack = ` ${normalizeTokenSearchText(
    fields.filter((f) => f !== null && f !== undefined).join(' ')
  )} `;
  // Also keep a squashed form so "blue500" finds "blue 500".
  const squashed = haystack.replace(/\s+/g, '');
  return terms.every((term) => haystack.includes(term) || squashed.includes(term));
}

/** Hex colors read best uppercase; everything else (var(), rgba(), px) as-is. */
export function formatTokenValue(value: string): string {
  const trimmed = value.trim();
  return /^#[0-9a-f]{3,8}$/i.test(trimmed) ? trimmed.toUpperCase() : trimmed;
}

export function isHexColor(value: string): boolean {
  return /^#[0-9a-f]{3,8}$/i.test(value.trim());
}

/**
 * Swatch style that stays visible for white, near-white, transparent and
 * alpha colors in both themes: the color is painted over a checkerboard
 * built from theme surface tokens instead of a flat background that can
 * blend into the page.
 */
export function swatchStyle(value: string): {
  backgroundColor: string;
  backgroundImage: string;
  backgroundSize: string;
} {
  return {
    backgroundColor: 'var(--bg-primary)',
    backgroundImage: [
      `linear-gradient(${value}, ${value})`,
      'repeating-conic-gradient(var(--bg-secondary) 0% 25%, var(--bg-primary) 0% 50%)',
    ].join(', '),
    backgroundSize: '100% 100%, 8px 8px',
  };
}

export interface ClipboardDeps {
  writeText?: (text: string) => Promise<void>;
  /** Legacy fallback (execCommand); returns whether the copy succeeded. */
  fallbackCopy?: (text: string) => boolean;
}

function browserFallbackCopy(text: string): boolean {
  if (typeof document === 'undefined') return false;
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  try {
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    textarea.remove();
  }
}

/**
 * Copy text, resolving true only when a write actually succeeded.
 * navigator.clipboard rejects outside secure contexts / without focus;
 * callers must not show "copied" on false.
 */
export async function copyTextToClipboard(
  text: string,
  deps: ClipboardDeps = {}
): Promise<boolean> {
  const writeText =
    deps.writeText ??
    (typeof navigator !== 'undefined' && navigator.clipboard
      ? (t: string) => navigator.clipboard.writeText(t)
      : undefined);
  if (writeText) {
    try {
      await writeText(text);
      return true;
    } catch {
      // fall through to the legacy path
    }
  }
  try {
    return (deps.fallbackCopy ?? browserFallbackCopy)(text);
  } catch {
    return false;
  }
}
