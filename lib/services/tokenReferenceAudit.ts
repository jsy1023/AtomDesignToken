// SSOT reference audit: every whole-value DTCG alias (`{palette.color.blue.600}`)
// in tokens/tokens.json must resolve to a real token, without cycles.
//
// A typo'd alias used to pass every gate: manifest + AI instructions
// regenerated around it, `check` exited 0, doctor's contrast pairs
// silently shrank, and the Figma variables export emitted the literal
// "{palette.color.blue.999}" as a color value for the designer to import.
// TokenReferenceResolver.findUnresolvedAliases existed but nothing called
// it, and its index only covered palette + theme.semantic. This audit
// walks the whole document (palette, semantic, presets, component
// bindings, composite typography fields) against a full $value index.
import fs from 'fs';
import path from 'path';
import { parseJsonStrict } from '../../packages/figma-plugin/src/strictJson';
import { isUnifiedTokensDocument } from '../tokens';

export interface UnresolvedTokenReference {
  /** Dotted location of the alias, e.g. theme.semantic.info.$value */
  location: string;
  /** The alias as written, e.g. {palette.color.blue.999} */
  alias: string;
  reason: 'missing' | 'cycle';
}

const ALIAS_PATTERN = /^\{([^}]+)\}$/;
// Preset fields that hold an alias outside a $value leaf.
const ALIAS_FIELDS = new Set(['brandColor', 'borderRadius', 'fontFamily']);
// Raw CSS-variable references (`--atom-color-primary`, also inside
// var()/calc()) are the other reference form in the SSOT: component
// token $values, preset/component targetVariable, and property
// defaultPaletteId. A typo there compiled to var(--atom-color-nope)
// and passed check/doctor/Figma export while the declaration was
// invalid at runtime. Only the --atom- namespace is ours to resolve;
// external variables (--brand-*) belong to the consumer.
const VARIABLE_REF_PATTERN = /--atom-[A-Za-z0-9_-]+/g;
const VARIABLE_REF_FIELDS = new Set(['targetVariable', 'defaultPaletteId']);

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

// Variables the token compiler generates without any `variable` leaf
// declaring them (src/tokenCompiler.ts SEMANTIC_ALIASES /
// COMPONENT_TOKEN_DEFAULTS / preset blocks). They are real, documented
// CSS variables — analyze --import binds --atom-bg-secondary — so an
// audit that only reads leaves flags them as missing and submit then
// refuses every import. The submitTokenBindingRefs test pins this set
// against the compiler's actual output so the two cannot drift apart.
const GENERATED_SEMANTIC_ALIASES: Array<[string, string]> = [
  ['--atom-primary', '--atom-color-primary'],
  ['--atom-primary-hover', '--atom-color-primary-hover'],
  ['--atom-primary-light', '--atom-color-primary-subtle'],
  ['--atom-secondary', '--atom-color-secondary'],
  ['--atom-secondary-hover', '--atom-color-secondary-hover'],
  ['--atom-secondary-light', '--atom-color-secondary-subtle'],
  ['--atom-success', '--atom-color-success'],
  ['--atom-success-hover', '--atom-color-success-hover'],
  ['--atom-success-light', '--atom-color-success-subtle'],
  ['--atom-destructive', '--atom-color-danger'],
  ['--atom-destructive-hover', '--atom-color-danger-hover'],
  ['--atom-destructive-light', '--atom-color-danger-subtle'],
  ['--atom-warning', '--atom-color-warning'],
  ['--atom-warning-hover', '--atom-color-warning-hover'],
  ['--atom-warning-light', '--atom-color-warning-subtle'],
  ['--atom-info', '--atom-color-info'],
  ['--atom-info-hover', '--atom-color-info-hover'],
  ['--atom-info-light', '--atom-color-info-subtle'],
  ['--atom-status-success', '--atom-color-success'],
  ['--atom-status-danger', '--atom-color-danger'],
  ['--atom-status-warning', '--atom-color-warning'],
  ['--atom-status-info', '--atom-color-info'],
];
const GENERATED_COMPONENT_TOKEN_DEFAULTS = [
  '--atom-btn-py',
  '--atom-btn-px',
  '--atom-btn-py-sm',
  '--atom-btn-px-sm',
  '--atom-btn-py-lg',
  '--atom-btn-px-lg',
  '--atom-overlay-backdrop',
];

/**
 * Declared variables: every `variable` leaf, plus the variables the
 * compiler generates (component-token variables
 * --atom-<component>-<variable>-<prop>, semantic aliases, component
 * token defaults, and preset variables), which are real CSS variables
 * even though no leaf declares them.
 */
