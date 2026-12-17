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
