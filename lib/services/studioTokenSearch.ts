// Studio token search/filter: flatten the SSOT token tree into searchable
// entries (id, path, tier, type, value, description) and filter by query
// terms plus tier/type/family/used facets. Pure over (ssot, manifest) so
// the studio API and tests share one implementation.

import type { AtomManifest } from './atomManifest';
import { auditTokenUsage } from './tokenAudit';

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
  const terms = (query.q ?? '').toLowerCase().split(/\s+/).filter(Boolean);
  const matches = all.filter((entry) => {
    if (query.tier && entry.tier !== query.tier) return false;
    if (query.type && entry.type !== query.type) return false;
    if (query.family && entry.family !== query.family) return false;
    if (query.used !== undefined && entry.used !== query.used) return false;
    if (terms.length > 0) {
      const haystack = [entry.id, entry.path, entry.value, entry.name, entry.family, entry.description, entry.type]
        .filter(Boolean).join(' ').toLowerCase();
      if (!terms.every((term) => haystack.includes(term))) return false;
    }
    return true;
  });
  const facets = { tiers: {} as Record<string, number>, types: {} as Record<string, number>, families: {} as Record<string, number> };
  for (const entry of matches) {
    facets.tiers[entry.tier] = (facets.tiers[entry.tier] ?? 0) + 1;
    if (entry.type) facets.types[entry.type] = (facets.types[entry.type] ?? 0) + 1;
    if (entry.family) facets.families[entry.family] = (facets.families[entry.family] ?? 0) + 1;
  }
  const limit = Math.min(Math.max(query.limit ?? 50, 1), 500);
  const offset = Math.max(query.offset ?? 0, 0);
  return { total: matches.length, offset, limit, tokens: matches.slice(offset, offset + limit), facets };
}

export function parseTokenSearchQuery(params: URLSearchParams): TokenSearchQuery {
  const num = (key: string): number | undefined => {
    const raw = params.get(key);
    if (raw === null) return undefined;
    const value = Number.parseInt(raw, 10);
    return Number.isFinite(value) ? value : undefined;
  };
  const usedRaw = params.get('used');
  return {
    q: params.get('q') ?? undefined,
    tier: params.get('tier') ?? undefined,
    type: params.get('type') ?? undefined,
    family: params.get('family') ?? undefined,
    used: usedRaw === 'true' ? true : usedRaw === 'false' ? false : undefined,
    limit: num('limit'),
    offset: num('offset'),
  };
}
