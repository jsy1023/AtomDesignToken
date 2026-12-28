// Shared token-reference aliases: the forms people and AI agents
// naturally emit for a registered token, resolved to the one registered
// id — the token counterpart of componentAliases.ts.
//
// A plan naming `spacing-4`, `color.primary` or `blue.600` used to be
// rejected as malformed (and `plan --fix` could not repair it), even
// though each names exactly one registered token. Only unambiguous
// forms resolve: the target must be a registered token id, and a bare
// word that several tokens end with (`primary` -> bg/color/text) never
// guesses. Raw values (`16px`, `#fff`) are not aliases and stay refused.

const SEGMENT_SYNONYMS: Record<string, string> = {
  spacing: 'space',
  colour: 'color',
  background: 'bg',
};

/** Normalize typed/emitted forms to kebab-case without the `--` prefix. */
export function normalizeTokenRefInput(input: string): string {
  let ref = input.trim();
  const varMatch = ref.match(/^var\(\s*(--[a-zA-Z0-9-]+)\s*\)$/);
  if (varMatch) ref = varMatch[1];
  return ref
    .replace(/^--/, '')
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
    .replace(/[._\s]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase();
}

/**
 * Resolve a typed/emitted token reference to a registered id, or null
 * when it is genuinely unknown/ambiguous (callers then suggest instead
 * of guessing). Accepts the exact id, `var(--id)`, the id without
 * `--`/`atom-` (`color-primary`, `space-4`), DTCG dot paths
 * (`color.primary`, `spacing.4`), palette paths (`blue.600`) and
 * segment synonyms (`spacing-4`, `background-primary`).
 */
export function resolveTokenAlias(
  input: string,
  registeredIds: Iterable<string>
): string | null {
  const registered = new Set(registeredIds);
  const norm = normalizeTokenRefInput(input);
  if (!norm) return null;

  const segments = norm.split('-');
  const synonym = segments.map((s) => SEGMENT_SYNONYMS[s] ?? s).join('-');
  const bases = [...new Set([norm, synonym])];
  const candidates: string[] = [];
  for (const base of bases) {
    candidates.push(`--${base}`);
    if (!base.startsWith('atom-')) candidates.push(`--atom-${base}`);
    // Palette path: blue.600 / blue-600 -> --atom-palette-blue-600.
    if (!base.startsWith('palette-') && !base.startsWith('atom-')) {
      candidates.push(`--atom-palette-${base}`);
    }
  }
  const hits = [...new Set(candidates)].filter((c) => registered.has(c));
  return hits.length === 1 ? hits[0] : null;
}

/**
 * Registered tokens a bare ambiguous word could mean (several ids end
 * with it), for suggestions — never for silent resolution.
 */
export function tokenSuffixCandidates(
  input: string,
  registeredIds: Iterable<string>
): string[] {
  const norm = normalizeTokenRefInput(input);
  if (!norm || norm.includes('-')) return [];
  return [...registeredIds].filter((id) => id.endsWith(`-${norm}`)).sort();
}

/**
 * Value-type families of the registered `--atom-*` token namespace.
 * Layout slots are typed by CSS property: gap/padding/border-radius
 * take a length, background takes a color. A token from the wrong
 * family used to validate and then vanish everywhere — browsers drop
 * `gap: var(--atom-color-primary)` as an invalid declaration, Figma's
 * variable bind throws and is swallowed, and a non-COLOR background
 * variable paints nothing — so the plan reported success while the
 * spacing/background never appeared. Only known atom families are
 * judged: a consumer project's custom-named token (no `--atom-`
 * family, or a family this table does not know) keeps validating,
 * because its value type cannot be read from its name.
 */
const TOKEN_FAMILY_TYPES: Record<string, 'color' | 'length' | 'other'> = {
  palette: 'color',
  color: 'color',
  bg: 'color',
  text: 'color',
  border: 'color',
  space: 'length',
  layout: 'length',
  radius: 'length',
  container: 'length',
  measure: 'length',
  breakpoint: 'length',
  typography: 'length',
  font: 'other',
  shadow: 'other',
  duration: 'other',
  ease: 'other',
};

const LAYOUT_SLOT_TYPES: Record<string, 'color' | 'length'> = {
  gapToken: 'length',
  paddingToken: 'length',
  radiusToken: 'length',
  backgroundToken: 'color',
};

/**
 * Why `ref` cannot fill layout slot `key`, or null when it can (or
 * when the token's family is unknown and cannot be judged by name).
 */
function tokenFamilyMismatch(ref: string, slotType: 'color' | 'length'): { family: string; tokenType: string } | null {
  const family = ref.match(/^--atom-([a-z]+)-/)?.[1];
  if (!family) return null;
  const tokenType = TOKEN_FAMILY_TYPES[family];
  if (!tokenType || tokenType === slotType) return null;
  return { family, tokenType };
}

export function layoutTokenTypeMismatch(key: string, ref: string): string | null {
  const slotType = LAYOUT_SLOT_TYPES[key];
  if (!slotType) return null;
  const mismatch = tokenFamilyMismatch(ref, slotType);
  if (!mismatch) return null;
  const example = slotType === 'length' ? '--atom-space-4' : '--atom-color-primary-subtle';
  return `${key} needs a ${slotType} token (e.g. "${example}"), but "${ref}" is a ${mismatch.tokenType === 'other' ? mismatch.family : mismatch.tokenType} token; the declaration would be dropped and the layout would silently not apply`;
}

/**
 * Same family check for a component prop that takes a `var(--atom-*)`
 * value (chart colors, sidebar widths): a length token as a chart
 * stroke or a color token as a sidebar width validates by shape, then
 * the browser drops the declaration and the design silently reverts.
 */
export function propTokenTypeMismatch(key: string, ref: string, slotType: 'color' | 'length'): string | null {
  const mismatch = tokenFamilyMismatch(ref, slotType);
  if (!mismatch) return null;
  const example = slotType === 'length' ? '--atom-container-sm' : '--atom-color-primary';
  return `prop "${key}" needs a ${slotType} token (e.g. "var(${example})"), but "${ref}" is a ${mismatch.tokenType === 'other' ? mismatch.family : mismatch.tokenType} token; the declaration would be dropped and the value would silently not apply`;
}