export function collectDeclaredCssVariables(ssot: unknown): Set<string> {
  const declaredVariables = new Set<string>();
  if (!isRecord(ssot)) return declaredVariables;
  const collectDeclared = (node: unknown): void => {
    if (!isRecord(node)) return;
    if (typeof node.variable === 'string') declaredVariables.add(node.variable.trim());
    for (const child of Object.values(node)) collectDeclared(child);
  };
  collectDeclared(ssot);
  if (isRecord(ssot.components)) {
    for (const [componentId, component] of Object.entries(ssot.components)) {
      if (!isRecord(component) || !isRecord(component.variables)) continue;
      for (const [variableId, variable] of Object.entries(component.variables)) {
        if (!isRecord(variable) || !isRecord(variable.tokens)) continue;
        for (const prop of Object.keys(variable.tokens)) {
          declaredVariables.add(`--atom-${componentId}-${variableId}-${prop}`);
        }
      }
    }
  }
  // Compiler-generated variables, under the same conditions the
  // compiler emits them: aliases only where their canonical token is
  // declared, defaults on every unified document, and the preset
  // variables only where a preset carries the source token.
  for (const [alias, canonical] of GENERATED_SEMANTIC_ALIASES) {
    if (declaredVariables.has(canonical)) declaredVariables.add(alias);
  }
  if (isRecord(ssot.palette) || isRecord(ssot.theme)) {
    for (const variable of GENERATED_COMPONENT_TOKEN_DEFAULTS) {
      declaredVariables.add(variable);
    }
  }
  const presets = isRecord(ssot.theme) ? ssot.theme.presets : undefined;
  if (isRecord(presets)) {
    for (const preset of Object.values(presets)) {
      if (!isRecord(preset) || !isRecord(preset.tokens)) continue;
      if (preset.tokens.bgSecondary) declaredVariables.add('--atom-bg-secondary');
      if (preset.tokens.statusDanger) declaredVariables.add('--atom-color-destructive');
    }
  }
  return declaredVariables;
}

