import { atomTokens, SemanticStatusGroupNode, TokenLeaf } from '../tokens';

export * from '../tokens';

export type TokenCategory = 'color' | 'typography' | 'radius' | 'spacing' | 'shadow' | 'layout';

export interface BrandPreset {
  id: string;
  name: string;
  brandColor: string;
  radius: string;
  description: string;
}

export type TokenTier = 'palette' | 'semantic';

export interface ColorToken {
  name: string;
  variable: string;
  /** Resolved concrete value (hex), never a var()/reference. */
  value: string;
  description: string;
  category: 'brand' | 'surface' | 'text' | 'border' | 'status' | 'palette';
  /** Tier 1 palette primitive vs Tier 2 semantic role. */
  tier: TokenTier;
  /** Source reference this token resolves from, e.g. palette.color.blue.500. */
  reference?: string;
  /** Palette family (blue, gray, ...) for Tier 1 tokens. */
  family?: string;
}

export interface TypographyToken {
  name: string;
  variable: string;
  fontSize: string;
  lineHeight: string;
  weight: string;
  sample: string;
}

export interface RadiusToken {
  name: string;
  variable: string;
  value: string;
  description: string;
}

export interface SpacingToken {
  name: string;
  variable: string;
  value: string;
  px: number;
}

export interface ShadowToken {
  name: string;
  variable: string;
  value: string;
  description: string;
}

export interface LayoutToken {
  name: string;
  variable: string;
  value: string;
  description: string;
  type: 'container' | 'gutter' | 'gap' | 'breakpoint';
}

const BRAND_THEME_IDS = ['ocean-blue', 'warm-orange', 'violet-tech', 'emerald-eco'];

export const BRAND_PRESETS: BrandPreset[] = (() => {
  const allThemes = atomTokens.theme.toStudioThemes();
  const picked = BRAND_THEME_IDS.map((id) => allThemes.find((t) => t.id === id)).filter(
    (t): t is NonNullable<typeof t> => Boolean(t)
  );
  const source = picked.length > 0 ? picked : allThemes.slice(0, 4);
  return source.map((t) => ({
    id: t.id,
    name: t.name,
    brandColor: t.brandColor,
    radius: t.borderRadius,
    description: t.description,
  }));
})();

function toSemanticColorEntry(
  leaf: TokenLeaf<string> | undefined,
  category: ColorToken['category'],
  fallbackName: string,
  fallbackVar: string
): ColorToken | null {
  if (!leaf) return null;
  return {
    name: leaf.name || fallbackName,
    variable: leaf.variable || fallbackVar,
    value: atomTokens.resolve(leaf.$value),
    description: leaf.$description || '',
    category,
    tier: 'semantic',
    reference: leaf.$value.startsWith('{') ? leaf.$value.slice(1, -1) : undefined,
  };
}

function appendStatusTriplet(
  list: ColorToken[],
  node: SemanticStatusGroupNode | undefined,
  category: ColorToken['category'],
  labels: { base: string; hover: string; subtle: string }
): void {
  if (!node) return;
  const base = toSemanticColorEntry(node, category, labels.base, node.variable);
  const hover = toSemanticColorEntry(node.hover, category, labels.hover, `${node.variable}-hover`);
  const subtle = toSemanticColorEntry(node.subtle, category, labels.subtle, `${node.variable}-subtle`);
  if (base) list.push(base);
  if (hover) list.push(hover);
  if (subtle) list.push(subtle);
}

export const BASE_COLOR_TOKENS: ColorToken[] = (() => {
  const sem = atomTokens.theme.raw.semantic;
  const list: ColorToken[] = [];

  appendStatusTriplet(list, sem.primary, 'brand', {
    base: 'Primary Accent',
    hover: 'Primary Hover',
    subtle: 'Primary Subtle / Light',
  });

  appendStatusTriplet(list, sem.secondary, 'brand', {
    base: 'Secondary',
    hover: 'Secondary Hover',
    subtle: 'Secondary Subtle / Light',
  });

  const appendGroup = (
    group: Record<string, TokenLeaf<string>> | undefined,
    category: ColorToken['category'],
    prefix: string
  ) => {
    if (!group) return;
    for (const [k, leaf] of Object.entries(group)) {
      const entry = toSemanticColorEntry(leaf, category, `${prefix} ${k}`, `--atom-${category}-${k}`);
      if (entry) list.push(entry);
    }
  };

  appendGroup(sem.surface, 'surface', 'Background');
  appendGroup(sem.text, 'text', 'Text');
  appendGroup(sem.border, 'border', 'Border');

  appendStatusTriplet(list, sem.success, 'status', {
    base: 'Status Success',
    hover: 'Status Success Hover',
    subtle: 'Status Success Subtle',
  });
  appendStatusTriplet(list, sem.danger, 'status', {
    base: 'Status Danger / Destructive',
    hover: 'Status Danger Hover',
    subtle: 'Status Danger Subtle',
  });
  appendStatusTriplet(list, sem.warning, 'status', {
    base: 'Status Warning',
    hover: 'Status Warning Hover',
    subtle: 'Status Warning Subtle',
  });

  if (sem.success) {
    list.push({
      name: 'Legacy Status Success',
      variable: '--atom-status-success',
      value: atomTokens.resolve(sem.success.$value),
      description: '기존 호환용 상태 토큰 (Success)',
      category: 'status',
      tier: 'semantic',
      reference: `var(${sem.success.variable})`,
    });
  }
  if (sem.danger) {
    list.push({
      name: 'Legacy Status Danger',
      variable: '--atom-status-danger',
      value: atomTokens.resolve(sem.danger.$value),
      description: '기존 호환용 상태 토큰 (Danger)',
      category: 'status',
      tier: 'semantic',
      reference: `var(${sem.danger.variable})`,
    });
  }
  if (sem.warning) {
    list.push({
      name: 'Legacy Status Warning',
      variable: '--atom-status-warning',
      value: atomTokens.resolve(sem.warning.$value),
      description: '기존 호환용 상태 토큰 (Warning)',
      category: 'status',
      tier: 'semantic',
      reference: `var(${sem.warning.variable})`,
    });
  }

  return list;
})();

