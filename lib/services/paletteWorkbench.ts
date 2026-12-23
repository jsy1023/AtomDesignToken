// Token workbench logic for the local studio palette tab: usage audit
// (component bindings, theme references, status tokens), WCAG contrast
// badges, family-scale preview, slug generation and the token-edit
// undo/redo stack. Pure and browser-safe (no fs) so the studio SPA,
// the Next site and tests share one implementation.

import type {
  PaletteVariable,
  SemanticStatusToken,
  StudioComponentDefinition,
} from '../data/studioData';
import type { StudioTheme } from '../data/themeData';
import {
  generateColorPalette50to900,
  getContrastRatio,
  hexToRgb,
  hslToHex,
  rgbToHsl,
  type GeneratedPaletteStep,
} from './paletteGenerator';

export type PaletteUsageFilter = 'all' | 'used' | 'unused' | 'contrast';

export interface ComponentBindingSite {
  componentId: string;
  componentName: string;
  /** Studio variable id (or manifest variant id for API-sourced sites). */
  variableId: string;
  propertyKey: string;
  /** Type id when the binding comes from a type-specific override. */
  typeId?: string;
}

export interface ThemeReference {
  themeId: string;
  themeName: string;
  slot: string;
}

export interface ContrastBadge {
  reference: 'bgPrimary' | 'white' | 'textPrimary';
  referenceHex: string;
  ratio: number;
  pass: boolean;
}

export interface PaletteTokenAudit {
  tokenId: string;
  used: boolean;
  componentSites: ComponentBindingSite[];
  themeRefs: ThemeReference[];
  statusRefs: string[];
  /** Other palette tokens whose value aliases this token via var(). */
  aliasRefs: string[];
  /** Total places affected by deleting this token. */
  impactCount: number;
  contrast: ContrastBadge[];
  /**
   * Fails WCAG AA against every reference (bgPrimary, white and
   * textPrimary): it can be neither text on the background, nor a
   * background under white text, nor a background under body text.
   * Light tints and dark steps pass at least one reference and are
   * not flagged.
   */
  contrastWarning: boolean;
}

/** Normalize `#rgb` / `#rrggbb` to lowercase `#rrggbb`; null otherwise. */
export function normalizeHex(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  const match = trimmed.match(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/);
  if (!match) return null;
  const body = match[1].toLowerCase();
  return body.length === 3 ? `#${body.split('').map((c) => c + c).join('')}` : `#${body}`;
}

/**
 * Resolve a palette token to a concrete hex, following `var(--atom-…)`
 * alias chains through the palette list. Returns null for non-color
 * values (sizes, font stacks, unresolved aliases, cycles).
 */
export function resolvePaletteHex(
  palettes: PaletteVariable[],
  token: PaletteVariable
): string | null {
  const byId = new Map(palettes.map((p) => [p.id, p]));
  let current: PaletteVariable | undefined = token;
  const seen = new Set<string>();
  while (current && !seen.has(current.id)) {
    seen.add(current.id);
    const hex = normalizeHex(current.value);
    if (hex) return hex;
    const alias = current.value.trim().match(/^var\(\s*(--[a-zA-Z0-9-]+)\s*\)$/);
    if (!alias) return null;
    current = byId.get(alias[1]);
  }
  return null;
}

export function contrastBadges(
  hex: string,
  references: { bgPrimary: string; textPrimary: string }
): ContrastBadge[] {
  const refs: Array<{ reference: ContrastBadge['reference']; referenceHex: string }> = [
    { reference: 'bgPrimary', referenceHex: references.bgPrimary },
    { reference: 'white', referenceHex: '#ffffff' }, // atom-ignore: white WCAG contrast endpoint, not styling
    { reference: 'textPrimary', referenceHex: references.textPrimary },
  ];
  return refs.map(({ reference, referenceHex }) => {
    const ratio = getContrastRatio(hex, referenceHex);
    return { reference, referenceHex, ratio, pass: ratio >= 4.5 };
  });
}