export function findUnresolvedTokenReferences(ssot: unknown): UnresolvedTokenReference[] {
  if (!isRecord(ssot)) return [];
  const byPath = new Map<string, unknown>();
  const index = (node: unknown, trail: string[]): void => {
    if (!isRecord(node)) return;
    if ('$value' in node) byPath.set(trail.join('.'), node.$value);
    for (const [key, child] of Object.entries(node)) index(child, [...trail, key]);
  };
  index(ssot, []);

  const declaredVariables = collectDeclaredCssVariables(ssot);

  const issues: UnresolvedTokenReference[] = [];
  const checkVariableRefs = (location: string, candidate: unknown): void => {
    if (typeof candidate !== 'string') return;
    const seen = new Set<string>();
    for (const match of candidate.matchAll(VARIABLE_REF_PATTERN)) {
      const ref = match[0];
      if (seen.has(ref) || declaredVariables.has(ref)) continue;
      seen.add(ref);
      issues.push({ location, alias: ref, reason: 'missing' });
    }
  };
  const check = (location: string, candidate: unknown): void => {
    if (typeof candidate !== 'string') return;
    const match = candidate.trim().match(ALIAS_PATTERN);
    if (!match) return;
    const seen = new Set<string>();
    let ref = match[1].trim();
    for (;;) {
      if (seen.has(ref)) {
        issues.push({ location, alias: candidate.trim(), reason: 'cycle' });
        return;
      }
      seen.add(ref);
      if (!byPath.has(ref)) {
        issues.push({ location, alias: candidate.trim(), reason: 'missing' });
        return;
      }
      const next = byPath.get(ref);
      const nextMatch = typeof next === 'string' ? next.trim().match(ALIAS_PATTERN) : null;
      if (!nextMatch) return;
      ref = nextMatch[1].trim();
    }
  };

  const walkValue = (value: unknown, location: string): void => {
    if (typeof value === 'string') {
      check(location, value);
      checkVariableRefs(location, value);
    } else if (Array.isArray(value)) {
      value.forEach((item, i) => walkValue(item, `${location}.${i}`));
    } else if (isRecord(value)) {
      for (const [key, child] of Object.entries(value)) walkValue(child, `${location}.${key}`);
    }
  };

  const walk = (node: unknown, trail: string[]): void => {
    if (Array.isArray(node)) {
      // e.g. components.*.properties[] carries defaultPaletteId.
      node.forEach((item, i) => walk(item, [...trail, String(i)]));
      return;
    }
    if (!isRecord(node)) return;
    for (const [key, child] of Object.entries(node)) {
      const location = [...trail, key].join('.');
      if (key === '$value') {
        walkValue(child, location);
      } else if (ALIAS_FIELDS.has(key)) {
        check(location, child);
        checkVariableRefs(location, child);
      } else if (VARIABLE_REF_FIELDS.has(key)) {
        checkVariableRefs(location, child);
      } else {
        walk(child, [...trail, key]);
      }
    }
  };
  walk(ssot, []);

  // CSS-variable cycles: the alias check above only follows whole-value
  // {path} references, so primary = "var(--atom-color-primary)" (or a
  // mixed var()/alias pair, or a cycle through a compiler-generated
  // alias like --atom-primary) compiled and checked clean while the
  // declaration is invalid at computed-value time and the color
  // silently drops. Build the variable graph the compiler emits —
  // declared leaves, component-token variables, generated aliases —
  // and name every cycle member.
  const variableByPath = new Map<string, string>();
  const indexVariables = (node: unknown, trail: string[]): void => {
    if (!isRecord(node)) return;
    if (typeof node.variable === 'string' && '$value' in node) {
      variableByPath.set(trail.join('.'), node.variable.trim());
    }
    for (const [key, child] of Object.entries(node)) indexVariables(child, [...trail, key]);
  };
  indexVariables(ssot, []);

  const edges = new Map<string, Set<string>>();
  const locationByVariable = new Map<string, string>();
  const addEdge = (from: string, to: string): void => {
    if (!declaredVariables.has(to)) return;
    if (!edges.has(from)) edges.set(from, new Set());
    edges.get(from)!.add(to);
  };
  const refsInValue = (value: unknown, out: Set<string>): void => {
    if (typeof value === 'string') {
      const alias = value.trim().match(ALIAS_PATTERN);
      if (alias) {
        const target = variableByPath.get(alias[1].trim());
        if (target) out.add(target);
      }
      for (const match of value.matchAll(VARIABLE_REF_PATTERN)) {
        out.add(match[0]);
      }
    } else if (Array.isArray(value)) {
      value.forEach((item) => refsInValue(item, out));
    } else if (isRecord(value)) {
      Object.values(value).forEach((child) => refsInValue(child, out));
    }
  };
  const collectLeafEdges = (node: unknown, trail: string[]): void => {
    if (!isRecord(node)) return;
    if (typeof node.variable === 'string' && '$value' in node) {
      const variable = node.variable.trim();
      if (!locationByVariable.has(variable)) {
        locationByVariable.set(variable, [...trail, '$value'].join('.'));
      }
      const refs = new Set<string>();
      refsInValue(node.$value, refs);
      refs.forEach((ref) => addEdge(variable, ref));
    }
    for (const [key, child] of Object.entries(node)) collectLeafEdges(child, [...trail, key]);
  };
  collectLeafEdges(ssot, []);
  if (isRecord(ssot.components)) {
    for (const [componentId, component] of Object.entries(ssot.components)) {
      if (!isRecord(component) || !isRecord(component.variables)) continue;
      for (const [variableId, variable] of Object.entries(component.variables)) {
        if (!isRecord(variable) || !isRecord(variable.tokens)) continue;
        for (const [prop, binding] of Object.entries(variable.tokens)) {
          if (!isRecord(binding) || !('$value' in binding)) continue;
          const name = `--atom-${componentId}-${variableId}-${prop}`;
          if (!locationByVariable.has(name)) {
            locationByVariable.set(name, `components.${componentId}.variables.${variableId}.tokens.${prop}.$value`);
          }
          const refs = new Set<string>();
          refsInValue(binding.$value, refs);
          refs.forEach((ref) => addEdge(name, ref));
        }
      }
    }
  }
  for (const [alias, canonical] of GENERATED_SEMANTIC_ALIASES) {
    if (declaredVariables.has(canonical)) addEdge(alias, canonical);
  }

  const reportedCycleLocations = new Set(
    issues.filter((issue) => issue.reason === 'cycle').map((issue) => issue.location),
  );
  const state = new Map<string, 'visiting' | 'done'>();
  const stack: string[] = [];
  const visit = (variable: string): void => {
    state.set(variable, 'visiting');
    stack.push(variable);
    for (const next of edges.get(variable) ?? []) {
      if (state.get(next) === 'visiting') {
        for (const member of stack.slice(stack.indexOf(next))) {
          const location = locationByVariable.get(member);
          if (location && !reportedCycleLocations.has(location)) {
            reportedCycleLocations.add(location);
            issues.push({ location, alias: member, reason: 'cycle' });
          }
        }
      } else if (!state.has(next)) {
        visit(next);
      }
    }
    stack.pop();
    state.set(variable, 'done');
  };
  for (const variable of edges.keys()) {
    if (!state.has(variable)) visit(variable);
  }

  // Preset-block cycles: preset tokens carry no `variable` leaf, so the
  // graph above never sees them, yet the compiler emits each preset
  // into a [data-atom-theme] block under fixed semantic names
  // (buildPresetCssVars in src/tokenCompiler.ts). A preset primary of
  // var(--atom-color-primary) — or {theme.semantic.primary}, which
  // resolves to the same var() — declared --atom-color-primary:
  // var(--atom-color-primary) in the block and passed build/check/
  // theme --set while the color silently dropped once applied. Audit
  // each block on its own: edges from every emitted variable to the
  // references in the value that produced it, following only
  // references the same block also emits (a reference to a base token
  // the block does not override resolves against :root, and blocks
  // never co-apply, so neither can cycle here).
  const presets = isRecord(ssot.theme) && isRecord(ssot.theme.presets)
    ? ssot.theme.presets
    : {};
  // Every --name reference, not only --atom-*: the block also emits
  // bare aliases (--accent-primary, --bg-primary, --text-primary, …)
  // and a value referencing one of those cycles the same way. An
  // external name the block does not emit stays the consumer's.
  const ANY_VARIABLE_REF_PATTERN = /--[A-Za-z0-9_-]+/g;
  const presetRefsInValue = (value: unknown, out: Set<string>, seenPaths = new Set<string>()): void => {
    if (typeof value !== 'string') return;
    const alias = value.trim().match(ALIAS_PATTERN);
    if (alias) {
      const targetPath = alias[1].trim();
      const targetVariable = variableByPath.get(targetPath);
      if (targetVariable) {
        out.add(targetVariable);
        return;
      }
      // Alias to a node without a variable (e.g. another preset
      // token): the compiler emits its resolved value, so follow it.
      if (!seenPaths.has(targetPath) && byPath.has(targetPath)) {
        seenPaths.add(targetPath);
        presetRefsInValue(byPath.get(targetPath), out, seenPaths);
        return;
      }
    }
    for (const match of value.matchAll(ANY_VARIABLE_REF_PATTERN)) {
      out.add(match[0]);
    }
  };

  for (const [presetId, preset] of Object.entries(presets)) {
    if (!isRecord(preset)) continue;
    const tokens = isRecord(preset.tokens) ? preset.tokens : {};
    const tokenValue = (key: string): unknown =>
      isRecord(tokens[key]) ? tokens[key].$value : undefined;
    const tokenLocation = (key: string): string =>
      `theme.presets.${presetId}.tokens.${key}.$value`;
    // [value, location, emitted variables], mirroring buildPresetCssVars
    // including its fallbacks (brandColor, bgSecondary, borderStrong)
    // and the color-mix hover/subtle derivations from status colors.
    const emissions: Array<[unknown, string, string[]]> = [];
    const emit = (value: unknown, location: string, vars: string[]): void => {
      if (typeof value === 'string' && value.trim()) emissions.push([value, location, vars]);
    };
    const emitToken = (key: string, vars: string[]): void =>
      emit(tokenValue(key), tokenLocation(key), vars);
    const emitFallback = (key: string, fallbackKey: string, vars: string[]): void => {
      const value = tokenValue(key);
      if (typeof value === 'string' && value.trim()) emit(value, tokenLocation(key), vars);
      else emitToken(fallbackKey, vars);
    };
    if (typeof tokenValue('primary') === 'string' && (tokenValue('primary') as string).trim()) {
      emitToken('primary', ['--atom-color-primary', '--atom-primary', '--accent-primary']);
    } else {
      emit(preset.brandColor, `theme.presets.${presetId}.brandColor`,
        ['--atom-color-primary', '--atom-primary', '--accent-primary']);
    }
    emitToken('primaryHover', ['--atom-color-primary-hover', '--accent-primary-hover']);
    emitToken('primaryLight', ['--atom-color-primary-subtle']);
    emitFallback('secondary', 'bgSecondary', ['--atom-color-secondary']);
    emitFallback('secondaryHover', 'borderStrong', ['--atom-color-secondary-hover']);
    emitFallback('secondaryLight', 'bgSecondary', ['--atom-color-secondary-subtle']);
    emitToken('bgPrimary', ['--atom-bg-primary', '--bg-primary', '--atom-text-inverse']);
    emitToken('bgSecondary', ['--atom-bg-secondary', '--atom-bg-surface', '--atom-bg-muted', '--bg-secondary']);
    emitToken('textPrimary', ['--atom-text-primary', '--text-primary']);
    emitToken('textSecondary', ['--atom-text-secondary', '--text-secondary']);
    emitToken('textMuted', ['--atom-text-muted', '--text-muted']);
    emitToken('borderSubtle', ['--atom-border-subtle', '--border-subtle']);
    emitToken('borderStrong', ['--atom-border-strong', '--border-strong']);
    emitToken('statusSuccess',
      ['--atom-color-success', '--atom-color-success-hover', '--atom-color-success-subtle']);
    emitToken('statusWarning',
      ['--atom-color-warning', '--atom-color-warning-hover', '--atom-color-warning-subtle']);
    emitToken('statusDanger',
      ['--atom-color-destructive', '--atom-color-danger', '--atom-color-danger-hover', '--atom-color-danger-subtle']);
    emit(preset.borderRadius, `theme.presets.${presetId}.borderRadius`,
      ['--radius', '--atom-radius-md']);
    emit(preset.fontFamily, `theme.presets.${presetId}.fontFamily`,
      ['--atom-font-sans', '--font-sans']);

    const blockEdges = new Map<string, Set<string>>();
    const blockLocation = new Map<string, string>();
    const emitted = new Set(emissions.flatMap(([, , vars]) => vars));
    // Semantic aliases the compiler appends for canonical tokens the
    // block defines (appendSemanticAliases), unless already emitted.
    for (const [alias, canonical] of GENERATED_SEMANTIC_ALIASES) {
      if (emitted.has(canonical) && !emitted.has(alias)) {
        emitted.add(alias);
        blockEdges.set(alias, new Set([canonical]));
      }
    }
    for (const [value, location, vars] of emissions) {
      const refs = new Set<string>();
      presetRefsInValue(value, refs);
      // borderRadius/fontFamily aliasing the very token they override
      // ({palette.radius.md}, the sans leaf) is not a cycle: the
      // compiler emits the resolved literal for --atom-radius-md /
      // --atom-font-sans. The raw var() form is not literalized and
      // does self-reference, so only the alias form drops the ref.
      if (typeof value === 'string' && ALIAS_PATTERN.test(value.trim())) {
        if (vars.includes('--atom-radius-md')) refs.delete('--atom-radius-md');
        if (vars.includes('--atom-font-sans')) refs.delete('--atom-font-sans');
      }
      for (const variable of vars) {
        if (!blockLocation.has(variable)) blockLocation.set(variable, location);
        if (!blockEdges.has(variable)) blockEdges.set(variable, new Set());
        refs.forEach((ref) => {
          if (emitted.has(ref)) blockEdges.get(variable)!.add(ref);
        });
      }
    }
    const blockState = new Map<string, 'visiting' | 'done'>();
    const blockStack: string[] = [];
    const visitBlock = (variable: string): void => {
      blockState.set(variable, 'visiting');
      blockStack.push(variable);
      for (const next of blockEdges.get(variable) ?? []) {
        if (blockState.get(next) === 'visiting') {
          for (const member of blockStack.slice(blockStack.indexOf(next))) {
            const location = blockLocation.get(member);
            if (location && !reportedCycleLocations.has(location)) {
              reportedCycleLocations.add(location);
              issues.push({ location, alias: member, reason: 'cycle' });
            }
          }
        } else if (!blockState.has(next)) {
          visitBlock(next);
        }
      }
      blockStack.pop();
      blockState.set(variable, 'done');
    };
    for (const variable of blockEdges.keys()) {
      if (!blockState.has(variable)) visitBlock(variable);
    }
  }
  return issues;
}

