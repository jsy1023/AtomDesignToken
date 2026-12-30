import { ATOM_VERSION } from '../version';
import {
  PaletteVariable,
  StudioComponentDefinition,
  SemanticStatusToken,
  INITIAL_SEMANTIC_STATUS_TOKENS,
  getComponentTypes,
  resolveTypeSpec,
  resolveVariableRole,
  SEMANTIC_VARIABLE_DICTIONARY,
} from '../data/studioData';
import type { StudioTheme } from '../data/themeData';
import { semanticSolidFill } from './semanticSolidFill';
import {
  assertCssIdent,
  assertCssVariableName,
  assertSafeCdnUrl,
  assertSafeCssCommentText,
  assertSafeCssValue,
  visualTraitCssValue,
  type CssSafetyContext,
} from './cssValueSafety';

// The Code Export workspace presents this output as css/atom-ui.css for
// copying, and the save path writes the custom-styles block. Registry
// strings come from a project's tokens.json, so validate every
// interpolated value with the same rules the token compiler applies on
// save; otherwise a cloned project could smuggle arbitrary CSS rules
// into the copyable export that save would have refused.
const EXPORT_CTX: CssSafetyContext = {
  source: 'the studio registry',
  action: 'exported',
};

function validateComponentCssInputs(components: StudioComponentDefinition[]): void {
  components.forEach((comp) => {
    assertCssIdent(comp.id, 'component id', undefined, EXPORT_CTX);
    (comp.variables || []).forEach((v) => {
      assertCssIdent(v.id, 'component variable id', undefined, EXPORT_CTX);
      Object.entries(v.tokenBindings || {}).forEach(([propKey, paletteId]) => {
        assertCssIdent(propKey, 'component token prop', undefined, EXPORT_CTX);
        if (paletteId) assertCssVariableName(paletteId, EXPORT_CTX);
      });
      Object.entries(v.typeBindings || {}).forEach(([typeId, bindings]) => {
        assertCssIdent(typeId, 'component type id', undefined, EXPORT_CTX);
        Object.values(bindings || {}).forEach((paletteId) => {
          if (paletteId) assertCssVariableName(paletteId, EXPORT_CTX);
        });
      });
    });
    (comp.types || []).forEach((tp) => {
      assertCssIdent(tp.id, 'component type id', undefined, EXPORT_CTX);
      for (const kind of ['borderRadius', 'shadow'] as const) {
        const trait = tp.visualTraits?.[kind];
        if (!trait) continue;
        assertSafeCssValue(trait, `${comp.id} type ${tp.id} ${kind}`, EXPORT_CTX);
        if (visualTraitCssValue(kind, trait) === null) {
          throw new Error(
            `Invalid visualTraits ${kind} ${JSON.stringify(trait)} for ${comp.id} type ${tp.id}: ` +
              `expected a token scale name, a --variable name, var()/calc(), or a raw CSS value; ` +
              `emitting it verbatim would produce an invalid declaration browsers silently drop. ` +
              `Fix the value in the studio registry; nothing was exported.`
          );
        }
      }
    });
  });
}
import {
  AtomTokenSystem,
  UNIFIED_TOKENS_DOCUMENT,
  UnifiedTokensDocument,
} from '../tokens';

export const STUDIO_CUSTOM_STYLES_START = '/* === Studio Registered Component Styles Start === */';
export const STUDIO_CUSTOM_STYLES_END = '/* === Studio Registered Component Styles End === */';

const BUILTIN_CSS_HANDLED_IDS = new Set([
  'button',
  'badge',
  'card',
  'input',
  'navbar',
  'sidebar',
  'alert',
  'tree',
]);

export function exportStudioToTokensJson(
  palette: PaletteVariable[],
  components: StudioComponentDefinition[],
  statusTokens: SemanticStatusToken[] = INITIAL_SEMANTIC_STATUS_TOKENS,
  options?: {
    activeThemeId?: string;
    themes?: StudioTheme[];
    brand?: { name: string; slogan?: string; logoUrl?: string | null; logoHeight?: number };
    baseDocument?: UnifiedTokensDocument;
    version?: string;
    updatedAt?: string;
    excludedComponentIds?: string[];
  }
): string {
  const baseDocument = options?.baseDocument || UNIFIED_TOKENS_DOCUMENT;
  const system = AtomTokenSystem.fromStudioRegistry(
    {
      version: options?.version || baseDocument.version || ATOM_VERSION,
      updatedAt: options?.updatedAt || new Date().toISOString(),
      activeThemeId:
        options?.activeThemeId || baseDocument.theme?.activeThemeId || 'ocean-blue',
      ...(options?.brand ? { brand: options.brand } : {}),
      statusTokens,
      paletteVariables: palette,
      components,
      ...(options?.themes ? { themes: options.themes } : {}),
      ...(options?.excludedComponentIds !== undefined
        ? { excludedComponentIds: options.excludedComponentIds }
        : {}),
    },
    {
      themes: options?.themes,
      baseDocument,
    }
  );

  return `${system.toJson(true)}\n`;
}