export function collectComponentBindingSites(
  components: StudioComponentDefinition[],
  tokenId: string
): ComponentBindingSite[] {
  const sites: ComponentBindingSite[] = [];
  for (const component of components) {
    for (const variable of component.variables) {
      for (const [propertyKey, boundId] of Object.entries(variable.tokenBindings ?? {})) {
        if (boundId === tokenId) {
          sites.push({
            componentId: component.id,
            componentName: component.name,
            variableId: variable.id,
            propertyKey,
          });
        }
      }
      for (const [typeId, bindings] of Object.entries(variable.typeBindings ?? {})) {
        for (const [propertyKey, boundId] of Object.entries(bindings ?? {})) {
          if (boundId === tokenId) {
            sites.push({
              componentId: component.id,
              componentName: component.name,
              variableId: variable.id,
              propertyKey,
              typeId,
            });
          }
        }
      }
    }
  }
  return sites;
}

export function collectThemeReferences(themes: StudioTheme[], tokenId: string): ThemeReference[] {
  const refs: ThemeReference[] = [];
  for (const theme of themes) {
    for (const [slot, boundId] of Object.entries(theme.paletteBindings ?? {})) {
      if (boundId === tokenId) refs.push({ themeId: theme.id, themeName: theme.name, slot });
    }
  }
  return refs;
}

export interface PaletteAuditInput {
  palettes: PaletteVariable[];
  components: StudioComponentDefinition[];
  themes: StudioTheme[];
  statusTokens: SemanticStatusToken[];
  /** Hex references for contrast badges (active theme surfaces). */
  contrastReferences: { bgPrimary: string; textPrimary: string };
  /**
   * Extra usage from the local studio API (`/api/studio/tokens` +
   * `/api/studio/component-tokens`), keyed by token id. Merged with the
   * locally computed audit so manifest-only bindings still count.
   */
  remoteSites?: ReadonlyMap<string, ComponentBindingSite[]>;
  remoteUsedIds?: ReadonlySet<string>;
}

export function auditPaletteTokens(input: PaletteAuditInput): Map<string, PaletteTokenAudit> {
  const { palettes, components, themes, statusTokens, contrastReferences } = input;
  const audits = new Map<string, PaletteTokenAudit>();
  for (const token of palettes) {
    const localSites = collectComponentBindingSites(components, token.id);
    const remoteSites = input.remoteSites?.get(token.id) ?? [];
    const seenSite = new Set(
      localSites.map((s) => `${s.componentId}|${s.variableId}|${s.propertyKey}|${s.typeId ?? ''}`)
    );
    const componentSites = [
      ...localSites,
      ...remoteSites.filter(
        (s) => !seenSite.has(`${s.componentId}|${s.variableId}|${s.propertyKey}|${s.typeId ?? ''}`)
      ),
    ];
    const themeRefs = collectThemeReferences(themes, token.id);
    const statusRefs = statusTokens
      .filter(
        (st) =>
          st.paletteId === token.id || st.hoverPaletteId === token.id || st.subtlePaletteId === token.id
      )
      .map((st) => st.id);
    const statusIds = new Set(statusTokens.map((st) => st.id));
    const aliasRefs = palettes
      .filter(
        (p) =>
          p.id !== token.id && !statusIds.has(p.id) && p.value.trim() === `var(${token.id})`
      )
      .map((p) => p.id);
    const hex = token.category === 'color' ? resolvePaletteHex(palettes, token) : null;
    const contrast = hex ? contrastBadges(hex, contrastReferences) : [];
    const impactCount =
      componentSites.length + themeRefs.length + statusRefs.length + aliasRefs.length;
    audits.set(token.id, {
      tokenId: token.id,
      used: impactCount > 0 || (input.remoteUsedIds?.has(token.id) ?? false),
      componentSites,
      themeRefs,
      statusRefs,
      aliasRefs,
      impactCount,
      contrast,
      contrastWarning: contrast.length > 0 && contrast.every((badge) => !badge.pass),
    });
  }
  return audits;
}