export function formatUnresolvedTokenReferenceLines(issues: UnresolvedTokenReference[]): string[] {
  return issues.map((issue) =>
    issue.reason === 'cycle'
      ? `${issue.location}: 참조 순환 ${issue.alias}`
      : `${issue.location}: 존재하지 않는 토큰 참조 ${issue.alias}`);
}

export interface UnknownActiveTheme {
  /** theme.activeThemeId as written, e.g. dark-cybr */
  activeThemeId: string;
}

/**
 * theme.activeThemeId is a reference into theme.presets, but nothing
 * resolved it: a typo (dark-cyber -> dark-cybr) or a renamed/deleted
 * preset compiled and checked clean while the :root default silently
 * fell back from the active preset to the semantic base — a dark theme
 * quietly rendering light — and the Figma export followed the base too.
 * An absent/empty activeThemeId is the legitimate no-preset state.
 */
export function findUnknownActiveTheme(ssot: unknown): UnknownActiveTheme | null {
  if (!isRecord(ssot) || !isRecord(ssot.theme)) return null;
  const activeThemeId = ssot.theme.activeThemeId;
  if (typeof activeThemeId !== 'string' || !activeThemeId.trim()) return null;
  const presets = isRecord(ssot.theme.presets) ? ssot.theme.presets : {};
  return activeThemeId in presets ? null : { activeThemeId };
}