export function exportStudioToCSS(
  palette: PaletteVariable[],
  components: StudioComponentDefinition[],
  statusTokens: SemanticStatusToken[] = INITIAL_SEMANTIC_STATUS_TOKENS,
  basePalette = UNIFIED_TOKENS_DOCUMENT.palette,
  activeTheme?: StudioTheme
): string {
  palette.forEach((p) => {
    assertCssVariableName(p.id, EXPORT_CTX);
    assertSafeCssValue(p.value, p.id, EXPORT_CTX);
    assertSafeCssCommentText(p.name, 'token name', EXPORT_CTX);
    if (p.cdnUrl && p.cdnUrl.trim()) assertSafeCdnUrl(p.cdnUrl.trim(), EXPORT_CTX);
  });
  statusTokens.forEach((st) => {
    assertCssVariableName(st.id, EXPORT_CTX);
    assertCssVariableName(st.paletteId, EXPORT_CTX);
    if (st.hoverPaletteId) assertCssVariableName(st.hoverPaletteId, EXPORT_CTX);
    if (st.subtlePaletteId) assertCssVariableName(st.subtlePaletteId, EXPORT_CTX);
    assertSafeCssCommentText(st.name, 'status token name', EXPORT_CTX);
  });
  validateComponentCssInputs(components);
  if (activeTheme?.componentTypes) {
    Object.values(activeTheme.componentTypes).forEach((typeId) => {
      if (typeId) assertCssIdent(typeId, 'theme default type id', undefined, EXPORT_CTX);
    });
  }
  // Collect unique Webfont CDN URLs before :root (CSS @import rules must precede style rules)
  const cdnUrls = new Set<string>();
  palette.forEach((p) => {
    if (p.cdnUrl && p.cdnUrl.trim()) {
      cdnUrls.add(p.cdnUrl.trim());
    } else if (p.id === '--atom-font-sans' && p.value.includes('Spoqa Han Sans Neo')) {
      cdnUrls.add('https://spoqa.github.io/spoqa-han-sans/css/SpoqaHanSansNeo.css');
    }
  });
  const importBlock = Array.from(cdnUrls)
    .map((url) => `@import url("${url}");`)
    .join('\n');

  let css = `${importBlock ? `${importBlock}\n\n` : ''}/**\n * AtomDesignToken Studio Variables & Components CSS\n * Auto-generated by AtomDesignToken Studio from tokens/tokens.json\n */\n\n:root {\n  /* === 1. Global Palette Tokens === */\n`;

  const emittedVars = new Set<string>();

  // Base palette groups (shadow/layout/motion/breakpoint) interpolate
  // variable, $value and name the same way.
  const baseGroups: unknown[] = [
    basePalette?.shadow,
    basePalette?.layout?.container,
    basePalette?.layout?.gutter,
    basePalette?.layout?.gap,
    basePalette?.motion?.duration,
    basePalette?.motion?.easing,
    basePalette?.breakpoint,
  ];
  baseGroups.forEach((grp) => {
    if (!grp || typeof grp !== 'object') return;
    Object.values(grp as Record<string, { variable?: string; $value?: unknown; name?: string }>).forEach((entry) => {
      if (!entry?.variable) return;
      assertCssVariableName(entry.variable, EXPORT_CTX);
      assertSafeCssValue(String(entry.$value ?? ''), entry.variable, EXPORT_CTX);
      if (entry.name) assertSafeCssCommentText(entry.name, 'token name', EXPORT_CTX);
    });
  });

  // Palette variables
  palette.forEach((p) => {
    emittedVars.add(p.id);
    css += `  ${p.id}: ${p.value}; /* ${p.name} */\n`;
  });

  // Shadow & Layout variables from Palette layer
  if (basePalette?.shadow) {
    Object.values(basePalette.shadow).forEach((s) => {
      if (s.variable && !emittedVars.has(s.variable)) {
        emittedVars.add(s.variable);
        css += `  ${s.variable}: ${s.$value}; /* ${s.name || s.variable} */\n`;
      }
    });
  }
  if (basePalette?.layout) {
    for (const grp of [basePalette.layout.container, basePalette.layout.gutter, basePalette.layout.gap]) {
      if (!grp) continue;
      Object.values(grp).forEach((l) => {
        if (l.variable && !emittedVars.has(l.variable)) {
          emittedVars.add(l.variable);
          css += `  ${l.variable}: ${l.$value}; /* ${l.name || l.variable} */\n`;
        }
      });
    }
  }
  if (basePalette?.motion) {
    for (const grp of [basePalette.motion.duration, basePalette.motion.easing]) {
      if (!grp) continue;
      Object.values(grp).forEach((m) => {
        if (m.variable && !emittedVars.has(m.variable)) {
          emittedVars.add(m.variable);
          css += `  ${m.variable}: ${m.$value}; /* ${m.name || m.variable} */\n`;
        }
      });
    }
  }
  if (basePalette?.breakpoint) {
    Object.values(basePalette.breakpoint).forEach((b) => {
      if (b.variable && !emittedVars.has(b.variable)) {
        emittedVars.add(b.variable);
        css += `  ${b.variable}: ${b.$value}; /* ${b.name || b.variable} */\n`;
      }
    });
  }

  // 2. Semantic System State Tokens
  css += `\n  /* === 2. Semantic System State Tokens (상태 토큰) === */\n`;
  statusTokens.forEach((st) => {
    css += `  ${st.id}: var(${st.paletteId}); /* ${st.name} */\n`;
    if (st.hoverPaletteId) {
      css += `  ${st.id}-hover: var(${st.hoverPaletteId});\n`;
    }
    if (st.subtlePaletteId) {
      css += `  ${st.id}-subtle: var(${st.subtlePaletteId});\n`;
    }
  });

  // 3. Universal Semantic Aliases (Full system cascade)
  css += `\n  /* === 3. Universal Semantic Aliases (상태 토큰 전역 바인딩) === */\n`;
  css += `  --atom-primary: var(--atom-color-primary);\n`;
  css += `  --atom-primary-hover: var(--atom-color-primary-hover);\n`;
  css += `  --atom-primary-light: var(--atom-color-primary-subtle);\n`;
  css += `  --atom-secondary: var(--atom-color-secondary);\n`;
  css += `  --atom-secondary-hover: var(--atom-color-secondary-hover);\n`;
  css += `  --atom-secondary-light: var(--atom-color-secondary-subtle);\n`;
  css += `  --atom-success: var(--atom-color-success);\n`;
  css += `  --atom-success-hover: var(--atom-color-success-hover);\n`;
  css += `  --atom-success-light: var(--atom-color-success-subtle);\n`;
  css += `  --atom-destructive: var(--atom-color-danger);\n`;
  css += `  --atom-destructive-hover: var(--atom-color-danger-hover);\n`;
  css += `  --atom-destructive-light: var(--atom-color-danger-subtle);\n`;
  css += `  --atom-warning: var(--atom-color-warning);\n`;
  css += `  --atom-warning-hover: var(--atom-color-warning-hover);\n`;
  css += `  --atom-warning-light: var(--atom-color-warning-subtle);\n`;
  css += `  --atom-status-success: var(--atom-color-success);\n`;
  css += `  --atom-status-danger: var(--atom-color-danger);\n`;
  css += `  --atom-info: var(--atom-color-info);\n`;
  css += `  --atom-info-hover: var(--atom-color-info-hover);\n`;
  css += `  --atom-info-light: var(--atom-color-info-subtle);\n`;
  css += `  --atom-status-warning: var(--atom-color-warning);\n`;
  css += `  --atom-status-info: var(--atom-color-info);\n`;
  css += `  --accent-primary: var(--atom-color-primary);\n`;
  css += `  --accent-primary-hover: var(--atom-color-primary-hover);\n`;
  css += `  --font-sans: var(--atom-font-sans, 'Spoqa Han Sans Neo', -apple-system, BlinkMacSystemFont, sans-serif);\n`;
  css += `  --font-mono: var(--atom-font-mono, 'JetBrains Mono', monospace);\n`;

  css += `}\n\nbody {\n  font-family: var(--atom-font-sans, var(--font-sans));\n}\n\n/* === Universal Interaction Status Attributes (Code-Connected Status System) === */\n`;
  css += `[data-status="hover"], .atom-status--hover { filter: brightness(0.95); box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12); cursor: pointer; }\n`;
  css += `[data-status="active"], .atom-status--active { transform: scale(0.97); filter: brightness(0.9); }\n`;
  css += `[data-status="focus"], .atom-status--focus { outline: 2px solid var(--accent-primary, var(--atom-color-primary)); outline-offset: 2px; }\n`;
  css += `[data-status="disabled"], .atom-status--disabled, :disabled { opacity: 0.45 !important; cursor: not-allowed !important; pointer-events: none !important; }\n`;
  css += `[data-status="loading"], .atom-status--loading { opacity: 0.85 !important; cursor: wait !important; pointer-events: none !important; }\n\n`;
  css += `/* === 4. Component Variable Token Scopes & Direct Visual Selectors === */\n`;

  // Component Scoped CSS Variables & Direct Visual Selectors
  components.forEach((comp) => {
    comp.variables.forEach((v) => {
      // 1. Declare Scoped Token Variables
      css += `[data-component="${comp.id}"][data-variable="${v.id}"],\n.atom-${comp.id}--${v.id} {\n`;
      Object.entries(v.tokenBindings).forEach(([propKey, paletteId]) => {
        const cssVarName = `--atom-${comp.id}-${v.id}-${propKey}`;
        css += `  ${cssVarName}: var(${paletteId});\n`;
      });
      css += `}\n\n`;

      // 2. Concrete UI Component Selector Rules for 100% Direct Code Reflection
      if (comp.id === 'button') {
        css += `.atom-btn.atom-button--${v.id},\n.atom-btn[data-variable="${v.id}"],\n[data-component="button"][data-variable="${v.id}"] {\n`;
        if (v.tokenBindings.background) css += `  background-color: var(--atom-${comp.id}-${v.id}-background);\n`;
        if (v.tokenBindings.textColor) css += `  color: var(--atom-${comp.id}-${v.id}-textColor);\n`;
        if (v.tokenBindings.borderColor) css += `  border-color: var(--atom-${comp.id}-${v.id}-borderColor);\n`;
        if (v.tokenBindings.borderRadius) css += `  border-radius: var(--atom-${comp.id}-${v.id}-borderRadius);\n`;
        if (v.tokenBindings.paddingX || v.tokenBindings.paddingY) {
          const py = v.tokenBindings.paddingY ? `var(--atom-${comp.id}-${v.id}-paddingY)` : '8px';
          const px = v.tokenBindings.paddingX ? `var(--atom-${comp.id}-${v.id}-paddingX)` : '16px';
          css += `  padding: ${py} ${px};\n`;
        }
        css += `}\n`;
        if (v.tokenBindings.hoverBackground) {
          css += `@media (hover: hover) and (pointer: fine) {\n.atom-btn.atom-button--${v.id}:hover:not(:disabled),\n.atom-btn[data-variable="${v.id}"]:hover:not(:disabled),\n[data-component="button"][data-variable="${v.id}"]:hover:not(:disabled) {\n`;
          css += `  background-color: var(--atom-${comp.id}-${v.id}-hoverBackground);\n`;
          css += `}\n}\n\n`;
        }
      } else if (comp.id === 'badge') {
        css += `.atom-badge.atom-badge--${v.id},\n.atom-badge[data-variable="${v.id}"],\n[data-component="badge"][data-variable="${v.id}"] {\n`;
        if (v.tokenBindings.background) css += `  background-color: var(--atom-${comp.id}-${v.id}-background);\n`;
        if (v.tokenBindings.textColor) css += `  color: var(--atom-${comp.id}-${v.id}-textColor);\n`;
        if (v.tokenBindings.borderColor) css += `  border-color: var(--atom-${comp.id}-${v.id}-borderColor);\n`;
        if (v.tokenBindings.borderRadius) css += `  border-radius: var(--atom-${comp.id}-${v.id}-borderRadius);\n`;
        if (v.tokenBindings.paddingX || v.tokenBindings.paddingY) {
          const py = v.tokenBindings.paddingY ? `var(--atom-${comp.id}-${v.id}-paddingY)` : '2px';
          const px = v.tokenBindings.paddingX ? `var(--atom-${comp.id}-${v.id}-paddingX)` : '8px';
          css += `  padding: ${py} ${px};\n`;
        }
        css += `}\n\n`;
      } else if (comp.id === 'card') {
        css += `.atom-card.atom-card--${v.id},\n.atom-card[data-variable="${v.id}"],\n[data-component="card"][data-variable="${v.id}"] {\n`;
        if (v.tokenBindings.background) css += `  background-color: var(--atom-${comp.id}-${v.id}-background);\n`;
        if (v.tokenBindings.borderColor) css += `  border-color: var(--atom-${comp.id}-${v.id}-borderColor);\n`;
        if (v.tokenBindings.borderRadius) css += `  border-radius: var(--atom-${comp.id}-${v.id}-borderRadius);\n`;
        if (v.tokenBindings.padding) css += `  padding: var(--atom-${comp.id}-${v.id}-padding);\n`;
        css += `}\n\n`;
      } else if (comp.id === 'input') {
        css += `.atom-input.atom-input--${v.id},\n.atom-input[data-variable="${v.id}"],\n[data-component="input"][data-variable="${v.id}"] {\n`;
        if (v.tokenBindings.background) css += `  background-color: var(--atom-${comp.id}-${v.id}-background);\n`;
        if (v.tokenBindings.borderColor) css += `  border-color: var(--atom-${comp.id}-${v.id}-borderColor);\n`;
        if (v.tokenBindings.borderRadius) css += `  border-radius: var(--atom-${comp.id}-${v.id}-borderRadius);\n`;
        if (v.tokenBindings.textColor) css += `  color: var(--atom-${comp.id}-${v.id}-textColor);\n`;
        if (v.tokenBindings.paddingX || v.tokenBindings.paddingY) {
          const py = v.tokenBindings.paddingY ? `var(--atom-${comp.id}-${v.id}-paddingY)` : '8px';
          const px = v.tokenBindings.paddingX ? `var(--atom-${comp.id}-${v.id}-paddingX)` : '12px';
          css += `  padding: ${py} ${px};\n`;
        }
        css += `}\n`;
        if (v.tokenBindings.focusBorderColor) {
          css += `.atom-input.atom-input--${v.id}:focus,\n.atom-input[data-variable="${v.id}"]:focus,\n[data-component="input"][data-variable="${v.id}"]:focus {\n`;
          css += `  border-color: var(--atom-${comp.id}-${v.id}-focusBorderColor);\n`;
          css += `  outline: 2px solid var(--atom-${comp.id}-${v.id}-focusBorderColor);\n`;
          css += `}\n\n`;
        }
      } else if (comp.id === 'navbar') {
        css += `.atom-navbar.atom-navbar--${v.id},\n.atom-navbar[data-variable="${v.id}"],\n[data-component="navbar"][data-variable="${v.id}"] {\n`;
        if (v.tokenBindings.background) css += `  background-color: var(--atom-${comp.id}-${v.id}-background);\n`;
        if (v.tokenBindings.borderColor) css += `  border-color: var(--atom-${comp.id}-${v.id}-borderColor);\n`;
        if (v.tokenBindings.borderRadius) css += `  border-radius: var(--atom-${comp.id}-${v.id}-borderRadius);\n`;
        if (v.tokenBindings.textColor) css += `  color: var(--atom-${comp.id}-${v.id}-textColor);\n`;
        css += `}\n\n`;
      } else if (comp.id === 'sidebar') {
        css += `.atom-sidebar.atom-sidebar--${v.id},\n.atom-sidebar[data-variable="${v.id}"],\n[data-component="sidebar"][data-variable="${v.id}"] {\n`;
        if (v.tokenBindings.background) css += `  background-color: var(--atom-${comp.id}-${v.id}-background);\n`;
        if (v.tokenBindings.borderColor) css += `  border-color: var(--atom-${comp.id}-${v.id}-borderColor);\n`;
        if (v.tokenBindings.textColor) css += `  color: var(--atom-${comp.id}-${v.id}-textColor);\n`;
        css += `}\n`;
        if (v.tokenBindings.activeBackground || v.tokenBindings.activeText) {
          css += `.atom-sidebar.atom-sidebar--${v.id} [aria-current="page"],\n.atom-sidebar[data-variable="${v.id}"] [aria-current="page"] {\n`;
          if (v.tokenBindings.activeBackground) css += `  background-color: var(--atom-${comp.id}-${v.id}-activeBackground);\n`;
          if (v.tokenBindings.activeText) css += `  color: var(--atom-${comp.id}-${v.id}-activeText);\n`;
          css += `}\n\n`;
        }
      } else if (comp.id === 'alert') {
        css += `.atom-alert.atom-alert--${v.id},\n.atom-alert[data-variable="${v.id}"],\n[data-component="alert"][data-variable="${v.id}"] {\n`;
        if (v.tokenBindings.background) css += `  background-color: var(--atom-${comp.id}-${v.id}-background);\n`;
        if (v.tokenBindings.borderColor) css += `  border-color: var(--atom-${comp.id}-${v.id}-borderColor);\n`;
        if (v.tokenBindings.textColor) css += `  color: var(--atom-${comp.id}-${v.id}-textColor);\n`;
        if (v.tokenBindings.borderRadius) css += `  border-radius: var(--atom-${comp.id}-${v.id}-borderRadius);\n`;
        if (v.tokenBindings.padding) css += `  padding: var(--atom-${comp.id}-${v.id}-padding);\n`;
        css += `}\n\n`;
      } else if (comp.id === 'tree') {
        css += `.atom-tree.atom-tree--${v.id},\n.atom-tree[data-variable="${v.id}"],\n[data-component="tree"][data-variable="${v.id}"] {\n`;
        if (v.tokenBindings.background) css += `  background-color: var(--atom-${comp.id}-${v.id}-background);\n`;
        if (v.tokenBindings.borderColor) css += `  border-color: var(--atom-${comp.id}-${v.id}-borderColor);\n`;
        if (v.tokenBindings.textColor) css += `  color: var(--atom-${comp.id}-${v.id}-textColor);\n`;
        if (v.tokenBindings.borderRadius) css += `  border-radius: var(--atom-${comp.id}-${v.id}-borderRadius);\n`;
        if (v.tokenBindings.padding) css += `  padding: var(--atom-${comp.id}-${v.id}-padding);\n`;
        css += `}\n`;
        if (v.tokenBindings.activeBackground || v.tokenBindings.activeText) {
          css += `.atom-tree.atom-tree--${v.id} .atom-tree-node.is-selected,\n[data-component="tree"][data-variable="${v.id}"] .atom-tree-node.is-selected {\n`;
          if (v.tokenBindings.activeBackground) css += `  background-color: var(--atom-${comp.id}-${v.id}-activeBackground);\n`;
          if (v.tokenBindings.activeText) css += `  color: var(--atom-${comp.id}-${v.id}-activeText);\n`;
          css += `}\n\n`;
        }
      }
    });
  });

  const customStyles = exportStudioCustomComponentStyles(components, activeTheme);
  if (customStyles) {
    css += `\n${customStyles}\n`;
  }

  return css;
}

