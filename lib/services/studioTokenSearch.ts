// Studio token search/filter: flatten the SSOT token tree into searchable
// entries (id, path, tier, type, value, description) and filter by query
// terms plus tier/type/family/used facets. Pure over (ssot, manifest) so
// the studio API and tests share one implementation.

import type { AtomManifest } from './atomManifest';
import { auditTokenUsage } from './tokenAudit';
import { matchesTokenQuery } from './tokenDisplay';

export interface StudioTokenEntry {
  /** CSS variable id, e.g. --atom-color-primary (null when SSOT has none). */
  id: string | null;
  /** DTCG path, e.g. theme.semantic.primary */
  path: string;
  tier: string;
  type: string | null;
  value: string;
  name: string | null;
  family: string | null;
  description: string | null;
  used: boolean;
  usedByComponents: string[];
}

export interface TokenSearchQuery {
  q?: string;
  tier?: string;
  type?: string;
  family?: string;
  used?: boolean;
  limit?: number;
  offset?: number;
}

export interface TokenSearchResult {
  total: number;
  offset: number;
  limit: number;
  tokens: StudioTokenEntry[];
  facets: { tiers: Record<string, number>; types: Record<string, number>; families: Record<string, number> };
}

const TIERS = ['palette', 'theme', 'components'];

/** Invalid studio token-search query (route maps this to HTTP 400). */
export class TokenSearchQueryError extends Error {}

/**
 * Resolve a filter value against the values actually present,
 * case-insensitively ("Theme" -> "theme"). An unknown value is an
 * error, not an empty success: a typo'd filter returning total 0 is
 * indistinguishable from "no such tokens exist".
 */
function resolveFilterValue(
  label: string,
  raw: string | undefined,
  known: string[]
): string | undefined {
  if (raw === undefined) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) throw new TokenSearchQueryError(`"${label}" must be a non-empty value.`);
  const match = known.find((value) => value.toLowerCase() === trimmed.toLowerCase());
  if (!match) {
    throw new TokenSearchQueryError(
      `Unknown ${label} "${trimmed}". Known values: ${known.join(', ')}.`
    );
  }
  return match;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

export function flattenStudioTokens(ssot: unknown, manifest?: AtomManifest): StudioTokenEntry[] {
  const audit = manifest ? auditTokenUsage(manifest) : null;
  const used = new Set(audit?.usedTokens ?? []);
  const entries: StudioTokenEntry[] = [];
  if (!isRecord(ssot)) return entries;

  const visit = (node: Record<string, unknown>, tier: string, pathParts: string[]): void => {
    if ('$value' in node) {
      const rawValue = node.$value;
      const id = typeof node.variable === 'string' ? node.variable : null;
      entries.push({
        id,
        path: pathParts.join('.'),
        tier,
        type: typeof node.$type === 'string' ? node.$type : null,
        value: typeof rawValue === 'string' ? rawValue : JSON.stringify(rawValue),
        name: typeof node.name === 'string' ? node.name : null,
        family: typeof node.family === 'string' ? node.family : null,
        description: typeof node.$description === 'string' ? node.$description : null,
        used: id !== null && used.has(id),
        usedByComponents: id ? [...(audit?.componentBindings[id] ?? [])].sort() : [],
      });
      return;
    }
    for (const [key, value] of Object.entries(node)) {
      if (key.startsWith('$')) continue;
      if (isRecord(value)) visit(value, tier, [...pathParts, key]);
    }
  };

  for (const tier of TIERS) {
    const subtree = ssot[tier];
    if (isRecord(subtree)) visit(subtree, tier, [tier]);
  }
  return entries.sort((a, b) => (a.path < b.path ? -1 : 1));
}