/** Tier 1 palette primitives (blue.500, gray.900, white, ...). */
export const PALETTE_COLOR_TOKENS: ColorToken[] = Object.entries(
  atomTokens.palette.raw.color || {}
).flatMap(([family, scale]) =>
  Object.entries(scale).map(([step, leaf]) => ({
    name: leaf.name || `${family} ${step}`,
    variable: leaf.variable || `--atom-palette-${family}-${step}`,
    value: atomTokens.resolve(leaf.$value),
    description: leaf.$description || '',
    category: 'palette' as const,
    tier: 'palette' as const,
    reference: `palette.color.${family}.${step}`,
    family,
  }))
);

/** Every displayable color token: Tier 2 semantic first, then Tier 1 palette. */
export const ALL_COLOR_TOKENS: ColorToken[] = [...BASE_COLOR_TOKENS, ...PALETTE_COLOR_TOKENS];

function formatFontSizeLabel(rawOrRef: string, presetLabel?: string): string {
  const resolved = atomTokens.resolve(rawOrRef);
  if (presetLabel && presetLabel.startsWith(resolved)) {
    return presetLabel;
  }
  const pxMatch = resolved.match(/^(\d+(?:\.\d+)?)px$/);
  if (pxMatch) {
    const px = Number(pxMatch[1]);
    const rem = Number((px / 16).toFixed(4));
    return `${resolved} (${rem}rem)`;
  }
  return presetLabel || resolved;
}

export const TYPOGRAPHY_TOKENS: TypographyToken[] = Object.entries(
  atomTokens.palette.raw.typography?.scale || {}
).map(([key, node]) => ({
  name: node.name || key,
  variable: node.variable || `--atom-font-${key}`,
  fontSize: formatFontSizeLabel(node.$value.fontSize, node.fontSizeLabel),
  lineHeight: node.$value.lineHeight,
  weight: node.weightLabel || atomTokens.resolve(node.$value.fontWeight),
  sample: node.sample,
}));

export const RADIUS_TOKENS: RadiusToken[] = Object.entries(atomTokens.palette.raw.radius || {}).map(
  ([key, leaf]) => ({
    name: leaf.name || key,
    variable: leaf.variable || `--atom-radius-${key}`,
    value: leaf.$value,
    description: leaf.$description || '',
  })
).sort((a, b) => (parseFloat(a.value) || 0) - (parseFloat(b.value) || 0));

export const SPACING_TOKENS: SpacingToken[] = Object.entries(atomTokens.palette.raw.spacing || {}).map(
  ([key, leaf]) => {
    const pxMatch = leaf.$value.match(/^(\d+(?:\.\d+)?)px$/);
    return {
      name: leaf.name || `Space ${key}`,
      variable: leaf.variable || `--atom-space-${key}`,
      value: leaf.$value,
      px: leaf.px ?? (pxMatch ? Number(pxMatch[1]) : 0),
    };
  }
).sort((a, b) => a.px - b.px);

export const SHADOW_TOKENS: ShadowToken[] = Object.entries(atomTokens.palette.raw.shadow || {}).map(
  ([key, leaf]) => ({
    name: leaf.name || key,
    variable: leaf.variable || `--atom-shadow-${key}`,
    value: leaf.$value,
    description: leaf.$description || '',
  })
);

export const LAYOUT_TOKENS: LayoutToken[] = (() => {
  const layout = atomTokens.palette.raw.layout;
  const list: LayoutToken[] = [];
  const pushGroup = (group: Record<string, TokenLeaf<string>> | undefined, type: LayoutToken['type']) => {
    if (!group) return;
    for (const [key, leaf] of Object.entries(group)) {
      list.push({
        name: leaf.name || key,
        variable: leaf.variable || `--atom-layout-${key}`,
        value: leaf.$value,
        description: leaf.$description || '',
        type,
      });
    }
  };
  pushGroup(layout?.container, 'container');
  pushGroup(layout?.gutter, 'gutter');
  pushGroup(layout?.gap, 'gap');
  // Breakpoints live beside layout in the palette tree when present.
  const breakpoint = (
    atomTokens.palette.raw as unknown as {
      breakpoint?: Record<string, TokenLeaf<string>>;
    }
  ).breakpoint;
  pushGroup(breakpoint, 'breakpoint');
  return list;
})();