/**
 * Generates delimited dynamic CSS rules for custom components submitted via Studio/AI
 * and any visualTraits declared on component Types so they work identically across the project.
 */
export function exportStudioCustomComponentStyles(
  components: StudioComponentDefinition[],
  activeTheme?: StudioTheme
): string {
  validateComponentCssInputs(components);
  if (activeTheme?.componentTypes) {
    Object.values(activeTheme.componentTypes).forEach((typeId) => {
      if (typeId) assertCssIdent(typeId, 'theme default type id', undefined, EXPORT_CTX);
    });
  }
  const blocks: string[] = [];
  // Mirror tokenCompiler's semantic mapping: a raw palette-white surface
  // must follow the theme (dark mode), not stay white. Without this,
  // regeneration reverted committed `--atom-bg-primary` fallbacks to
  // `--atom-palette-white`.
  const semanticFallback = (propKey: string, paletteId: string): string =>
    paletteId === '--atom-palette-white' &&
    (propKey === 'background' || propKey === 'activeBackground' || propKey === 'textColor')
      ? '--atom-bg-primary'
      : paletteId;

  components.forEach((comp) => {
    if (!BUILTIN_CSS_HANDLED_IDS.has(comp.id)) {
      const varBlocks: string[] = [];
      comp.variables.forEach((v) => {
        const b = v.tokenBindings || {};
        const lines: string[] = [];
        if (b.background) lines.push(`  background-color: var(--atom-${comp.id}-${v.id}-background, var(${semanticFallback('background', b.background)}));`);
        if (b.textColor) lines.push(`  color: var(--atom-${comp.id}-${v.id}-textColor, var(${semanticFallback('textColor', b.textColor)}));`);
        if (b.borderColor) {
          lines.push(`  border-color: var(--atom-${comp.id}-${v.id}-borderColor, var(${b.borderColor}));`);
          lines.push(`  border-style: solid;`);
          lines.push(`  border-width: 1px;`);
        }
        if (b.borderRadius) lines.push(`  border-radius: var(--atom-${comp.id}-${v.id}-borderRadius, var(${b.borderRadius}));`);
        if (b.padding) {
          lines.push(`  padding: var(--atom-${comp.id}-${v.id}-padding, var(${b.padding}));`);
        } else if (b.paddingX || b.paddingY) {
          const py = b.paddingY ? `var(--atom-${comp.id}-${v.id}-paddingY, var(${b.paddingY}))` : '8px';
          const px = b.paddingX ? `var(--atom-${comp.id}-${v.id}-paddingX, var(${b.paddingX}))` : '14px';
          lines.push(`  padding: ${py} ${px};`);
        }
        if (lines.length > 0) {
          varBlocks.push(
            `.atom-${comp.id}.atom-${comp.id}--${v.id},\n.atom-${comp.id}[data-variable="${v.id}"],\n[data-component="${comp.id}"][data-variable="${v.id}"] {\n${lines.join('\n')}\n}`
          );
        }

        const hoverLines: string[] = [];
        if (b.hoverBackground) hoverLines.push(`  background-color: var(--atom-${comp.id}-${v.id}-hoverBackground, var(${semanticFallback('background', b.hoverBackground)}));`);
        if (b.hoverTextColor) hoverLines.push(`  color: var(--atom-${comp.id}-${v.id}-hoverTextColor, var(${b.hoverTextColor}));`);
        if (b.hoverBorderColor) hoverLines.push(`  border-color: var(--atom-${comp.id}-${v.id}-hoverBorderColor, var(${b.hoverBorderColor}));`);
        if (hoverLines.length > 0) {
          varBlocks.push(
            `@media (hover: hover) and (pointer: fine) {\n.atom-${comp.id}[data-variable="${v.id}"]:hover:not(:disabled),\n[data-component="${comp.id}"][data-variable="${v.id}"]:hover:not(:disabled) {\n${hoverLines.join('\n')}\n}\n}`
          );
        }
      });

      if (varBlocks.length > 0) {
        blocks.push(`/* Component: ${comp.id} */\n${varBlocks.join('\n')}`);
      }

      // Type surfaces for custom components: tokenBindings describe the
      // soft surface, so a declared solid/outlined/ghost type used to
      // render exactly like soft in HTML/Vue output (plan validation
      // accepted it, the class was emitted, no rule matched). Solid
      // fills with the variable's semantic role color; outlined/ghost
      // go transparent. Explicit typeBindings/visualTraits for the
      // type win and suppress the default rule.
      (comp.types || []).forEach((tp) => {
        const kind = tp.id.includes('solid')
          ? 'solid'
          : tp.id.includes('outline')
            ? 'outlined'
            : tp.id.includes('ghost')
              ? 'ghost'
              : null;
        if (!kind || tp.visualTraits) return;
        comp.variables.forEach((v) => {
          if (v.typeBindings?.[tp.id]) return;
          const b = v.tokenBindings || {};
          const lines: string[] = [];
          if (kind === 'solid') {
            const fill = semanticSolidFill(v.variableRole);
            if (fill) {
              lines.push(`  background-color: var(${fill.background});`);
              lines.push(`  color: var(${fill.color});`);
            } else if (b.textColor && b.background) {
              // No semantic role: invert the soft bindings.
              lines.push(`  background-color: var(--atom-${comp.id}-${v.id}-textColor, var(${b.textColor}));`);
              lines.push(`  color: var(--atom-${comp.id}-${v.id}-background, var(${b.background}));`);
            } else {
              return;
            }
            lines.push(`  border-color: transparent;`);
          } else {
            lines.push(`  background-color: transparent;`);
            if (kind === 'ghost') lines.push(`  border-color: transparent;`);
          }
          blocks.push(
            [
              `.atom-${comp.id}.atom-${comp.id}--${v.id}.atom-${comp.id}--${tp.id}`,
              `.atom-${comp.id}.atom-${comp.id}--${v.id}.atom-${comp.id}--type-${tp.id}`,
              `[data-component="${comp.id}"][data-variable="${v.id}"][data-type="${tp.id}"]`,
            ].join(',\n') + ` {\n${lines.join('\n')}\n}`
          );
        });
      });
    }

    (comp.types || []).forEach((tp) => {
      if (!tp.visualTraits) return;
      const traitLines: string[] = [];
      if (tp.visualTraits.hasBackground === false) traitLines.push(`  background-color: transparent;`);
      if (tp.visualTraits.hasBorder === false) traitLines.push(`  border-color: transparent;`);
      else if (tp.visualTraits.hasBorder === true) traitLines.push(`  border-style: solid; border-width: 1px;`);
      if (tp.visualTraits.borderRadius) traitLines.push(`  border-radius: ${visualTraitCssValue('borderRadius', tp.visualTraits.borderRadius)};`);
      if (tp.visualTraits.shadow) traitLines.push(`  box-shadow: ${visualTraitCssValue('shadow', tp.visualTraits.shadow)};`);
      if (traitLines.length > 0) {
        blocks.push(
          `[data-component="${comp.id}"][data-type="${tp.id}"],\n.atom-${comp.id}--type-${tp.id} {\n${traitLines.join('\n')}\n}`
        );
      }
    });

    // Emit Type-scoped tokenBindings (e.g. Sidebar componentType="dark-side")
    (comp.variables || []).forEach((v, varIdx) => {
      const tbMap = v.typeBindings || {};
      Object.entries(tbMap).forEach(([typeId, bindings]) => {
        if (!bindings || typeof bindings !== 'object') return;
        const propLines: string[] = [];
        if (bindings.background) propLines.push(`  background-color: var(${bindings.background});`);
        if (bindings.textColor) propLines.push(`  color: var(${bindings.textColor});`);
        if (bindings.borderColor) propLines.push(`  border-color: var(${bindings.borderColor});`);
        if (bindings.borderRadius) propLines.push(`  border-radius: var(${bindings.borderRadius});`);
        if (propLines.length > 0) {
          const selectors = [
            `[data-component="${comp.id}"][data-variable="${v.id}"][data-type="${typeId}"]`,
            `.atom-${comp.id}--${v.id}.atom-${comp.id}--type-${typeId}`,
          ];
          if (varIdx === 0) {
            selectors.push(`[data-component="${comp.id}"][data-type="${typeId}"]`);
            selectors.push(`.atom-${comp.id}--type-${typeId}`);
          }
          blocks.push(`${selectors.join(',\n')} {\n${propLines.join('\n')}\n}`);
        }
        if (bindings.activeBackground || bindings.activeText) {
          const activeLines: string[] = [];
          if (bindings.activeBackground) activeLines.push(`  background-color: var(${bindings.activeBackground});`);
          if (bindings.activeText) activeLines.push(`  color: var(${bindings.activeText});`);
          blocks.push(
            `[data-component="${comp.id}"][data-type="${typeId}"] [aria-current="page"],\n.atom-${comp.id}--type-${typeId} [aria-current="page"] {\n${activeLines.join('\n')}\n}`
          );
        }
      });
    });

    // Apply Theme-level default Type (e.g. activeTheme.componentTypes.sidebar = 'dark-side')
    const themeDefaultTypeId = activeTheme?.componentTypes?.[comp.id];
    if (themeDefaultTypeId) {
      const matchedType = (comp.types || []).find((tp) => tp.id === themeDefaultTypeId);
      const defaultVar = comp.variables?.[0];
      const defaultBindings = defaultVar?.typeBindings?.[themeDefaultTypeId];
      const defaultLines: string[] = [];

      if (matchedType?.visualTraits) {
        if (matchedType.visualTraits.hasBackground === false) defaultLines.push(`  background-color: transparent;`);
        if (matchedType.visualTraits.hasBorder === false) defaultLines.push(`  border-color: transparent;`);
        else if (matchedType.visualTraits.hasBorder === true) defaultLines.push(`  border-style: solid; border-width: 1px;`);
        if (matchedType.visualTraits.borderRadius) defaultLines.push(`  border-radius: ${visualTraitCssValue('borderRadius', matchedType.visualTraits.borderRadius)};`);
        if (matchedType.visualTraits.shadow) defaultLines.push(`  box-shadow: ${visualTraitCssValue('shadow', matchedType.visualTraits.shadow)};`);
      }
      if (defaultBindings) {
        if (defaultBindings.background) {
          defaultLines.push(`  background-color: var(${defaultBindings.background});`);
          defaultLines.push(`  --bg-primary: var(${defaultBindings.background});`);
          defaultLines.push(`  --bg-secondary: var(${defaultBindings.background});`);
        }
        if (defaultBindings.textColor) {
          defaultLines.push(`  color: var(${defaultBindings.textColor});`);
          defaultLines.push(`  --text-primary: var(${defaultBindings.textColor});`);
          defaultLines.push(
            `  --text-secondary: color-mix(in srgb, var(${defaultBindings.textColor}) 75%, transparent);`
          );
        }
        if (defaultBindings.borderColor) {
          defaultLines.push(`  border-color: var(${defaultBindings.borderColor});`);
          defaultLines.push(`  --border-subtle: var(${defaultBindings.borderColor});`);
        }
        if (defaultBindings.borderRadius) defaultLines.push(`  border-radius: var(${defaultBindings.borderRadius});`);
      }

      if (defaultLines.length > 0) {
        blocks.push(
          `/* Theme Default Type: ${comp.id} -> ${themeDefaultTypeId} */\n[data-component="${comp.id}"]:not([data-type]) {\n${defaultLines.join('\n')}\n}`
        );
      }
      if (defaultBindings && (defaultBindings.activeBackground || defaultBindings.activeText)) {
        const activeLines: string[] = [];
        if (defaultBindings.activeBackground) activeLines.push(`  background-color: var(${defaultBindings.activeBackground});`);
        if (defaultBindings.activeText) activeLines.push(`  color: var(${defaultBindings.activeText});`);
        blocks.push(
          `[data-component="${comp.id}"]:not([data-type]) [aria-current="page"] {\n${activeLines.join('\n')}\n}`
        );
      }
    }

    if (comp.customCss && comp.customCss.trim()) {
      blocks.push(`/* Custom CSS: ${comp.id} */\n${comp.customCss.trim()}`);
    }
  });

  if (blocks.length === 0) return '';
  return `${STUDIO_CUSTOM_STYLES_START}\n${blocks.join('\n\n')}\n${STUDIO_CUSTOM_STYLES_END}`;
}