export function searchStudioTokens(
  ssot: unknown,
  manifest: AtomManifest | undefined,
  query: TokenSearchQuery = {}
): TokenSearchResult {
  const all = flattenStudioTokens(ssot, manifest);

  const tier = resolveFilterValue('tier', query.tier, TIERS);
  const type = resolveFilterValue(
    'type',
    query.type,
    [...new Set(all.map((e) => e.type).filter((t): t is string => !!t))].sort()
  );
  const family = resolveFilterValue(
    'family',
    query.family,
    [...new Set(all.map((e) => e.family).filter((f): f is string => !!f))].sort()
  );
  if (
    query.limit !== undefined &&
    (!Number.isInteger(query.limit) || query.limit < 1 || query.limit > 500)
  ) {
    throw new TokenSearchQueryError('"limit" must be an integer between 1 and 500.');
  }
  if (query.offset !== undefined && (!Number.isInteger(query.offset) || query.offset < 0)) {
    throw new TokenSearchQueryError('"offset" must be an integer of 0 or more.');
  }

  const matches = all.filter((entry) => {
    if (tier && entry.tier !== tier) return false;
    if (type && entry.type !== type) return false;
    if (family && entry.family !== family) return false;
    if (query.used !== undefined && entry.used !== query.used) return false;
    if (
      !matchesTokenQuery(
        [entry.id, entry.id ? `var(${entry.id})` : null, entry.path, entry.value, entry.name, entry.family, entry.description, entry.type, entry.tier],
        query.q ?? ''
      )
    )
      return false;
    return true;
  });
  const facets = { tiers: {} as Record<string, number>, types: {} as Record<string, number>, families: {} as Record<string, number> };
  for (const entry of matches) {
    facets.tiers[entry.tier] = (facets.tiers[entry.tier] ?? 0) + 1;
    if (entry.type) facets.types[entry.type] = (facets.types[entry.type] ?? 0) + 1;
    if (entry.family) facets.families[entry.family] = (facets.families[entry.family] ?? 0) + 1;
  }
  // Rank exact id/path hits first, then semantic theme tokens whose id
  // ends with the query: plain alphabetical order buried
  // --atom-color-primary behind hundreds of components-tier binding
  // entries (id null), so the studio UI's limit=30 search for "primary"
  // never showed the primary token itself. No query keeps the
  // alphabetical order; ties break by path so paging is deterministic.
  const needle = (query.q ?? '').trim().toLowerCase();
  const ranked = needle
    ? [...matches].sort((a, b) => {
        const rank = (entry: StudioTokenEntry): number => {
          const id = entry.id?.toLowerCase();
          if (id === needle || entry.path.toLowerCase() === needle) return 0;
          if (id?.endsWith(`-${needle}`) && entry.tier === 'theme') return 1;
          if (id?.endsWith(`-${needle}`)) return 2;
          if (id?.includes(needle)) return 3;
          if (entry.path.toLowerCase().includes(needle)) return 4;
          return 5;
        };
        return rank(a) - rank(b) || (a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
      })
    : matches;
  const limit = Math.min(Math.max(query.limit ?? 50, 1), 500);
  const offset = Math.max(query.offset ?? 0, 0);
  return { total: ranked.length, offset, limit, tokens: ranked.slice(offset, offset + limit), facets };
}

const QUERY_KEYS = ['q', 'tier', 'type', 'family', 'used', 'limit', 'offset'];

/**
 * Strict query parsing: an unknown or duplicated parameter, a
 * non-boolean "used", or a non-integer limit/offset used to be
 * silently dropped, so the caller got the unfiltered/default result
 * with a success status and no hint their filter never applied.
 */
export function parseTokenSearchQuery(params: URLSearchParams): TokenSearchQuery {
  for (const key of new Set(params.keys())) {
    if (!QUERY_KEYS.includes(key)) {
      throw new TokenSearchQueryError(
        `Unknown query parameter "${key}". Supported parameters: ${QUERY_KEYS.join(', ')}.`
      );
    }
    if (params.getAll(key).length > 1) {
      throw new TokenSearchQueryError(`Query parameter "${key}" must appear at most once.`);
    }
  }
  const num = (key: string): number | undefined => {
    const raw = params.get(key);
    if (raw === null) return undefined;
    if (!/^-?\d+$/.test(raw.trim())) {
      throw new TokenSearchQueryError(`"${key}" must be an integer, got "${raw}".`);
    }
    return Number.parseInt(raw, 10);
  };
  const limit = num('limit');
  if (limit !== undefined && (limit < 1 || limit > 500)) {
    throw new TokenSearchQueryError('"limit" must be an integer between 1 and 500.');
  }
  const offset = num('offset');
  if (offset !== undefined && offset < 0) {
    throw new TokenSearchQueryError('"offset" must be an integer of 0 or more.');
  }
  const usedRaw = params.get('used');
  if (usedRaw !== null && usedRaw !== 'true' && usedRaw !== 'false') {
    throw new TokenSearchQueryError(`"used" must be "true" or "false", got "${usedRaw}".`);
  }
  return {
    q: params.get('q') ?? undefined,
    tier: params.get('tier') ?? undefined,
    type: params.get('type') ?? undefined,
    family: params.get('family') ?? undefined,
    used: usedRaw === null ? undefined : usedRaw === 'true',
    limit,
    offset,
  };
}