export function formatUnknownActiveThemeLine(issue: UnknownActiveTheme): string {
  return `theme.activeThemeId: 존재하지 않는 테마 프리셋 "${issue.activeThemeId}" (theme.presets에 없음 — 활성 테마가 조용히 빠집니다)`;
}

/**
 * Preset token key -> theme.semantic leaf path, for the bindings the
 * compiler and the Figma export apply directly from the active preset
 * (src/tokenCompiler.ts buildPresetCssVars, figmaVariablesExport
 * applyActivePreset). Derived preset vars (on-primary, accent-as-text,
 * secondary fallbacks) are computed from these, so they are not
 * compared: the shipped semantic layer legitimately differs there.
 */
export const PRESET_SEMANTIC_BINDINGS: ReadonlyArray<readonly [string, readonly string[]]> = [
  ['primary', ['primary']],
  ['primaryHover', ['primary', 'hover']],
  ['primaryLight', ['primary', 'subtle']],
  ['bgPrimary', ['surface', 'primary']],
  ['bgSecondary', ['surface', 'secondary']],
  ['textPrimary', ['text', 'primary']],
  ['textSecondary', ['text', 'secondary']],
  ['textMuted', ['text', 'muted']],
  ['borderSubtle', ['border', 'subtle']],
  ['borderStrong', ['border', 'strong']],
  ['statusSuccess', ['success']],
  ['statusDanger', ['danger']],
  ['statusWarning', ['warning']],
];

