// Per-component token usage: invert manifest `tokenBindings`
// (variant -> property -> token id) into token -> where-used rows, joined
// with the resolved SSOT value of each token. Pure over
// (manifest, resolvedValues) so the generated docs, the local studio API
// and tests share one implementation and cannot drift apart.

import type { AtomManifest } from './atomManifest';

export interface TokenUsageSite {
  /** Manifest variant (variable) id, e.g. `primary`. */
  variant: string;
  /** Binding property key, e.g. `background`, `paddingX`. */
  property: string;
}

export interface ComponentTokenUsageEntry {
  /** CSS variable id, e.g. --atom-color-primary */
  token: string;
  /** Resolved SSOT value (aliases followed); null when unresolvable. */
  value: string | null;
  /** Every variant · property site binding this token in the component. */
  usages: TokenUsageSite[];
}

export interface ComponentTokenUsage {
  id: string;
  name: string;
  sourcePath: string | null;
  /** Unique tokens bound by this component. */
  tokenCount: number;
  /** Total variant · property bindings (a token may bind several sites). */
  bindingCount: number;
  tokens: ComponentTokenUsageEntry[];
}

export type ResolvedTokenValues =
  | ReadonlyMap<string, string | null>
  | Readonly<Record<string, string | null | undefined>>;

function lookup(values: ResolvedTokenValues, token: string): string | null {
  const value =
    values instanceof Map
      ? values.get(token)
      : (values as Readonly<Record<string, string | null | undefined>>)[token];
  return value ?? null;
}

const byText = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

export function buildComponentTokenUsage(
  manifest: AtomManifest,
  values: ResolvedTokenValues,
): ComponentTokenUsage[] {
  return [...manifest.components]
    .sort((a, b) => byText(a.id, b.id))
    .map((component) => {
      const byToken = new Map<string, TokenUsageSite[]>();
      let bindingCount = 0;
      for (const [variant, bindings] of Object.entries(component.tokenBindings ?? {})) {
        for (const [property, token] of Object.entries(bindings ?? {})) {
          if (!token) continue;
          bindingCount += 1;
          const sites = byToken.get(token) ?? [];
          sites.push({ variant, property });
          byToken.set(token, sites);
        }
      }
      // A tokenRefs entry with no binding site would otherwise be hidden;
      // surface it with no usages so the gap is visible, not silent.
      for (const token of component.tokenRefs ?? []) {
        if (!byToken.has(token)) byToken.set(token, []);
      }
      const tokens = [...byToken.entries()]
        .sort(([a], [b]) => byText(a, b))
        .map(([token, usages]) => ({
          token,
          value: lookup(values, token),
          usages: usages.sort(
            (a, b) => byText(a.variant, b.variant) || byText(a.property, b.property),
          ),
        }));
      return {
        id: component.id,
        name: component.name,
        sourcePath: component.sourcePath,
        tokenCount: tokens.length,
        bindingCount,
        tokens,
      };
    });
}

function cell(text: string): string {
  return text.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
}

export function renderComponentTokenUsageMarkdown(
  manifest: AtomManifest,
  values: ResolvedTokenValues,
): string {
  const components = buildComponentTokenUsage(manifest, values);
  const bindingTotal = components.reduce((sum, c) => sum + c.bindingCount, 0);
  const unresolved = components.reduce(
    (sum, c) => sum + c.tokens.filter((t) => t.value === null).length,
    0,
  );
  const lines = [
    '# Component Token Usage (컴포넌트별 토큰 사용)',
    '',
    '<!-- Generated from atom.manifest.json tokenBindings + tokens/tokens.json resolved values by lib/services/componentTokenUsage.ts. Do not edit by hand. -->',
    '',
    'Each row is one token bound by the component: its name, its resolved',
    'SSOT value, and where it is used (`variant · property` binding sites',
    'from the manifest). The same data is served by the local studio at',
    '`GET /api/studio/component-tokens` and shown in the component detail.',
    '',
    `Registered components: **${components.length}** · bindings: **${bindingTotal}**` +
      (unresolved ? ` · unresolved values: **${unresolved}**` : ''),
    '',
  ];
  for (const component of components) {
    lines.push(
      `## \`${component.id}\` ${cell(component.name)}`,
      '',
      `Source: ${component.sourcePath ? `\`${component.sourcePath}\`` : '—'} · ` +
        `tokens: **${component.tokenCount}** · bindings: **${component.bindingCount}**`,
      '',
    );
    if (component.tokens.length === 0) {
      lines.push('No token bindings registered.', '');
      continue;
    }
    lines.push('| Token | Value | Where used (variant · property) |', '|---|---|---|');
    for (const entry of component.tokens) {
      const where = entry.usages.length
        ? entry.usages.map((u) => `\`${u.variant} · ${u.property}\``).join(', ')
        : '— (tokenRefs only, no binding site)';
      lines.push(
        `| \`${entry.token}\` | ${entry.value === null ? '—' : `\`${cell(entry.value)}\``} | ${where} |`,
      );
    }
    lines.push('');
  }
  return lines.join('\n');
}