export function matchesUsageFilter(
  audit: PaletteTokenAudit | undefined,
  filter: PaletteUsageFilter
): boolean {
  if (filter === 'all') return true;
  if (!audit) return filter === 'unused';
  if (filter === 'used') return audit.used;
  if (filter === 'unused') return !audit.used;
  return audit.contrastWarning;
}

/**
 * `--atom-palette-…` slug from a display name ("Brand Cyan 500" ->
 * `--atom-palette-brand-cyan-500`). Returns '' when the name has no
 * slug-able characters so the caller keeps manual entry.
 */
export function slugifyPaletteTokenId(name: string): string {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug ? `--atom-palette-${slug}` : '';
}

export function isDuplicatePaletteId(palettes: PaletteVariable[], id: string): boolean {
  const clean = id.trim();
  if (!clean) return false;
  const normalized = clean.startsWith('--') ? clean : `--atom-${clean}`;
  return palettes.some((p) => p.id === normalized);
}

/** Shift a hex color's HSL lightness by percentage points (clamped). */
export function shiftHexLightness(hex: string, deltaPoints: number): string {
  const normalized = normalizeHex(hex);
  if (!normalized) return hex;
  if (deltaPoints === 0) return normalized;
  const rgb = hexToRgb(normalized);
  if (!rgb) return hex;
  const { h, s, l } = rgbToHsl(rgb.r, rgb.g, rgb.b);
  return hslToHex(h, s, Math.max(2, Math.min(98, l + deltaPoints)));
}

/**
 * Preview a regenerated 50–900 family from a base (500) color, with an
 * optional lightness shift from the inspector slider. Nothing is
 * applied until the caller commits the returned steps.
 */
export function previewFamilyScale(
  family: string,
  baseHex: string,
  lightnessShift = 0
): GeneratedPaletteStep[] {
  const base = shiftHexLightness(baseHex, lightnessShift);
  return generateColorPalette50to900(base, family, 500).steps;
}

// ---------------------------------------------------------------------------
// Token-edit undo/redo stack (palette variables only)
// ---------------------------------------------------------------------------

export interface PaletteHistoryState {
  past: PaletteVariable[][];
  future: PaletteVariable[][];
}

export const PALETTE_HISTORY_LIMIT = 50;

export function emptyPaletteHistory(): PaletteHistoryState {
  return { past: [], future: [] };
}

/** Record the pre-edit snapshot; a fresh edit clears the redo stack. */
export function pushPaletteHistory(
  state: PaletteHistoryState,
  snapshot: PaletteVariable[]
): PaletteHistoryState {
  return {
    past: [...state.past.slice(-(PALETTE_HISTORY_LIMIT - 1)), snapshot],
    future: [],
  };
}

export function undoPaletteHistory(
  state: PaletteHistoryState,
  current: PaletteVariable[]
): { state: PaletteHistoryState; variables: PaletteVariable[] } | null {
  const previous = state.past[state.past.length - 1];
  if (!previous) return null;
  return {
    state: { past: state.past.slice(0, -1), future: [current, ...state.future] },
    variables: previous,
  };
}

export function redoPaletteHistory(
  state: PaletteHistoryState,
  current: PaletteVariable[]
): { state: PaletteHistoryState; variables: PaletteVariable[] } | null {
  const next = state.future[0];
  if (!next) return null;
  return {
    state: {
      past: [...state.past.slice(-(PALETTE_HISTORY_LIMIT - 1)), current],
      future: state.future.slice(1),
    },
    variables: next,
  };
}

interface ShortcutEventLike {
  key: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
}

export function isUndoShortcut(event: ShortcutEventLike): boolean {
  return (
    (event.ctrlKey || event.metaKey) === true &&
    !event.altKey &&
    !event.shiftKey &&
    event.key.toLowerCase() === 'z'
  );
}

export function isRedoShortcut(event: ShortcutEventLike): boolean {
  if (!(event.ctrlKey || event.metaKey) || event.altKey) return false;
  const key = event.key.toLowerCase();
  return (event.shiftKey === true && key === 'z') || key === 'y';
}