export interface SemanticPresetDivergence {
  /** Dotted semantic leaf, e.g. theme.semantic.primary */
  semanticPath: string;
  /** Dotted preset binding that overrides it, e.g. theme.presets.ocean-blue.tokens.primary */
  presetPath: string;
  semanticValue: string;
  presetValue: string;
  activeThemeId: string;
}

/**
 * The active preset block is emitted after the semantic block in
 * :root (and applied over the semantic values in the Figma export),
 * so editing theme.semantic.primary in the SSOT — or saving it from
 * the studio, whose own CSS shows the edit — compiled and checked
 * clean while the preset value kept painting. A semantic leaf that
 * disagrees with its active-preset binding is an edit that will
 * never render; name it instead of reporting success. An absent
 * activeThemeId, a missing leaf, or an unresolvable alias (the
 * unresolved-reference gate's diagnosis) is not divergence.
 */
export function findSemanticPresetDivergence(ssot: unknown): SemanticPresetDivergence[] {
  if (!isRecord(ssot) || !isRecord(ssot.theme)) return [];
  const activeThemeId = ssot.theme.activeThemeId;
  if (typeof activeThemeId !== 'string' || !activeThemeId.trim()) return [];
  const presets = isRecord(ssot.theme.presets) ? ssot.theme.presets : {};
  const preset = presets[activeThemeId];
  if (!isRecord(preset)) return [];
  const semantic = isRecord(ssot.theme.semantic) ? ssot.theme.semantic : {};
  const presetTokens = isRecord(preset.tokens) ? preset.tokens : {};

  const byPath = new Map<string, unknown>();
  const byVariable = new Map<string, unknown>();
  const index = (node: unknown, trail: string[]): void => {
    if (!isRecord(node)) return;
    if ('$value' in node) {
      byPath.set(trail.join('.'), node.$value);
      if (typeof node.variable === 'string') byVariable.set(node.variable, node.$value);
    }
    for (const [key, child] of Object.entries(node)) index(child, [...trail, key]);
  };
  index(ssot, []);
  // Terminal value of an alias / var() chain, normalized for
  // comparison; null when the chain dangles or cycles (those are the
  // unresolved-reference gate's diagnosis, not divergence).
  const resolve = (candidate: unknown): string | null => {
    if (typeof candidate !== 'string') return null;
    let value = candidate.trim();
    const seen = new Set<string>();
    for (;;) {
      const alias = value.match(ALIAS_PATTERN);
      const variable = value.match(/^var\(\s*(--[\w-]+)\s*\)$/);
      const ref = alias ? alias[1].trim() : variable ? variable[1] : null;
      if (!ref) {
        const lowered = value.toLowerCase();
        // Equivalent hex spellings (#fff vs #ffffff, #ffff vs
        // #ffffffff) render the same color; canonicalize before
        // comparing so matching values are not reported as divergence.
        const hex = lowered.match(/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/);
        if (!hex) return lowered;
        let digits = hex[1];
        if (digits.length <= 4) digits = [...digits].map((d) => d + d).join('');
        if (digits.length === 8 && digits.endsWith('ff')) digits = digits.slice(0, 6);
        return `#${digits}`;
      }
      if (seen.has(ref)) return null;
      seen.add(ref);
      const next = alias ? byPath.get(ref) : byVariable.get(ref);
      if (typeof next !== 'string') return null;
      value = next.trim();
    }
  };

  const issues: SemanticPresetDivergence[] = [];
  for (const [presetKey, semanticTrail] of PRESET_SEMANTIC_BINDINGS) {
    const presetNode = presetTokens[presetKey];
    const presetRaw = isRecord(presetNode)
      ? presetNode.$value
      : presetKey === 'primary'
        ? preset.brandColor
        : undefined;
    if (typeof presetRaw !== 'string' || !presetRaw.trim()) continue;
    let leaf: unknown = semantic;
    for (const key of semanticTrail) leaf = isRecord(leaf) ? leaf[key] : undefined;
    if (!isRecord(leaf) || typeof leaf.$value !== 'string') continue;
    const semanticResolved = resolve(leaf.$value);
    const presetResolved = resolve(presetRaw);
    if (semanticResolved === null || presetResolved === null) continue;
    if (semanticResolved === presetResolved) continue;
    issues.push({
      semanticPath: `theme.semantic.${semanticTrail.join('.')}`,
      presetPath: isRecord(presetNode)
        ? `theme.presets.${activeThemeId}.tokens.${presetKey}`
        : `theme.presets.${activeThemeId}.brandColor`,
      semanticValue: leaf.$value,
      presetValue: presetRaw,
      activeThemeId,
    });
  }
  return issues;
}

/**
 * Registry saves render the semantic layer from status tokens and the
 * preset layer from themes, so a theme switch (or a brand-color
 * import that registers a new active preset) renders a document
 * whose semantic leaves still describe the previous theme. That
 * divergence is stale state, not a semantic edit: when the semantic
 * leaf is unchanged from the base document and the active preset
 * (or its binding) is what changed, materialize the preset value
 * into the leaf, like applyThemeById does. A semantic leaf that
 * itself changed, or a base document that already diverged, stays
 * diverged so the save refusal can name the edit instead of
 * discarding it behind success. Mutates `doc`; returns the paths
 * materialized.
 */
export function reconcileSemanticPresetDivergence(
  doc: unknown,
  baseDoc: unknown,
): string[] {
  if (!isRecord(doc) || !isRecord(doc.theme)) return [];
  if (findSemanticPresetDivergence(baseDoc).length > 0) return [];
  const baseTheme = isRecord(baseDoc) && isRecord(baseDoc.theme) ? baseDoc.theme : {};
  const baseSemantic = isRecord(baseTheme.semantic) ? baseTheme.semantic : {};
  const basePresets = isRecord(baseTheme.presets) ? baseTheme.presets : {};
  const semantic = isRecord(doc.theme.semantic) ? doc.theme.semantic : {};
  const leafValue = (root: Record<string, unknown>, trail: readonly string[]): unknown => {
    let node: unknown = root;
    for (const key of trail) node = isRecord(node) ? node[key] : undefined;
    return isRecord(node) ? node.$value : undefined;
  };
  const materialized: string[] = [];
  for (const issue of findSemanticPresetDivergence(doc)) {
    const binding = PRESET_SEMANTIC_BINDINGS.find(
      ([, trail]) => `theme.semantic.${trail.join('.')}` === issue.semanticPath,
    );
    if (!binding) continue;
    const [presetKey, trail] = binding;
    if (leafValue(semantic, trail) !== leafValue(baseSemantic, trail)) continue;
    const basePreset = basePresets[issue.activeThemeId];
    const baseTokens = isRecord(basePreset) && isRecord(basePreset.tokens) ? basePreset.tokens : {};
    const baseNode = baseTokens[presetKey];
    const basePresetValue = isRecord(baseNode)
      ? baseNode.$value
      : presetKey === 'primary' && isRecord(basePreset)
        ? basePreset.brandColor
        : undefined;
    const themeChanged = baseTheme.activeThemeId !== issue.activeThemeId;
    if (!themeChanged && basePresetValue === issue.presetValue) continue;
    let leaf: unknown = semantic;
    for (const key of trail) leaf = isRecord(leaf) ? leaf[key] : undefined;
    if (isRecord(leaf) && typeof leaf.$value === 'string') {
      leaf.$value = issue.presetValue;
      materialized.push(issue.semanticPath);
    }
  }
  return materialized;
}

export function formatSemanticPresetDivergenceLines(
  issues: SemanticPresetDivergence[],
): string[] {
  return issues.map(
    (issue) =>
      `${issue.semanticPath} (${issue.semanticValue})가 활성 테마 바인딩 ${issue.presetPath} (${issue.presetValue})와 달라 화면·Figma에는 프리셋 값이 나갑니다`,
  );
}

export function semanticPresetDivergenceRemedy(activeThemeId: string): string {
  return `커스텀 값을 유지하려면 프리셋 바인딩을 같은 값으로 바꾸고, 프리셋 값으로 되돌리려면 npx atomsystem theme --set=${activeThemeId} 를 다시 적용하세요`;
}

/** Refusal text shared by every write surface that compiles the SSOT. */
export function semanticPresetDivergenceMessage(
  issues: SemanticPresetDivergence[],
): string {
  return (
    `시맨틱 토큰 편집이 활성 테마에 덮입니다 ${issues.length}건 — 저장하지 않았습니다:\n` +
    formatSemanticPresetDivergenceLines(issues)
      .map((line) => `  - ${line}`)
      .join('\n') +
    `\n  ↳ ${semanticPresetDivergenceRemedy(issues[0].activeThemeId)}`
  );
}

export interface SsotReferenceIssues {
  unresolved: UnresolvedTokenReference[];
  unknownActiveTheme: UnknownActiveTheme | null;
  /**
   * Semantic edits the active preset overrides. Same gate family:
   * check/build:tokens/doctor/contrast/MCP already refused, but the
   * shared own-manifest/writer gates did not, so plan --check/--code
   * passed, `manifest` registered the overridden #7c3aed as a token,
   * and `instructions --write` baked it into the AI guides while the
   * rendered CSS kept painting the preset value.
   */
  divergence: SemanticPresetDivergence[];
}

/**
 * Reference issues in a project's own tokens/tokens.json. A missing or
 * malformed SSOT reports none here — that state is the malformed-SSOT
 * gate's diagnosis, and absent SSOT is the legitimate bootstrap state.
 */
export function findSsotReferenceIssues(cwd: string): SsotReferenceIssues {
  try {
    const parsed: unknown = parseJsonStrict(
      fs.readFileSync(path.join(cwd, 'tokens', 'tokens.json')),
    );
    if (!isUnifiedTokensDocument(parsed)) return { unresolved: [], unknownActiveTheme: null, divergence: [] };
    return {
      unresolved: findUnresolvedTokenReferences(parsed),
      unknownActiveTheme: findUnknownActiveTheme(parsed),
      divergence: findSemanticPresetDivergence(parsed),
    };
  } catch {
    return { unresolved: [], unknownActiveTheme: null, divergence: [] };
  }
}

export function hasSsotReferenceIssues(issues: SsotReferenceIssues): boolean {
  return issues.unresolved.length > 0 || issues.unknownActiveTheme !== null || issues.divergence.length > 0;
}

export function formatSsotReferenceIssueLines(issues: SsotReferenceIssues): string[] {
  return [
    ...formatUnresolvedTokenReferenceLines(issues.unresolved),
    ...(issues.unknownActiveTheme ? [formatUnknownActiveThemeLine(issues.unknownActiveTheme)] : []),
    ...formatSemanticPresetDivergenceLines(issues.divergence),
  ];
}

/** One-line summary naming the first issue, for error payloads. */
export function ssotReferenceIssuesMessage(issues: SsotReferenceIssues): string {
  const lines = formatSsotReferenceIssueLines(issues);
  if (issues.unresolved.length === 0 && !issues.unknownActiveTheme && issues.divergence.length > 0) {
    return (
      `시맨틱 토큰 편집이 활성 테마에 덮입니다 ${issues.divergence.length}건 (tokens/tokens.json): ${lines[0] ?? ''} ` +
      `↳ ${semanticPresetDivergenceRemedy(issues.divergence[0].activeThemeId)}`
    );
  }
  const count = issues.unresolved.length + (issues.unknownActiveTheme ? 1 : 0) + issues.divergence.length;
  return `해결되지 않는 토큰 참조 ${count}건 (tokens/tokens.json): ${lines[0] ?? ''}`;
}
