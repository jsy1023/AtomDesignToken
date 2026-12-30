import { ATOM_VERSION } from '../version';
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import {
  AtomComponentSubmissionSpec,
  ComponentPropertySpec,
  DEFAULT_COMPONENT_TYPES,
  INITIAL_PALETTE_VARIABLES,
  INITIAL_SEMANTIC_STATUS_TOKENS,
  INITIAL_STUDIO_COMPONENTS,
  PaletteVariable,
  resolveStudioComponentId,
  SemanticStatusToken,
  StudioComponentDefinition,
  StudioRegistry,
} from '../data/studioData';
import {
  exportStudioCustomComponentStyles,
  exportStudioToTokensJson,
  STUDIO_CUSTOM_STYLES_END,
  STUDIO_CUSTOM_STYLES_START,
} from './studioEngine';
import { compileTokensToCss } from '../../src/tokenCompiler';
import {
  caseVariantFile,
  componentCodeDefaultExport,
  componentCodeExportsName,
  ensureUiBarrelExport,
  generateComponentTsx,
  KEBAB_ID_RE,
  moduleBasenameCollision,
  toKebabCase,
  toPascalCase,
  validateSubmissionSpec,
} from './componentScaffold';
import {
  atomTokens,
  AtomTokenSystem,
  emptiedTokenSectionsMessage,
  findEmptiedTokenSections,
  isUnifiedTokensDocument,
  UNIFIED_TOKENS_DOCUMENT,
  UnifiedTokensDocument,
} from '../tokens';

export const TOKENS_SSOT_REL_PATH = path.join('tokens', 'tokens.json');
export const REGISTRY_REL_PATH = TOKENS_SSOT_REL_PATH;
const LEGACY_REGISTRY_REL_PATH = path.join('tokens', 'studio.registry.json');
import { writeBundledCssAssets } from './cssBundleWriter';
import { resolveManifestPaths, writeAtomManifest } from './atomManifest';
import { AI_INSTRUCTION_TARGETS, refreshAiInstructions } from './aiInstructions';
import { blockedDestinations, destinationsOutsideProject } from './destinationShape';
import { COMPONENT_MAP } from './componentDeps';
import {
  collectDeclaredCssVariables,
  findSemanticPresetDivergence,
  reconcileSemanticPresetDivergence,
  semanticPresetDivergenceMessage,
} from './tokenReferenceAudit';
import { findPropertyCategoryMismatch } from './tokenValueAudit';
import {
  LegacySpecFix,
  normalizeCategoryAlias,
  normalizeLegacySpecDocument,
} from './legacySpecMigration';

export type { LegacySpecFix } from './legacySpecMigration';
import { nearestName } from '../../packages/figma-plugin/src/nameSuggestion';
import { decodeAuthoredText, parseJsonStrict, stripUtf8Bom } from '../../packages/figma-plugin/src/strictJson';

/** Every file saveProjectRegistry writes, relative to cwd. Checked
 * before the first write: a directory at css/atom-ui.css used to let
 * tokens.json and css/tokens.css land before a raw EISDIR stack,
 * leaving a half-saved project. Missing AI guides are fine (refresh
 * never creates them); a directory guide is blocked like everywhere
 * else. */
export const REGISTRY_SAVE_DESTINATIONS = [
  'tokens/tokens.json',
  'css/tokens.css',
  'css/atom-ui.css',
  'atom.manifest.json',
  ...Object.values(AI_INSTRUCTION_TARGETS),
];

function blockedSaveMessage(blocked: string[]): string {
  return `Cannot save: ${blocked.join('; ')}. Nothing was written — move or remove the blocking path and retry.`;
}

function readProjectVersion(cwd: string): string {
  try {
    const pkgPath = path.join(cwd, 'package.json');
    if (fs.existsSync(pkgPath)) {
      const pkg = JSON.parse(decodeAuthoredText(fs.readFileSync(pkgPath)));
      if (pkg?.version) return String(pkg.version);
    }
  } catch {
    // ignore
  }
  return ATOM_VERSION;
}

function buildDefaultPropertiesForSpec(spec: AtomComponentSubmissionSpec): ComponentPropertySpec[] {
  const firstBindings = spec.variables[0]?.tokenBindings || {};
  return [
    {
      key: 'background',
      label: '배경 색상 (Background)',
      category: 'color',
      defaultPaletteId: firstBindings.background || '--atom-color-primary-subtle',
    },
    {
      key: 'textColor',
      label: '텍스트 색상 (Text Color)',
      category: 'color',
      defaultPaletteId: firstBindings.textColor || '--atom-color-primary',
    },
    {
      key: 'borderColor',
      label: '테두리 색상 (Border Color)',
      category: 'color',
      defaultPaletteId: firstBindings.borderColor || '--atom-color-primary',
    },
    {
      key: 'borderRadius',
      label: '모서리 곡률 (Border Radius)',
      category: 'radius',
      defaultPaletteId: firstBindings.borderRadius || '--atom-radius-md',
    },
    {
      key: 'paddingX',
      label: '좌우 패딩 (Padding X)',
      category: 'spacing',
      defaultPaletteId: firstBindings.paddingX || '--atom-space-3',
    },
    {
      key: 'paddingY',
      label: '상하 패딩 (Padding Y)',
      category: 'spacing',
      defaultPaletteId: firstBindings.paddingY || '--atom-space-1',
    },
  ];
}

function specToStudioDefinition(
  spec: AtomComponentSubmissionSpec,
  sourceFile: string
): StudioComponentDefinition {
  return {
    id: spec.id,
    name: spec.name,
    category: spec.category,
    description: spec.description,
    types: spec.types,
    supportedStatuses: spec.supportedStatuses || ['default', 'hover', 'active', 'focus', 'disabled'],
    properties:
      spec.properties && spec.properties.length > 0
        ? spec.properties
        : buildDefaultPropertiesForSpec(spec),
    variables: spec.variables,
    sourceFile,
    autoDiscovered: false,
    ...(COMPONENT_MAP[spec.id] ? {} : { origin: 'local' as const }),
    ...(spec.customCss ? { customCss: spec.customCss } : {}),
    ...(spec.docs ? { docs: spec.docs } : {}),
  };
}

function buildBaselineRegistry(cwd: string): StudioRegistry {
  const fromUnified = atomTokens.toRegistry();
  return {
    ...fromUnified,
    version: readProjectVersion(cwd) || fromUnified.version,
    components: fromUnified.components.map((comp) => ({
      ...comp,
      types: comp.types || DEFAULT_COMPONENT_TYPES[comp.id],
    })),
  };
}

function readExistingBaseDocument(cwd: string): UnifiedTokensDocument {
  const ssotPath = path.join(cwd, TOKENS_SSOT_REL_PATH);
  if (fs.existsSync(ssotPath)) {
    try {
      const raw = decodeAuthoredText(fs.readFileSync(ssotPath));
      if (raw && raw.trim()) {
        const parsed = parseJsonStrict(raw);
        if (isUnifiedTokensDocument(parsed)) {
          // Save path: the document is about to be rewritten anyway, so
          // legacy spellings are persisted normalized with the save.
          normalizeLegacySpecDocument(parsed);
          return parsed;
        }
      }
    } catch {
      // ignore invalid JSON and use package default
    }
  }
  return UNIFIED_TOKENS_DOCUMENT;
}

/**
 * SSOT files that exist with content but cannot be read back: unparseable
 * JSON (merge-conflict markers, a truncated edit) or JSON that is not a
 * unified tokens document (or, for the legacy registry, not a
 * well-typed registry object). Reads fall back to the baseline registry so
 * studio/doctor can still report, but writes must refuse — saving would
 * overwrite the broken-but-recoverable file with defaults and silently
 * destroy the user's custom tokens/theme. A malformed legacy registry
 * only counts while no valid SSOT exists (after that it is ignored).
 * Absent or empty files are fine: they bootstrap as before.
 */
export function findMalformedSsotFiles(cwd: string): string[] {
  const readNonEmpty = (relPath: string): string | null => {
    try {
      const raw = decodeAuthoredText(fs.readFileSync(path.join(cwd, relPath)));
      return raw.trim() ? raw : null;
    } catch {
      return null;
    }
  };

  const ssotRaw = readNonEmpty(TOKENS_SSOT_REL_PATH);
  if (ssotRaw !== null) {
    try {
      if (isUnifiedTokensDocument(parseJsonStrict(ssotRaw))) return [];
    } catch {
      // fall through to malformed
    }
    return ['tokens/tokens.json'];
  }

  const legacyRaw = readNonEmpty(LEGACY_REGISTRY_REL_PATH);
  if (legacyRaw !== null) {
    // Same shape check as the SSOT: valid JSON that is not a registry
    // (`[]`, `{"components":"x"}`) used to load as baseline defaults, so
    // sync/save wrote a default tokens.json and silently dropped the
    // legacy components/theme. Partial registries (missing fields) still
    // bootstrap; only wrong-typed fields count as malformed.
    try {
      const parsed: unknown = parseJsonStrict(legacyRaw);
      const isRecord = (v: unknown): v is Record<string, unknown> =>
        typeof v === 'object' && v !== null && !Array.isArray(v);
      if (!isRecord(parsed)) return ['tokens/studio.registry.json'];
      for (const field of ['components', 'statusTokens', 'paletteVariables', 'themes'] as const) {
        const value = parsed[field];
        if (value !== undefined && (!Array.isArray(value) || value.some((entry) => !isRecord(entry)))) {
          return ['tokens/studio.registry.json'];
        }
      }
      for (const field of ['$schema', 'version', 'updatedAt', 'activeThemeId'] as const) {
        const value = parsed[field];
        if (value !== undefined && typeof value !== 'string') {
          return ['tokens/studio.registry.json'];
        }
      }
      return [];
    } catch {
      return ['tokens/studio.registry.json'];
    }
  }
  return [];
}

export function malformedSsotMessage(malformedFiles: string[]): string {
  return (
    `SSOT file is malformed and will not be overwritten with defaults: ${malformedFiles.join(', ')}. ` +
    'Fix the JSON (or move the file aside to start over), then retry.'
  );
}

/**
 * Loads the project's single SSOT `tokens/tokens.json` (falling back safely to legacy
 * `tokens/studio.registry.json` or baseline defaults if absent) and discovers any
 * `*.atom.json` or unmanaged `*.tsx` files in `components/ui/`.
 */
/** A `components/ui/*.atom.json` spec that could not be registered, with why. */
export interface AtomSpecError {
  file: string;
  errors: string[];
}

/**
 * Dirent.isFile() is false for symlinks, so a component/spec linked into
 * components/ui from a shared library silently vanished from the registry
 * while every command reported success. Resolve the link; broken links
 * are simply not files.
 */
function isFileEntry(dir: string, entry: fs.Dirent): boolean {
  if (entry.isFile()) return true;
  if (!entry.isSymbolicLink()) return false;
  try { return fs.statSync(path.join(dir, entry.name)).isFile(); } catch { return false; }
}

const VALID_COMPONENT_STATUSES = ['default', 'hover', 'active', 'focus', 'disabled', 'loading'];
// Same enums `submit` specs enforce (componentScaffold VALID_VARIABLE_ROLES /
// VALID_PROPERTY_CATEGORIES); an SSOT edit or studio save payload must not
// bypass them.
const VALID_VARIABLE_ROLES = [
  'primary', 'secondary', 'danger', 'warning', 'success', 'info', 'outline', 'ghost',
];
const VALID_PROPERTY_CATEGORIES = ['color', 'radius', 'spacing', 'size', 'typography'];
// Same component categories `submit` specs and the studio sidebar filters
// use; a drifted value ("Forms", "Overlay") matches no filter chip, so the
// component silently disappears from every category view.
const VALID_COMPONENT_CATEGORIES = ['Form', 'Layout', 'Feedback', 'Navigation', 'Data'];

/**
 * Axis defects inside one component registration. `submit` specs already
 * reject these, but a hand/AI-edited SSOT (or a studio save payload)
 * bypassed that gate: a duplicated type id was emitted twice into the
 * manifest's Figma variant properties, a duplicated property key carried
 * two different defaults with no winner the designer could predict, and
 * a typo'd supported status ("disabeld") was taught to plans/AI
 * instructions while the real "disabled" was rejected as unknown, a
 * typo'd variableRole ("primray") silently lost the semantic solid
 * fill, and a typo'd property category ("colour") emptied the studio
 * token picker. sync/check reported success throughout.
 */
function componentRegistrationErrors(comp: StudioComponentDefinition): string[] {
  const errors: string[] = [];
  const dupCheck = (label: string, values: unknown[]) => {
    const seen = new Set<string>();
    for (const value of values) {
      if (typeof value !== 'string' || !value) continue;
      if (seen.has(value)) {
        errors.push(
          `component "${comp.id}" has duplicate ${label} "${value}"; ` +
            'lookups resolve to only one entry, so the other is silently ignored — rename or remove one in the SSOT'
        );
      }
      seen.add(value);
    }
  };
  const statusCheck = (field: string, statuses: unknown) => {
    if (statuses === undefined) return;
    if (!Array.isArray(statuses)) {
      // A bare string ("disabled") used to pass and land in the manifest
      // as statuses: "disabled", so examples taught status "d" and
      // join()-based reports crashed; submit rejects this shape.
      errors.push(
        `component "${comp.id}" ${field} must be an array of statuses ` +
          `(${VALID_COMPONENT_STATUSES.join(', ')}), not ${typeof statuses}`
      );
      return;
    }
    const seen = new Set<string>();
    for (const status of statuses) {
      if (typeof status !== 'string' || !VALID_COMPONENT_STATUSES.includes(status)) {
        errors.push(
          `component "${comp.id}" ${field} has unknown status "${String(status)}" ` +
            `(allowed: ${VALID_COMPONENT_STATUSES.join(', ')}); plans would learn the typo and reject the real status`
        );
      }
      if (seen.has(String(status))) {
        errors.push(`component "${comp.id}" ${field} lists status "${String(status)}" more than once`);
      }
      seen.add(String(status));
    }
  };
  // `submit` also requires the component's own identity: a kebab-case id
  // (it becomes the plan component id, the `.atom-<id>` CSS class and the
  // manifest key) plus name/category/description, and a name/whenToUse
  // per type, a name per variable and a label per property (the labels
  // studio and the Figma component set show). An SSOT edit renaming the
  // key to "My Button" or blanking those fields bypassed that gate and
  // registered a component whose class matches nothing and whose Figma
  // set is blank, with sync/check still green.
  // Wrong-typed axes (types/properties as an object keyed by id, a
  // variables map in a save payload) used to crash this gate with a raw
  // TypeError, so check/sync died with a stack instead of naming the
  // field to fix. Report and treat as empty; submit requires arrays too.
  const axisArray = <T,>(field: string, value: unknown): T[] => {
    if (value === undefined) return [];
    if (!Array.isArray(value)) {
      errors.push(
        `component "${comp.id}" ${field} must be an array, not ${typeof value}; ` +
          'fix the shape in the SSOT'
      );
      return [];
    }
    return value as T[];
  };
  const types = axisArray<NonNullable<StudioComponentDefinition['types']>[number]>('types', comp.types);
  const variables = axisArray<StudioComponentDefinition['variables'][number]>('variables', comp.variables);
  const properties = axisArray<NonNullable<StudioComponentDefinition['properties']>[number]>(
    'properties',
    comp.properties
  );
  const isBlank = (value: unknown) => typeof value !== 'string' || !value.trim();
  if (comp.origin !== undefined && comp.origin !== 'local' && comp.origin !== 'package') {
    errors.push(
      `component "${comp.id}" origin "${String(comp.origin)}" must be "local" or "package"; ` +
        'the studio grouping and Figma import list key off it'
    );
  }
  if (comp.composedOf !== undefined) {
    if (
      !Array.isArray(comp.composedOf) ||
      comp.composedOf.some((dep) => typeof dep !== 'string' || !KEBAB_ID_RE.test(dep))
    ) {
      errors.push(
        `component "${comp.id}" composedOf must be an array of component ids; ` +
          'Figma composition assembly resolves each entry against the manifest'
      );
    } else {
      dupCheck('composedOf entry', comp.composedOf);
      if (comp.composedOf.includes(comp.id)) {
        errors.push(`component "${comp.id}" composedOf lists itself; composition must not be cyclic`);
      }
    }
  }
  if (typeof comp.id !== 'string' || !KEBAB_ID_RE.test(comp.id)) {
    errors.push(
      `component id "${String(comp.id)}" must be lowercase kebab-case ` +
        'starting with a letter (e.g. "rating-chip"); it becomes the plan id and CSS class'
    );
  }
  if (isBlank(comp.name)) {
    errors.push(
      `component "${comp.id}" has no name; the studio and Figma component set would show a blank label`
    );
  }
  if (isBlank(comp.description)) {
    errors.push(
      `component "${comp.id}" has no description; AI instructions would teach the component with no guidance`
    );
  }
  for (const type of types) {
    if (isBlank(type?.name)) {
      errors.push(`component "${comp.id}" type "${String(type?.id)}" has no name`);
    }
    if (isBlank(type?.whenToUse)) {
      errors.push(
        `component "${comp.id}" type "${String(type?.id)}" has no whenToUse; ` +
          'AI instructions would offer the type with no guidance on when to use it'
      );
    }
  }
  for (const variable of variables) {
    if (isBlank(variable?.name)) {
      errors.push(`component "${comp.id}" variable "${String(variable?.id)}" has no name`);
    }
  }
  for (const property of properties) {
    if (isBlank(property?.label)) {
      errors.push(
        `component "${comp.id}" property "${String(property?.key)}" has no label; ` +
          'the studio token picker would show a blank row'
      );
    }
  }
  if (isBlank(comp.category)) {
    errors.push(
      `component "${comp.id}" has no category ` +
        `(allowed: ${VALID_COMPONENT_CATEGORIES.join(', ')}); ` +
        'no studio category filter matches it, so the component is hidden from every category view'
    );
  } else if (!VALID_COMPONENT_CATEGORIES.includes(comp.category)) {
    errors.push(
      `component "${comp.id}" has unknown component category "${String(comp.category)}" ` +
        `(allowed: ${VALID_COMPONENT_CATEGORIES.join(', ')}); ` +
        'no studio category filter matches it, so the component is hidden from every category view'
    );
  }
  // `submit` requires at least one type and one variable; an SSOT edit
  // that emptied them bypassed that gate, and the next save silently
  // wrote preset types the designer never registered (button gained
  // pill/elevated/glassmorphic/…) while empty variables left the
  // component with no variant axis for plans/Figma. Report instead of
  // inventing.
  if (types.length === 0) {
    errors.push(
      `component "${comp.id}" has no types; declare at least one type in the SSOT ` +
        'instead of letting preset types be invented on save'
    );
  }
  if (variables.length === 0) {
    errors.push(
      `component "${comp.id}" has no variables; declare at least one semantic variable ` +
        'in the SSOT so plans and Figma have a variant axis'
    );
  }
  dupCheck('type id', (types).map((t) => t?.id));
  dupCheck('variable id', (variables).map((v) => v?.id));
  dupCheck('property key', (properties).map((p) => p?.key));
  // `submit` requires kebab-case type/variable ids and camelCase property
  // keys because they are interpolated into CSS selectors/variables
  // (.atom-button--<variable>, --atom-<component>-<variable>-<key>) and
  // Figma variant names. An SSOT edit like type "Solid Type" or variable
  // "Primary CTA" bypassed that gate and emitted selectors that match
  // nothing, so the registered style silently never applied.
  for (const type of types) {
    if (typeof type?.id !== 'string' || !KEBAB_ID_RE.test(type.id)) {
      errors.push(
        `component "${comp.id}" type id "${String(type?.id)}" must be lowercase kebab-case ` +
          'starting with a letter (e.g. "solid"); it becomes a CSS class and Figma variant name'
      );
    }
  }
  for (const variable of variables) {
    if (typeof variable?.id !== 'string' || !KEBAB_ID_RE.test(variable.id)) {
      errors.push(
        `component "${comp.id}" variable id "${String(variable?.id)}" must be lowercase kebab-case ` +
          'starting with a letter (e.g. "primary"); it becomes a CSS selector and variable name'
      );
    }
  }
  for (const property of properties) {
    if (typeof property?.key !== 'string' || !/^[A-Za-z][A-Za-z0-9]{0,62}$/.test(property.key)) {
      errors.push(
        `component "${comp.id}" property key "${String(property?.key)}" must be a camelCase ` +
          'property name (e.g. "background", "textColor"); it becomes part of a CSS variable name'
      );
    }
  }
  statusCheck('supportedStatuses', comp.supportedStatuses);
  for (const variable of variables) {
    statusCheck(`variable "${variable?.id}" supportedStatuses`, variable?.supportedStatuses);
    // A typo'd role ("primray") has no semantic solid fill, so solid types
    // silently fall back to inverting the soft bindings — a different
    // color than the designer registered, with sync/check still green.
    if (
      variable?.variableRole !== undefined &&
      !VALID_VARIABLE_ROLES.includes(variable.variableRole)
    ) {
      errors.push(
        `component "${comp.id}" variable "${variable?.id}" has unknown variableRole ` +
          `"${String(variable.variableRole)}" (allowed: ${VALID_VARIABLE_ROLES.join(', ')}); ` +
          'the semantic solid fill would silently fall back to inverted soft bindings'
      );
    }
  }
  for (const property of properties) {
    // The studio token picker filters palette tokens by this category, so
    // a typo ("colour") leaves the designer an empty picker for the
    // property while every gate passes.
    if (
      property?.category !== undefined &&
      !VALID_PROPERTY_CATEGORIES.includes(property.category)
    ) {
      errors.push(
        `component "${comp.id}" property "${property?.key}" has unknown category ` +
          `"${String(property.category)}" (allowed: ${VALID_PROPERTY_CATEGORIES.join(', ')}); ` +
          'the studio token picker would show no tokens for this property'
      );
    }
    // `submit` requires defaultPaletteId to be a CSS variable name; a
    // bare palette name ("blue-500") in the SSOT bypassed that gate and
    // left the studio picker default pointing at no token.
    if (
      typeof property?.defaultPaletteId !== 'string' ||
      !/^--[A-Za-z0-9][A-Za-z0-9-_]{0,127}$/.test(property.defaultPaletteId.trim())
    ) {
      errors.push(
        `component "${comp.id}" property "${property?.key}" defaultPaletteId ` +
          `"${String(property?.defaultPaletteId)}" must be a CSS variable name ` +
          '(e.g. "--atom-palette-blue-600"); the studio default would point at no token'
      );
    }
  }
  // `submit` requires every variable to bind at least one token, with
  // camelCase binding keys and CSS-variable values, because bindings are
  // emitted as `--atom-<component>-<variable>-<key>: var(<value>)`. An
  // SSOT edit that emptied a variable's tokens, spaced a key
  // ("background color"), or wrote a raw value ("#ff0000") bypassed that
  // gate: plans still accepted the variant while its style silently
  // never applied, and sync/check reported success.
  for (const variable of variables) {
    const bindings = variable?.tokenBindings;
    if (!bindings || Object.keys(bindings).length === 0) {
      errors.push(
        `component "${comp.id}" variable "${variable?.id}" has no token bindings; ` +
          'bind at least one token in the SSOT so the variant is not registered unstyled'
      );
      continue;
    }
    for (const [key, value] of Object.entries(bindings)) {
      if (!/^[A-Za-z][A-Za-z0-9]{0,62}$/.test(key)) {
        errors.push(
          `component "${comp.id}" variable "${variable?.id}" token binding key "${key}" ` +
            'must be a camelCase property name (e.g. "background", "textColor"); ' +
            'it becomes part of a CSS variable name'
        );
      }
      if (typeof value !== 'string' || !/^--[A-Za-z0-9][A-Za-z0-9-_]{0,127}$/.test(value.trim())) {
        errors.push(
          `component "${comp.id}" variable "${variable?.id}" token binding "${key}" ` +
            `"${String(value)}" must be a CSS variable name (e.g. "--atom-color-primary"); ` +
            'it is emitted inside var(), so a raw value produces invalid CSS'
        );
      }
    }
  }
  return errors;
}

/**
 * Export name plan codegen imports for a registered component. Mirrors
 * planCodegen's EXPORT_NAME / EXPORT_NAME_BY_ID: Radio.tsx exports
 * RadioGroup, and Heading/Text/Eyebrow (Typography.tsx) plus
 * Section/Split/Grid/Stack (Layout.tsx) are named by component id.
 */
function registeredExportName(comp: StudioComponentDefinition): string {
  if (comp.id === 'radio') return 'RadioGroup';
  return toPascalCase(comp.id);
}

/**
 * True when a components/ui file provides `name` as a named value
 * export, following plain `export * from './Sibling'` re-exports
 * (SideMenu.tsx re-exports Sidebar) a bounded number of hops. A
 * re-export whose target is missing or does not export the name does
 * not count.
 */
function uiFileExportsName(
  uiDir: string,
  fileName: string,
  name: string,
  visited: Set<string> = new Set()
): boolean {
  if (visited.has(fileName) || visited.size > 4) return false;
  visited.add(fileName);
  let code: string;
  try {
    code = decodeAuthoredText(fs.readFileSync(path.join(uiDir, fileName)));
  } catch {
    return false;
  }
  if (componentCodeExportsName(code, name)) return true;
  for (const match of code.matchAll(
    /export\s*\*\s*from\s*['"](\.\/[^'"]+)['"]/g
  )) {
    const target = match[1].replace(/^\.\//, '');
    for (const candidate of [
      target,
      `${target}.tsx`,
      `${target}.ts`,
      `${target}/index.tsx`,
      `${target}/index.ts`,
    ]) {
      if (
        fs.existsSync(path.join(uiDir, candidate)) &&
        uiFileExportsName(uiDir, candidate, name, visited)
      ) {
        return true;
      }
    }
  }
  return false;
}

let cachedEsbuild: typeof import('esbuild') | null | undefined;

/**
 * First syntax error in a components/ui file, or null when it parses.
 * The named-export check above is textual: `export function Broken( {`
 * matches it, so a syntactically invalid file auto-registered behind
 * sync/check success and plan codegen emitted an import that cannot
 * build. esbuild is a runtime dependency (external in the bundle, the
 * same dynamic load the component preview uses); when it is somehow
 * unavailable the textual checks still run and this returns null.
 */
function codeSyntaxError(code: string, loader: 'tsx' | 'css'): string | null {
  if (cachedEsbuild === undefined) {
    try {
      cachedEsbuild = createRequire(import.meta.url)('esbuild');
    } catch {
      cachedEsbuild = null;
    }
  }
  if (!cachedEsbuild) return null;
  try {
    cachedEsbuild.transformSync(code, { loader });
    return null;
  } catch (err) {
    const first = (err as { errors?: Array<{ text?: string; location?: { line?: number; column?: number } }> })
      .errors?.[0];
    if (first?.text) {
      const at = first.location?.line
        ? ` at line ${first.location.line}, column ${(first.location.column ?? 0) + 1}`
        : '';
      return `${first.text}${at}`;
    }
    return err instanceof Error ? err.message.split('\n')[0] : String(err);
  }
}

/**
 * Unbalanced-brace error in customCss, or null. esbuild's CSS parser
 * recovers like a browser (an unclosed block parses clean), but
 * customCss blocks are concatenated into css/atom-ui.css, so one
 * unclosed block silently swallows every following component's rules.
 * Braces inside strings and comments do not count.
 */
function cssBraceSyntaxError(css: string): string | null {
  let depth = 0;
  let line = 1;
  for (let i = 0; i < css.length; i++) {
    const ch = css[i];
    if (ch === '\n') line++;
    if (ch === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2);
      if (end === -1) return `unterminated comment at line ${line}`;
      line += css.slice(i, end).split('\n').length - 1;
      i = end + 1;
      continue;
    }
    if (ch === '"' || ch === "'") {
      i++;
      while (i < css.length && css[i] !== ch) {
        if (css[i] === '\\') i++;
        else if (css[i] === '\n') line++;
        i++;
      }
      continue;
    }
    if (ch === '{') depth++;
    if (ch === '}') {
      depth--;
      if (depth < 0) return `unexpected "}" at line ${line}`;
    }
  }
  return depth > 0 ? `unclosed "{" block (${depth} still open at end of customCss)` : null;
}

function uiFileSyntaxError(uiDir: string, fileName: string): string | null {
  let code: string;
  try {
    code = decodeAuthoredText(fs.readFileSync(path.join(uiDir, fileName)));
  } catch {
    return null;
  }
  return codeSyntaxError(code, 'tsx');
}


/** A local (consumer-owned) component found by discovery, registered or not. */
export interface DiscoveredLocalComponent {
  id: string;
  name: string;
  sourceFile: string;
  registered: boolean;
  composedOf: string[];
  /** 'default' when the file only default-exports the component, so
   *  generated imports must use a default import. Absent = named. */
  exportKind?: 'default';
}

const EXCLUDED_SCAN_DIRS = new Set([
  'node_modules',
  '.next',
  '.git',
  'dist',
  'build',
  'coverage',
]);

/**
 * Blank comments (and, unless keepStrings, string/template literals)
 * while preserving length and newlines, so discovery regexes only see
 * real code. A commented-out `export function OldShell` or a sample
 * `"<Button />"` string is not a component or a composition; claiming
 * either registers a ghost the manifest/AI then propose and Figma
 * sync instantiates. Single/double-quoted strings cannot span lines,
 * which also bounds the damage from an apostrophe in JSX text.
 */
function maskCommentsAndStrings(code: string, keepStrings = false): string {
  return code.replace(
    /("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`)|\/\/[^\n]*|\/\*[\s\S]*?\*\//g,
    (match, str: string | undefined) =>
      str && keepStrings ? str : match.replace(/[^\n]/g, ' ')
  );
}

/**
 * PascalCase named value exports that can be React components:
 * `export function Shell()`, `export const Shell = forwardRef(...)`,
 * `export class Shell`, `export { Shell, Other as Alias }`.
 * Type-only exports and *Props names are not components. A default
 * export is not a named export — `export default function Shell`
 * gives plan codegen nothing to named-import — so it is detected
 * separately (componentCodeDefaultExport) and imported as default.
 */
function exportedComponentNames(rawCode: string): string[] {
  const code = maskCommentsAndStrings(rawCode);
  const names: string[] = [];
  const add = (name: string | undefined) => {
    if (!name || !/^[A-Z][A-Za-z0-9]*$/.test(name) || /Props$/.test(name)) return;
    if (!names.includes(name)) names.push(name);
  };
  for (const match of code.matchAll(
    /export\s+(?:async\s+)?function\s+([A-Z][A-Za-z0-9]*)/g
  )) add(match[1]);
  for (const match of code.matchAll(
    /export\s+(?:const|let|var|class)\s+([A-Z][A-Za-z0-9]*)/g
  )) add(match[1]);
  for (const match of code.matchAll(/export\s*\{([^}]+)\}(?!\s*from)/g)) {
    for (const part of match[1].split(',')) {
      const cleaned = part.trim().replace(/^type\s+/, '');
      if (!cleaned || part.trim().startsWith('type ')) continue;
      const alias = cleaned.split(/\s+as\s+/);
      add((alias[1] || alias[0]).trim());
    }
  }
  return names;
}

/** Package component id for an exported name (RadioGroup -> radio). */
function packageComponentIdForExport(exportName: string): string | null {
  if (exportName === 'RadioGroup') return 'radio';
  if (exportName === 'SideMenu') return 'sidebar';
  const id = resolveStudioComponentId(toKebabCase(exportName));
  return COMPONENT_MAP[id] ? id : null;
}

/**
 * Registered component ids a local component composes: package or
 * local components it imports AND uses as JSX. An unused import is
 * not composition; a JSX tag without a matching import is not
 * evidence either.
 */
function detectComposedOf(
  rawCode: string,
  localIdByExport: Map<string, string>,
  relSource?: string
): string[] {
  // Imports keep their specifier strings; JSX usage must be real code,
  // not a sample tag inside a string or a commented-out element.
  const code = maskCommentsAndStrings(rawCode, true);
  const usageCode = maskCommentsAndStrings(rawCode);
  const composed: string[] = [];
  const add = (id: string | null | undefined) => {
    if (id && !composed.includes(id)) composed.push(id);
  };
  for (const match of code.matchAll(
    /import\s+([^;]+?)\s+from\s*['"]([^'"]+)['"]/g
  )) {
    const clause = match[1];
    const specifier = match[2];
    const named = clause.match(/\{([^}]+)\}/);
    const entries: Array<{ imported: string; local: string; isDefault?: boolean }> = [];
    if (named) {
      for (const part of named[1].split(',')) {
        const cleaned = part.trim().replace(/^type\s+/, '');
        if (!cleaned || part.trim().startsWith('type ')) continue;
        const [imported, local] = cleaned.split(/\s+as\s+/).map((p) => p.trim());
        if (imported) entries.push({ imported, local: local || imported });
      }
    }
    const defaultImport = clause.replace(/\{[^}]+\}/, '').replace(/,/g, ' ').trim();
    if (/^[A-Z][A-Za-z0-9]*$/.test(defaultImport)) {
      entries.push({ imported: defaultImport, local: defaultImport, isDefault: true });
    }
    // A package component is claimed only when the import actually
    // resolves into components/ui (or the package entry). A same-named
    // import from the consumer's own module or another library is not
    // the package component; claiming it would make Figma sync
    // instantiate the wrong component.
    const resolvedSpecifier =
      relSource && (specifier.startsWith('./') || specifier.startsWith('../'))
        ? path.posix.normalize(
            path.posix.join(path.posix.dirname(relSource), specifier)
          )
        : specifier;
    // Only the conventional package locations count: components/ui at
    // the project root or under src/. A same-shaped path elsewhere
    // (@/lib/components/ui, other-lib/components/ui) is the consumer's
    // own or another library's component, not the package one.
    const fromPackageUi =
      specifier === '@/components/ui' ||
      specifier.startsWith('@/components/ui/') ||
      specifier === '@/src/components/ui' ||
      specifier.startsWith('@/src/components/ui/') ||
      specifier === '~/components/ui' ||
      specifier.startsWith('~/components/ui/') ||
      specifier === 'atomsystem' ||
      specifier.startsWith('atomsystem/') ||
      resolvedSpecifier === 'components/ui' ||
      resolvedSpecifier.startsWith('components/ui/') ||
      resolvedSpecifier === 'src/components/ui' ||
      resolvedSpecifier.startsWith('src/components/ui/');
    // Symmetrically, a local component is claimed only when the
    // import is project-internal (relative, @/ or ~/ alias, subpath
    // import, or a baseUrl-style src/components path). A same-named
    // import from an external package ('some-ui-lib', '@scope/pkg')
    // is not the consumer's local component; claiming it would make
    // Figma sync instantiate the local one instead.
    const fromProject =
      specifier.startsWith('./') ||
      specifier.startsWith('../') ||
      specifier.startsWith('@/') ||
      specifier.startsWith('~/') ||
      specifier.startsWith('#') ||
      specifier.startsWith('/') ||
      specifier.startsWith('src/') ||
      specifier.startsWith('components/');
    const addLocal = (exportName: string) => {
      if (fromProject) add(localIdByExport.get(exportName));
    };
    for (const { imported, local, isDefault } of entries) {
      if (!new RegExp(`<${local}(?=[\\s/>])`).test(usageCode)) continue;
      if (!isDefault) {
        if (fromPackageUi) add(packageComponentIdForExport(imported));
        else addLocal(imported);
        continue;
      }
      // A default import's identity is the file it imports, not the
      // local name: `import Price from './PriceCard'` composes
      // price-card even though the local name matches nothing, and
      // `import Card from '@/components/ui/Button'` composes button,
      // not card. Resolve by the specifier's file (or its folder for
      // an index barrel) first; the local name is only a fallback
      // for a barrel whose path names no component.
      const segments = specifier.replace(/\.(tsx?|jsx?)$/i, '').split('/').filter(Boolean);
      const fileSegment =
        segments[segments.length - 1] === 'index'
          ? segments[segments.length - 2]
          : segments[segments.length - 1];
      const fileName = fileSegment ? toPascalCase(fileSegment) : '';
      if (fromPackageUi) {
        add(packageComponentIdForExport(fileName) ?? packageComponentIdForExport(imported));
      } else if (fromProject) {
        add(localIdByExport.get(fileName) ?? localIdByExport.get(imported));
      }
    }
    // Namespace imports compose through member tags: <UI.Button />.
    const namespace = clause.match(/\*\s+as\s+([A-Za-z_$][A-Za-z0-9_$]*)/);
    if (namespace) {
      const memberTag = new RegExp(
        `<${namespace[1]}\\.([A-Z][A-Za-z0-9]*)(?=[\\s/>])`,
        'g'
      );
      for (const member of usageCode.matchAll(memberTag)) {
        if (fromPackageUi) add(packageComponentIdForExport(member[1]));
        else addLocal(member[1]);
      }
    }
  }
  return composed;
}

/**
 * Recursively collects component candidate files under the discovery
 * dirs. Test/spec/story/index files and build/vendor dirs are
 * excluded; a symlinked dir/file escaping the project root is
 * reported through specErrors and skipped instead of silently
 * registering code from outside the project. Symlinks staying inside
 * the project are followed once (cycle-safe).
 */
function collectComponentFiles(
  cwd: string,
  relDirs: string[],
  specErrors: AtomSpecError[]
): { atomJsonFiles: string[]; tsxFiles: string[] } {
  const atomJsonFiles: string[] = [];
  const tsxFiles: string[] = [];
  let rootReal = path.resolve(cwd);
  try { rootReal = fs.realpathSync(cwd); } catch { /* keep resolved */ }
  const escapes = (abs: string): boolean => {
    try {
      const real = fs.realpathSync(abs);
      return real !== rootReal && !real.startsWith(`${rootReal}${path.sep}`);
    } catch {
      return false;
    }
  };
  const visitedDirs = new Set<string>();
  const walk = (relDir: string, isScanRoot: boolean) => {
    const absDir = path.join(cwd, relDir);
    let realDir: string;
    try { realDir = fs.realpathSync(absDir); } catch { return; }
    if (visitedDirs.has(realDir)) return;
    visitedDirs.add(realDir);
    let entries: fs.Dirent[];
    try { entries = fs.readdirSync(absDir, { withFileTypes: true }); } catch { return; }
    entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    for (const entry of entries) {
      const rel = `${relDir}/${entry.name}`;
      const abs = path.join(cwd, rel);
      let isDir = entry.isDirectory();
      let isFile = entry.isFile();
      if (entry.isSymbolicLink()) {
        try {
          const stat = fs.statSync(abs);
          isDir = stat.isDirectory();
          isFile = stat.isFile();
        } catch {
          continue; // broken link: not a component, as before
        }
        // A canonical package file shared by symlink from outside
        // the project (monorepo) stays readable for registration;
        // install writers still refuse to write through it. Local
        // discovery outside components/ui never follows escapes.
        const isSharedCanonicalFile =
          isFile &&
          Object.values(COMPONENT_MAP).some(
            (file) => rel.toLowerCase() === `components/ui/${file}`.toLowerCase()
          );
        if ((isDir || isFile) && escapes(abs) && !isSharedCanonicalFile) {
          if (isDir || /\.(tsx|atom\.json)$/i.test(entry.name)) {
            specErrors.push({
              file: rel,
              errors: [
                `${rel} is a symlink escaping the project root; ` +
                  'discovery does not register components from outside the project — ' +
                  'copy the file into the project or remove the link',
              ],
            });
          }
          continue;
        }
      }
      if (isDir) {
        if (EXCLUDED_SCAN_DIRS.has(entry.name)) continue;
        // Installed blocks have their own registry; discovering them as
        // components would double-register every block.
        if (isScanRoot && entry.name === 'blocks') continue;
        walk(rel, false);
        continue;
      }
      if (!isFile) continue;
      if (/\.(test|spec|stories)\.tsx$/i.test(entry.name)) continue;
      if (/^index\.(tsx|atom\.json)$/i.test(entry.name)) continue;
      if (entry.name.endsWith('.atom.json')) atomJsonFiles.push(rel);
      else if (entry.name.endsWith('.tsx')) tsxFiles.push(rel);
    }
  };
  for (const relDir of relDirs) walk(relDir, true);
  // Canonical components/ui files first so a local file colliding with
  // a package id is the one reported, never the installed original.
  const rank = (rel: string) => (rel.startsWith('components/ui/') ? 0 : 1);
  tsxFiles.sort((a, b) => rank(a) - rank(b) || (a < b ? -1 : a > b ? 1 : 0));
  atomJsonFiles.sort();
  return { atomJsonFiles, tsxFiles };
}

export function loadProjectRegistry(cwd: string): {
  registry: StudioRegistry;
  discoveredFiles: string[];
  localComponents: DiscoveredLocalComponent[];
  existsOnDisk: boolean;
  specErrors: AtomSpecError[];
  /** Legacy spellings normalized in memory for this read; persisting
   * them to tokens.json is the explicit Fix & Sync action. */
  migrationFixes: LegacySpecFix[];
} {
  const migrationFixes: LegacySpecFix[] = [];
  const ssotPath = path.join(cwd, TOKENS_SSOT_REL_PATH);
  const legacyPath = path.join(cwd, LEGACY_REGISTRY_REL_PATH);
  let existsOnDisk = false;
  let registry = buildBaselineRegistry(cwd);

  if (fs.existsSync(ssotPath)) {
    try {
      const raw = decodeAuthoredText(fs.readFileSync(ssotPath));
      if (raw && raw.trim()) {
        const parsed = parseJsonStrict(raw);
        if (isUnifiedTokensDocument(parsed)) {
          migrationFixes.push(...normalizeLegacySpecDocument(parsed));
          existsOnDisk = true;
          registry = AtomTokenSystem.fromDocument(parsed).toRegistry();
        }
      }
    } catch {
      // Fallback safely if unified tokens.json is temporarily malformed
    }
  }

  if (!existsOnDisk && fs.existsSync(legacyPath)) {
    try {
      const raw = decodeAuthoredText(fs.readFileSync(legacyPath));
      if (raw && raw.trim()) {
        const parsed = parseJsonStrict(raw) as Partial<StudioRegistry>;
        existsOnDisk = true;
        registry = {
          $schema:
            parsed.$schema ||
            'https://system.atomground.com/schemas/studio-registry.schema.json',
          version: parsed.version || readProjectVersion(cwd),
          updatedAt: parsed.updatedAt || new Date().toISOString(),
          activeThemeId: parsed.activeThemeId || 'ocean-blue',
          statusTokens:
            Array.isArray(parsed.statusTokens) && parsed.statusTokens.length > 0
              ? (parsed.statusTokens as SemanticStatusToken[])
              : INITIAL_SEMANTIC_STATUS_TOKENS,
          paletteVariables:
            Array.isArray(parsed.paletteVariables) && parsed.paletteVariables.length > 0
              ? (parsed.paletteVariables as PaletteVariable[])
              : INITIAL_PALETTE_VARIABLES,
          components:
            Array.isArray(parsed.components) && parsed.components.length > 0
              ? (parsed.components as StudioComponentDefinition[])
              : buildBaselineRegistry(cwd).components,
        };
      }
    } catch {
      // Fallback safely to baseline if legacy JSON is malformed
    }
  }

  // Legacy registry documents carry the same category aliases.
  for (const comp of registry.components) {
    const category = normalizeCategoryAlias(comp.category);
    if (category) {
      migrationFixes.push({
        path: `components.${comp.id}.category`,
        from: String(comp.category),
        to: category,
        description: `${comp.id} 카테고리 "${String(comp.category)}" → "${category}"`,
      });
      comp.category = category as typeof comp.category;
    }
  }

  const discoveredFiles: string[] = [];
  const specErrors: AtomSpecError[] = [];
  const localComponents: DiscoveredLocalComponent[] = [];
  const excludedIds = new Set(
    Array.isArray(registry.excludedComponentIds) ? registry.excludedComponentIds : []
  );
  // An unregistered local component stays out of the registry even if a
  // hand edit left its entry in the SSOT; package components cannot be
  // excluded (the baseline always offers them).
  if (excludedIds.size > 0) {
    registry.components = registry.components.filter(
      (c) => COMPONENT_MAP[c.id] || !excludedIds.has(c.id)
    );
  }

  // Recursive discovery over the manifest componentsDir + conventional
  // candidates (components/ui, src/components, components). A consumer
  // project keeping its own components under src/components/** (the
  // logsaver layout) was invisible to the old flat components/ui scan,
  // so its shell/layout components never reached the studio, the
  // manifest, or Figma sync.
  const { componentsRelDirs } = resolveManifestPaths(cwd);
  const { atomJsonFiles, tsxFiles } = collectComponentFiles(
    cwd,
    componentsRelDirs,
    specErrors
  );

  // 1. Merge any declarative *.atom.json component specs.
  const specFileById = new Map<string, string>();
  for (const relSpec of atomJsonFiles) {
    try {
      const rawSpec = parseJsonStrict(fs.readFileSync(path.join(cwd, relSpec))) as Record<string, unknown>;
      const specCategory = normalizeCategoryAlias(rawSpec?.category);
      if (specCategory) {
        migrationFixes.push({
          path: `${relSpec}:category`,
          from: String(rawSpec.category),
          to: specCategory,
          description: `${relSpec} 카테고리 "${String(rawSpec.category)}" → "${specCategory}"`,
        });
        rawSpec.category = specCategory;
      }
      const validation = validateSubmissionSpec(rawSpec);
      if (!validation.valid) {
        // Never drop a spec silently: the component would vanish from the
        // registry/manifest while every command still reports success.
        specErrors.push({ file: relSpec, errors: validation.errors });
        continue;
      }
      const firstSpec = specFileById.get(validation.spec.id);
      if (firstSpec) {
        specErrors.push({
          file: relSpec,
          errors: [
            `duplicate component spec id "${validation.spec.id}": ${firstSpec} and ${relSpec} both declare it, ` +
              'so only one is registered and edits to the other are silently ignored — rename or remove one spec',
          ],
        });
        continue;
      }
      specFileById.set(validation.spec.id, relSpec);
      discoveredFiles.push(relSpec);
      const pascal = toPascalCase(validation.spec.id);
      const specDir = relSpec.split('/').slice(0, -1).join('/');
      // Point at the designer's case-variant file when one exists,
      // not at a PascalCase name that is not on disk.
      const destName =
        caseVariantFile(path.join(cwd, specDir), `${pascal}.tsx`) ?? `${pascal}.tsx`;
      const def = specToStudioDefinition(validation.spec, `${specDir}/${destName}`);
      if (excludedIds.has(def.id) && !COMPONENT_MAP[def.id]) {
        localComponents.push({
          id: def.id,
          name: def.name,
          sourceFile: def.sourceFile ?? `${specDir}/${destName}`,
          registered: false,
          composedOf: [],
        });
        continue;
      }
      const idx = registry.components.findIndex((c) => c.id === def.id);
      if (idx >= 0) {
        const existing = registry.components[idx];
        registry.components[idx] = {
          ...existing,
          ...def,
          ...(existing.composedOf?.length ? { composedOf: existing.composedOf } : {}),
        };
      } else {
        registry.components.push(def);
      }
      if (!COMPONENT_MAP[def.id]) {
        localComponents.push({
          id: def.id,
          name: def.name,
          sourceFile: def.sourceFile ?? `${specDir}/${destName}`,
          registered: true,
          composedOf: [],
        });
      }
    } catch (err) {
      specErrors.push({
        file: relSpec,
        errors: [`Invalid JSON: ${err instanceof Error ? err.message : String(err)}`],
      });
    }
  }

  // 2. Scan *.tsx files and ensure every component is represented.
  interface TsxCandidate {
    relSource: string;
    id: string;
    exportName: string;
    code: string;
    isLocal: boolean;
  }
  const candidates: TsxCandidate[] = [];
  const fileById = new Map<string, string>();
  for (const relSource of tsxFiles) {
    const fileName = relSource.split('/').pop()!;
    const base = fileName.replace(/\.tsx$/i, '');
    const fileRawId = toKebabCase(base);
    const fileResolvedId = resolveStudioComponentId(fileRawId);
    const isUiDir = relSource.startsWith('components/ui/');
    let code: string;
    try {
      code = decodeAuthoredText(fs.readFileSync(path.join(cwd, relSource)));
    } catch {
      continue;
    }
    const hostedHere = registry.components.filter((c) => c.sourceFile === relSource);
    const exportNames = exportedComponentNames(code);
    const expectedFileExport = toPascalCase(fileResolvedId);
    // A consumer's local component is often only default-exported
    // (`export default function PriceCard`, `export default
    // PriceCard`, anonymous arrow). Outside components/ui that is a
    // real component to register with a default import; inside
    // components/ui the package contract is a named export, so a
    // default-only file stays the missing-export error below.
    const defaultExport = isUiDir ? null : componentCodeDefaultExport(code);
    let exportKind: 'default' | undefined;
    let primaryExport: string | undefined;
    if (exportNames.includes(expectedFileExport)) {
      primaryExport = expectedFileExport;
    } else if (defaultExport?.name === expectedFileExport) {
      primaryExport = expectedFileExport;
      exportKind = 'default';
    } else if (defaultExport?.name) {
      primaryExport = defaultExport.name;
      exportKind = 'default';
    } else if (defaultExport) {
      // Anonymous default export: the file name is the identity
      // (kebab-case files included), and it is the file's main
      // component ahead of any named helper.
      primaryExport = expectedFileExport;
      exportKind = 'default';
    } else if (exportNames[0]) {
      primaryExport = exportNames[0];
    }
    if (!primaryExport && hostedHere.length === 0) {
      // Outside components/ui a .tsx with no component export is a
      // helper module, not a broken component. Inside components/ui
      // every file is registered by name, so a missing export stays
      // the spec error it always was.
      if (!isUiDir) continue;
      discoveredFiles.push(relSource);
      const existingIdx = registry.components.findIndex(
        (c) => c.id === fileResolvedId || c.id === fileRawId
      );
      const expectedName =
        existingIdx >= 0
          ? registeredExportName(registry.components[existingIdx])
          : expectedFileExport;
      // Alias files (SideMenu.tsx `export * from './Sidebar'`) export
      // the registered name through a re-export chain; they are package
      // plumbing, not a missing export.
      if (uiFileExportsName(path.dirname(path.join(cwd, relSource)), fileName, expectedName)) {
        discoveredFiles.push(relSource);
        continue;
      }
      const syntaxError = codeSyntaxError(code, 'tsx');
      specErrors.push({
        file: relSource,
        errors: [
          syntaxError
            ? `${relSource} has a syntax error (${syntaxError}); ` +
              'plan codegen imports the registered component from this file, so the ' +
              'generated screen would fail to build — fix the syntax or remove the file'
            : `${relSource} does not export "${expectedName}" as a named value export; ` +
              `plan codegen imports { ${expectedName} } from this file, so the registered ` +
              'component would fail to build — export it by that name ' +
              `(e.g. "export function ${expectedName}() { ... }") or rename the file`,
        ],
      });
      continue;
    }
    // Inside components/ui the file name is the registration identity:
    // Ghost.tsx exporting Other is a broken Ghost, not a new local
    // "other" component. A case-variant file (metricbadge.tsx
    // exporting MetricBadge) keeps the export's id. Outside
    // components/ui the exported component names the local component.
    let exportName: string;
    let id: string;
    if (hostedHere.length > 0) {
      exportName = primaryExport ?? registeredExportName(hostedHere[0]);
      id = hostedHere[0].id;
    } else if (isUiDir) {
      id = fileResolvedId;
      exportName = fileResolvedId === 'radio' ? 'RadioGroup' : expectedFileExport;
      if (primaryExport && primaryExport.toLowerCase() === base.toLowerCase()) {
        // Case-variant file: the export name is accepted, but the
        // auto-discovered id stays file-derived (metricbadge) so a
        // later submit of metric-badge adopts this file instead of
        // colliding with its own auto-registration.
        exportName = primaryExport;
      }
    } else {
      exportName = primaryExport!;
      id =
        exportName === expectedFileExport
          ? fileResolvedId
          : resolveStudioComponentId(toKebabCase(exportName));
    }
    const canonicalFile = COMPONENT_MAP[id];
    const isCanonical =
      Boolean(canonicalFile) &&
      relSource.toLowerCase() === `components/ui/${canonicalFile}`.toLowerCase();
    // Alias files inside components/ui (SideMenu.tsx re-exporting
    // Sidebar) are legitimate package plumbing, not local components.
    const isUiAlias = isUiDir && Boolean(canonicalFile) && !isCanonical && fileRawId !== id;
    const isLocal = !canonicalFile;
    discoveredFiles.push(relSource);

    // Two files mapping to the same component id (same name in
    // different folders, or a local file shadowing a package id)
    // register only the first one scanned; edits to the other never
    // reach the registry while sync/check report success. Report
    // through specErrors so sync/manifest/check fail instead.
    const firstFile = fileById.get(id);
    if (firstFile && !isUiAlias) {
      specErrors.push({
        file: relSource,
        errors: [
          `duplicate component files for "${id}": ${firstFile} and ${relSource} both map to the same component id, ` +
            'so only one is registered and edits to the other are silently ignored — rename or remove one file',
        ],
      });
      continue;
    }
    if (!isUiAlias) fileById.set(id, relSource);

    if (canonicalFile && !isCanonical && !isUiAlias && hostedHere.length === 0) {
      specErrors.push({
        file: relSource,
        errors: [
          `${relSource} defines "${exportName}", which collides with the package component "${id}" ` +
            `(installed at components/ui/${canonicalFile}); registering the local file under the package id ` +
            'would silently replace the package component in the manifest and Figma sync — ' +
            'rename the local component or remove the file',
        ],
      });
      continue;
    }

    const syntaxError = codeSyntaxError(code, 'tsx');
    if (syntaxError) {
      specErrors.push({
        file: relSource,
        errors: [
          `${relSource} has a syntax error (${syntaxError}); ` +
            'plan codegen imports the registered component from this file, so the ' +
            'generated screen would fail to build — fix the syntax or remove the file',
        ],
      });
    } else {
      // Shared files (Typography/Layout) must export each registered
      // name they host; alias files must re-export the resolved name.
      const expectedNames =
        hostedHere.length > 0
          ? hostedHere.map(registeredExportName)
          : [exportName];
      for (const expectedName of expectedNames) {
        // A default-only local component has no named export to
        // check; plan codegen default-imports it (manifest
        // exportKind), so demanding a named export would fail
        // sync/check on a valid consumer file.
        if (
          exportKind !== 'default' &&
          !uiFileExportsName(path.dirname(path.join(cwd, relSource)), fileName, expectedName)
        ) {
          specErrors.push({
            file: relSource,
            errors: [
              `${relSource} does not export "${expectedName}" as a named value export; ` +
                `plan codegen imports { ${expectedName} } from this file, so the registered ` +
                'component would fail to build — export it by that name ' +
                `(e.g. "export function ${expectedName}() { ... }") or rename the file`,
            ],
          });
        }
      }
    }

    if (isLocal && excludedIds.has(id)) {
      localComponents.push({
        id,
        name: `${exportName} (${id})`,
        sourceFile: relSource,
        registered: false,
        composedOf: [],
        ...(exportKind ? { exportKind } : {}),
      });
      candidates.push({ relSource, id, exportName, code, isLocal });
      continue;
    }

    const existingIdx = registry.components.findIndex((c) => c.id === id);
    if (existingIdx >= 0) {
      const existing = registry.components[existingIdx];
      if (
        isLocal &&
        existing.sourceFile &&
        existing.sourceFile !== relSource &&
        fs.existsSync(path.join(cwd, existing.sourceFile))
      ) {
        specErrors.push({
          file: relSource,
          errors: [
            `duplicate component files for "${id}": ${existing.sourceFile} is already registered ` +
              `and ${relSource} also maps to the same component id, so edits to one are silently ` +
              'ignored — rename or remove one file',
          ],
        });
        continue;
      }
      if (
        canonicalFile &&
        isCanonical &&
        existing.sourceFile &&
        existing.sourceFile.toLowerCase() !== relSource.toLowerCase()
      ) {
        // A typo'd SSOT sourceFile for a built-in (Buton.tsx) would
        // mark the installed component uninstalled while add installs
        // to the canonical path regardless. Report instead of
        // silently following the rename.
        specErrors.push({
          file: relSource,
          errors: [
            `"${id}" is registered with sourceFile ${existing.sourceFile}, but the installed ` +
              `package file is ${relSource}; fix the sourceFile in the SSOT or the component ` +
              'reads as uninstalled',
          ],
        });
      } else if (!existing.sourceFile) {
        existing.sourceFile = relSource;
      } else if (
        // The registered file was renamed/moved (MetricBadge.tsx ->
        // metric-badge.tsx, or into a subfolder): follow the file that
        // exists instead of leaving sourceFile pointing at the deleted
        // path. Alias files never move it, and a registered file that
        // still exists (the duplicate case above) is not overridden.
        existing.id === id &&
        existing.sourceFile !== relSource &&
        !isUiAlias &&
        !fs.existsSync(path.join(cwd, existing.sourceFile))
      ) {
        existing.sourceFile = relSource;
      }
      if (isLocal) existing.origin = 'local';
      candidates.push({ relSource, id, exportName, code, isLocal });
      if (isLocal) {
        localComponents.push({
          id,
          name: existing.name,
          sourceFile: relSource,
          registered: true,
          composedOf: [],
          ...(exportKind ? { exportKind } : {}),
        });
      }
      continue;
    }

    // A file already registered as another component's source
    // (Heading/Text/Eyebrow share Typography.tsx) is not a new
    // auto-discovered component named after the file.
    if (hostedHere.length > 0) continue;

    registry.components.push({
      id,
      name: `${exportName} (${id})`,
      category: /Shell|Layout|Navbar|Sidebar|Header|Footer|Page/.test(exportName)
        ? 'Layout'
        : 'Form',
      description: `${relSource}에서 자동 감지된 컴포넌트`,
      types: DEFAULT_COMPONENT_TYPES[id] || [
        {
          id: 'standard',
          name: 'Standard (표준형)',
          description: '시스템 토큰에 바인딩된 기본 외형',
          whenToUse: '일반적인 UI 배치 및 기본 인터랙션에 사용합니다.',
        },
      ],
      supportedStatuses: ['default', 'hover', 'active', 'focus', 'disabled'],
      properties: [
        { key: 'background', label: '배경 색상 (Background)', category: 'color', defaultPaletteId: '--atom-palette-white' },
        { key: 'textColor', label: '텍스트 색상 (Text Color)', category: 'color', defaultPaletteId: '--atom-palette-gray-900' },
        { key: 'borderColor', label: '테두리 색상 (Border Color)', category: 'color', defaultPaletteId: '--atom-palette-gray-200' },
        { key: 'borderRadius', label: '모서리 곡률 (Border Radius)', category: 'radius', defaultPaletteId: '--atom-radius-md' },
        { key: 'padding', label: '내부 패딩 (Padding)', category: 'spacing', defaultPaletteId: '--atom-space-4' },
      ],
      variables: [
        {
          id: 'default',
          name: '기본 (Default)',
          description: `${exportName} 기본 시맨틱 스타일`,
          tokenBindings: {
            background: '--atom-palette-white',
            textColor: '--atom-palette-gray-900',
            borderColor: '--atom-palette-gray-200',
            borderRadius: '--atom-radius-md',
            padding: '--atom-space-4',
          },
        },
      ],
      sourceFile: relSource,
      autoDiscovered: true,
      origin: 'local',
    });
    candidates.push({ relSource, id, exportName, code, isLocal });
    localComponents.push({
      id,
      name: `${exportName} (${id})`,
      sourceFile: relSource,
      registered: true,
      composedOf: [],
      ...(exportKind ? { exportKind } : {}),
    });
  }

  // composedOf needs the full local id set first (a shell composes a
  // sibling local search box), so it is resolved after the scan.
  const registeredIds = new Set(registry.components.map((c) => c.id));
  const localIdByExport = new Map<string, string>();
  for (const candidate of candidates) {
    if (candidate.isLocal && registeredIds.has(candidate.id)) {
      localIdByExport.set(candidate.exportName, candidate.id);
    }
  }
  for (const candidate of candidates) {
    if (!candidate.isLocal) continue;
    const composedOf = detectComposedOf(candidate.code, localIdByExport, candidate.relSource).filter(
      (depId) => depId !== candidate.id && registeredIds.has(depId)
    );
    const comp = registry.components.find((c) => c.id === candidate.id);
    if (comp) {
      if (composedOf.length > 0) comp.composedOf = composedOf;
      else delete comp.composedOf;
    }
    const local = localComponents.find(
      (c) => c.id === candidate.id && c.sourceFile === candidate.relSource
    );
    if (local) local.composedOf = composedOf;
  }

  // A built-in component's sourceFile is not a free choice: `add` installs
  // to components/ui/<canonical file> and plan codegen imports from there.
  // A typo'd registration (components/ui/Buton.tsx) therefore never matches
  // the installed file — the manifest reports installed:false with no
  // source hash while check/doctor pass, so Figma sync and studio previews
  // silently treat a present component as absent. Report it through the
  // same specErrors channel as invalid *.atom.json specs. A case-variant
  // file name is the designer's own file and stays valid.
  if (existsOnDisk) {
    const registryFile = fs.existsSync(ssotPath)
      ? 'tokens/tokens.json'
      : 'tokens/studio.registry.json';
    for (const comp of registry.components) {
      const axisErrors = componentRegistrationErrors(comp);
      if (axisErrors.length > 0) {
        specErrors.push({ file: registryFile, errors: axisErrors });
      }
      const canonicalFile = COMPONENT_MAP[comp.id];
      if (!canonicalFile) {
        // An auto-discovered registration exists only because its file
        // was scanned in components/ui. Deleting or renaming that file
        // left the registration in the SSOT forever: sync/check passed,
        // the manifest and AI instructions kept offering the ghost, and
        // plan validation accepted it while generated imports pointed
        // at a file that is gone. Report it instead of silently
        // pruning, so customized bindings are never dropped without a
        // decision. Built-ins (not installed yet) and spec-registered
        // components (submit/studio, which may precede the code file in
        // the Figma-first flow) are not flagged.
        if (comp.autoDiscovered) {
          const source = (comp.sourceFile ?? '').replace(/\\/g, '/');
          let sourceIsFile = false;
          if (source) {
            try {
              sourceIsFile = fs.statSync(path.join(cwd, source)).isFile();
            } catch {
              sourceIsFile = false;
            }
          }
          if (!sourceIsFile) {
            specErrors.push({
              file: registryFile,
              errors: [
                `component "${comp.id}" was auto-discovered from "${source || '(missing sourceFile)'}" but that file no longer exists; ` +
                  'the registry, manifest and AI instructions keep offering a component whose generated import cannot build — ' +
                  `restore the file, or remove the "${comp.id}" entry from ${registryFile} if the component was deleted or renamed`,
              ],
            });
          }
        }
        continue;
      }
      const expected = `components/ui/${canonicalFile}`;
      const actual = (comp.sourceFile ?? '').replace(/\\/g, '/');
      if (actual.toLowerCase() !== expected.toLowerCase()) {
        specErrors.push({
          file: registryFile,
          errors: [
            `component "${comp.id}" sourceFile "${actual || '(missing)'}" does not match the installed path "${expected}"; ` +
              'the manifest would report it uninstalled even after `atomsystem add` — fix sourceFile in the SSOT',
          ],
        });
      }
    }
  }

  return { registry, discoveredFiles, localComponents, existsOnDisk, specErrors, migrationFixes };
}

function stripDelimitedCustomStyles(cssText: string): string {
  const startIdx = cssText.indexOf(STUDIO_CUSTOM_STYLES_START);
  if (startIdx === -1) return cssText;
  const endIdx = cssText.indexOf(STUDIO_CUSTOM_STYLES_END, startIdx);
  if (endIdx === -1) {
    return cssText.slice(0, startIdx).trimEnd();
  }
  const before = cssText.slice(0, startIdx).trimEnd();
  const after = cssText.slice(endIdx + STUDIO_CUSTOM_STYLES_END.length).trimStart();
  return after ? `${before}\n\n${after}` : before;
}

/**
 * Persists the unified SSOT document (`tokens/tokens.json`) covering `palette`, `theme`,
 * and `components`, and compiles `css/atom-ui.css` while preserving `Universal Component Classes`
 * and keeping registered component styles idempotent.
 */
export function saveProjectRegistry(
  cwd: string,
  registry: StudioRegistry,
  options?: { tokensJson?: string; cssString?: string; confineToProject?: boolean }
): { filesWritten: string[]; registry: StudioRegistry; templateErrors: string[]; specErrors: AtomSpecError[] } {
  // Malformed on-disk SSOT first: a registry loaded from a shape-wrong
  // legacy file carries its wrong-typed entries, and the shape guard
  // below would blame the payload instead of naming the file to fix.
  const malformedFiles = findMalformedSsotFiles(cwd);
  if (malformedFiles.length > 0) {
    throw new Error(malformedSsotMessage(malformedFiles));
  }
  // Shape guard: a caller-supplied registry (POST /api/studio/save) that is
  // `{}`/`[]`/wrong-typed used to normalize to zero components + defaults
  // and overwrite the SSOT behind a success response, and a shape-wrong
  // tokensJson string was written verbatim. Refuse before any write.
  const isRecord = (v: unknown): v is Record<string, unknown> =>
    typeof v === 'object' && v !== null && !Array.isArray(v);
  if (!isRecord(registry)) {
    throw new Error('Invalid registry: expected an object with components/statusTokens/paletteVariables arrays. tokens/tokens.json was not changed.');
  }
  for (const field of ['components', 'statusTokens', 'paletteVariables'] as const) {
    const value = registry[field];
    if (!Array.isArray(value) || value.some((entry) => !isRecord(entry))) {
      throw new Error(`Invalid registry: "${field}" must be an array of objects. tokens/tokens.json was not changed.`);
    }
  }
  if (
    registry.excludedComponentIds !== undefined &&
    (!Array.isArray(registry.excludedComponentIds) ||
      registry.excludedComponentIds.some((id) => typeof id !== 'string' || !id))
  ) {
    throw new Error('Invalid registry: "excludedComponentIds" must be an array of component ids. tokens/tokens.json was not changed.');
  }
  if (
    registry.themes !== undefined &&
    (!Array.isArray(registry.themes) || registry.themes.some((entry) => !isRecord(entry)))
  ) {
    throw new Error('Invalid registry: "themes" must be an array of objects when present. tokens/tokens.json was not changed.');
  }
  let parsedTokensJson: UnifiedTokensDocument | null = null;
  if (options?.tokensJson && options.tokensJson.trim()) {
    let parsed: unknown;
    try {
      parsed = parseJsonStrict(options.tokensJson);
    } catch {
      throw new Error('Invalid tokensJson: not valid JSON. tokens/tokens.json was not changed.');
    }
    if (!isUnifiedTokensDocument(parsed)) {
      throw new Error('Invalid tokensJson: expected the unified tokens shape (palette.color/spacing/radius, theme.semantic/presets, components). tokens/tokens.json was not changed.');
    }
    parsedTokensJson = parsed;
  }
  const blocked = blockedDestinations(cwd, REGISTRY_SAVE_DESTINATIONS);
  if (blocked.length > 0) {
    throw new Error(blockedSaveMessage(blocked));
  }
  // Server write paths (studio save/sync/install/submit/import) confine
  // writes to the project root, like the gateway and MCP paths: a
  // destination symlinked outside (AGENTS.md -> ~/notes/AGENTS.md,
  // tokens/tokens.json linked out) used to be overwritten behind a
  // success response naming only the project-relative path. The CLI
  // keeps the shared-symlink policy, so this is opt-in per caller.
  if (options?.confineToProject) {
    const outside = destinationsOutsideProject(cwd, REGISTRY_SAVE_DESTINATIONS);
    if (outside.length > 0) {
      throw new Error(blockedSaveMessage(outside));
    }
  }
  const baseDocument = readExistingBaseDocument(cwd);
  // A caller-supplied tokensJson is validated but never written (the
  // document is rendered from the registry + base SSOT below); an
  // emptied-section copy still signals a stale/partial studio payload,
  // so refuse it like the registry guards below.
  if (parsedTokensJson) {
    const emptied = findEmptiedTokenSections(baseDocument, parsedTokensJson);
    if (emptied.length > 0) {
      throw new Error(`Invalid tokensJson: ${emptiedTokenSectionsMessage(emptied)}`);
    }
  }
  // Semantic guard, same wipe class as the shape guard above: a
  // stale/partial payload whose components failed to load carries
  // `components: []`, which used to save behind success and erase every
  // registered component from the SSOT + manifest (after which every
  // plan fails with unknown-component). Duplicate ids likewise kept
  // only one entry silently. Refuse before any write; deleting every
  // component is not a studio operation.
  const existingComponentCount = Object.keys(baseDocument.components ?? {}).length;
  if (registry.components.length === 0 && existingComponentCount > 0) {
    throw new Error(
      `Invalid registry: "components" is empty but the SSOT registers ${existingComponentCount} components; refusing to erase them. Reload the studio and save again. tokens/tokens.json was not changed.`
    );
  }
  // Empty palette/status arrays are the same stale-payload class: they
  // used to fall back to the packaged defaults below, silently
  // discarding the designer's custom token values behind success.
  const existingPaletteCount = Object.keys(baseDocument.palette?.color ?? {}).length;
  if (registry.paletteVariables.length === 0 && existingPaletteCount > 0) {
    throw new Error(
      `Invalid registry: "paletteVariables" is empty but the SSOT defines ${existingPaletteCount} palette colors; refusing to reset them to defaults. Reload the studio and save again. tokens/tokens.json was not changed.`
    );
  }
  const existingStatusCount = Object.keys(baseDocument.theme?.semantic ?? {}).length;
  if (registry.statusTokens.length === 0 && existingStatusCount > 0) {
    throw new Error(
      `Invalid registry: "statusTokens" is empty but the SSOT defines ${existingStatusCount} semantic tokens; refusing to reset them to defaults. Reload the studio and save again. tokens/tokens.json was not changed.`
    );
  }
  for (const field of ['components', 'paletteVariables', 'statusTokens', 'themes'] as const) {
    const seen = new Set<string>();
    for (const entry of registry[field] ?? []) {
      const id = (entry as { id?: unknown }).id;
      if (typeof id !== 'string' || !id) continue;
      if (seen.has(id)) {
        throw new Error(
          `Invalid registry: duplicate id "${id}" in "${field}"; ids must be unique. tokens/tokens.json was not changed.`
        );
      }
      seen.add(id);
    }
  }
  // Two ids whose PascalCase names differ only by case (my-button ->
  // MyButton.tsx, mybutton -> Mybutton.tsx) are one file on
  // macOS/Windows, and ids colliding with a registered export name
  // (radio-group vs radio's RadioGroup export) make the barrel's
  // export * ambiguous. Either registration saved behind success and
  // only failed the next check. Refuse before any write.
  const pascalOwners = new Map<string, string>();
  for (const comp of registry.components) {
    const id = (comp as { id?: unknown }).id;
    if (typeof id !== 'string' || !id) continue;
    for (const key of new Set([
      toPascalCase(id).toLowerCase(),
      registeredExportName(comp as StudioComponentDefinition).toLowerCase(),
    ])) {
      const owner = pascalOwners.get(key);
      if (owner && owner !== id) {
        throw new Error(
          `Invalid registry: component ids "${owner}" and "${id}" collide as ` +
            `"${toPascalCase(id)}" (PascalCase names differing only by case are the same ` +
            'file on macOS/Windows, and a shared export name makes the barrel ambiguous); ' +
            'choose a distinct id. tokens/tokens.json was not changed.'
        );
      }
      pascalOwners.set(key, id);
    }
  }
  // Same axis defects as the SSOT load gate: a studio save payload must
  // not write a registration that the next load would reject.
  const axisErrors = registry.components.flatMap((comp) =>
    componentRegistrationErrors(comp as StudioComponentDefinition)
  );
  if (axisErrors.length > 0) {
    throw new Error(
      `Invalid registry: ${axisErrors.join('; ')}. tokens/tokens.json was not changed.`
    );
  }
  const resolvedBrand = registry.brand || baseDocument.brand;
  const normalizedRegistry: StudioRegistry = {
    $schema:
      registry.$schema || 'https://system.atomground.com/schemas/studio-registry.schema.json',
    version: registry.version || readProjectVersion(cwd),
    // Preserve the existing stamp first; it is only bumped below when the
    // document actually changes. Stamping `now` unconditionally made every
    // build rewrite tokens.json -> manifest contentHash -> stale AI
    // instruction blocks (CI release gate failure on a clean checkout).
    updatedAt: registry.updatedAt || baseDocument.updatedAt || new Date().toISOString(),
    activeThemeId: registry.activeThemeId || 'ocean-blue',
    ...(resolvedBrand ? { brand: resolvedBrand } : {}),
    statusTokens:
      registry.statusTokens && registry.statusTokens.length > 0
        ? registry.statusTokens
        : INITIAL_SEMANTIC_STATUS_TOKENS,
    paletteVariables:
      registry.paletteVariables && registry.paletteVariables.length > 0
        ? registry.paletteVariables
        : INITIAL_PALETTE_VARIABLES,
    components: registry.components || [],
    ...(registry.themes && registry.themes.length > 0 ? { themes: registry.themes } : {}),
    ...(registry.excludedComponentIds !== undefined
      ? { excludedComponentIds: registry.excludedComponentIds }
      : baseDocument.excludedComponentIds?.length
        ? { excludedComponentIds: baseDocument.excludedComponentIds }
        : {}),
  };

  const filesWritten: string[] = [];
  const tokensDir = path.join(cwd, 'tokens');
  if (!fs.existsSync(tokensDir)) {
    fs.mkdirSync(tokensDir, { recursive: true });
  }

  // 1. Write unified SSOT tokens/tokens.json (palette -> theme -> components)
  const renderTokensJson = (updatedAt: string) => {
    const rendered = exportStudioToTokensJson(
      normalizedRegistry.paletteVariables,
      normalizedRegistry.components,
      normalizedRegistry.statusTokens,
      {
        activeThemeId: normalizedRegistry.activeThemeId,
        themes: normalizedRegistry.themes,
        brand: normalizedRegistry.brand,
        excludedComponentIds: normalizedRegistry.excludedComponentIds,
        baseDocument,
        version: normalizedRegistry.version,
        updatedAt,
      }
    );
    // A theme switch / brand import changes the active preset while
    // the rendered semantic layer still describes the previous
    // theme; materialize that stale state instead of refusing the
    // save. A changed semantic leaf stays diverged and is refused
    // below, so a real semantic edit is never discarded silently.
    const doc = JSON.parse(rendered);
    return reconcileSemanticPresetDivergence(doc, baseDocument).length > 0
      ? `${JSON.stringify(doc, null, 2)}\n`
      : rendered;
  };
  // Always render from the registry + the project's existing SSOT, never
  // write a caller-supplied tokensJson verbatim: the studio UI renders
  // its copy from the packaged defaults, so writing it reset every
  // section the registry cannot represent (brand, name, and the
  // shadow/layout/breakpoint/motion palette groups) to defaults behind
  // a success response. The registry carries every studio edit; the
  // caller copy is still shape/emptied-section validated above.
  let formattedTokensJson = renderTokensJson(normalizedRegistry.updatedAt);

  // Bump updatedAt only on a real content change (ignoring the stamp
  // itself), so repeated saves/builds are byte-identical when nothing
  // changed and the manifest hash stays stable.
  {
    const existingPath = path.join(cwd, TOKENS_SSOT_REL_PATH);
    let existingRaw = '';
    try {
      existingRaw = decodeAuthoredText(fs.readFileSync(existingPath));
    } catch {
      existingRaw = '';
    }
    if (existingRaw.trim()) {
      const stripStamp = (raw: string) => {
        try {
          const doc = JSON.parse(stripUtf8Bom(raw));
          delete doc.updatedAt;
          return JSON.stringify(doc);
        } catch {
          return raw;
        }
      };
      if (stripStamp(existingRaw) !== stripStamp(formattedTokensJson)) {
        normalizedRegistry.updatedAt = new Date().toISOString();
        formattedTokensJson = renderTokensJson(normalizedRegistry.updatedAt);
      }
    }
  }

  // Compile BEFORE writing anything: the token compiler rejects values
  // that would escape their CSS declaration, but the old catch fell back
  // to the caller-supplied cssString / unvalidated exportStudioToCSS and
  // wrote the injected tokens.json + CSS behind a success response.
  // A document that does not compile is refused with nothing written,
  // exactly like POST /api/tokens.
  let generatedBase: string;
  let customStylesBlock: string;
  try {
    // A semantic edit the active preset overrides would re-emit the
    // preset value behind a successful save; refuse before writing,
    // like POST /api/tokens and build:tokens already do.
    const divergence = findSemanticPresetDivergence(JSON.parse(formattedTokensJson));
    if (divergence.length > 0) {
      throw new Error(semanticPresetDivergenceMessage(divergence));
    }
    generatedBase = compileTokensToCss(JSON.parse(formattedTokensJson));
    // Custom styles validate component/type ids and bindings the token
    // compiler does not see; compute them before writing so a refusal
    // leaves tokens.json untouched too.
    const activeTheme = normalizedRegistry.themes?.find(
      (t) => t.id === normalizedRegistry.activeThemeId
    );
    customStylesBlock = exportStudioCustomComponentStyles(
      normalizedRegistry.components,
      activeTheme
    );
  } catch (err) {
    throw new Error(
      `Invalid tokens: ${err instanceof Error ? err.message : 'CSS compilation failed'} tokens/tokens.json was not changed.`
    );
  }

  const tokensJsonPath = path.join(cwd, TOKENS_SSOT_REL_PATH);
  fs.writeFileSync(tokensJsonPath, formattedTokensJson, 'utf-8');
  filesWritten.push('tokens/tokens.json');

  writeBundledCssAssets(cwd, generatedBase, { customStylesBlock });
  filesWritten.push('css/tokens.css', 'css/atom-ui.css');

  // 3. Refresh atom.manifest.json so studio/AI/templates/Figma naming stay
  //    linked to the files just written (hashes make later drift visible).
  const manifestResult = writeAtomManifest(cwd, normalizedRegistry);
  filesWritten.push(manifestResult.relPath);

  // 4. Keep generated AI instruction blocks in sync with the manifest just
  //    written; otherwise any manifest change (e.g. during build:lib on a
  //    clean checkout) leaves AGENTS.md/CLAUDE.md/.cursorrules/GEMINI.md
  //    stale and the release gate fails. Missing files are not created.
  const refreshed = refreshAiInstructions(
    manifestResult.manifest,
    (file) => {
      try {
        return decodeAuthoredText(fs.readFileSync(path.join(cwd, file)));
      } catch {
        return null;
      }
    },
    (file, content) => fs.writeFileSync(path.join(cwd, file), content, 'utf-8')
  );
  for (const status of refreshed) {
    if (status.updated) filesWritten.push(status.file);
  }

  // The manifest/AI guides just regenerated list every registered
  // component as usable; if a component file on disk cannot build,
  // the save must say so instead of plain success (same contract as
  // /api/studio/sync, which already returns specErrors).
  const { specErrors } = loadProjectRegistry(cwd);
  return {
    filesWritten,
    registry: normalizedRegistry,
    templateErrors: manifestResult.templateErrors,
    specErrors,
  };
}

/**
 * Validates and submits a standardized AI Component Specification:
 * 1) Validates schema [Type · Variable · Status]
 * 2) Scaffolds `components/ui/<PascalName>.tsx`
 * 3) Exports in `components/ui/index.ts`
 * 4) Updates SSOT `tokens/tokens.json` & recompiles `css/atom-ui.css`.
 */
export function submitComponentSpec(
  cwd: string,
  rawSpec: unknown,
  options?: {
    confineToProject?: boolean;
    /**
     * Run every refusal check and return before scaffolding or saving.
     * Batch importers preflight all specs this way so a later spec's
     * refusal cannot land after earlier specs (or the brand theme and
     * source rewrites around them) were already written.
     */
    dryRun?: boolean;
    /** Variables sibling specs in the same batch will generate. */
    extraDeclaredVariables?: Iterable<string>;
  }
): {
  success: boolean;
  errors?: string[];
  component?: StudioComponentDefinition;
  registry?: StudioRegistry;
  filesWritten?: string[];
  /** Invalid component files / dropped templates the save regenerated
   *  the manifest + AI guides around; reported, not hidden. */
  specErrors?: AtomSpecError[];
  templateErrors?: string[];
} {
  const validation = validateSubmissionSpec(rawSpec);
  if (!validation.valid) {
    return { success: false, errors: validation.errors };
  }

  // Refuse before scaffolding anything: with a malformed SSOT the registry
  // save below would fail after the component file was already written.
  const malformedFiles = findMalformedSsotFiles(cwd);
  if (malformedFiles.length > 0) {
    return { success: false, errors: [malformedSsotMessage(malformedFiles)] };
  }

  const spec = validation.spec;

  // The componentCode named-export check is textual, so syntactically
  // broken code (`export function RatingChip( {`) registered into the
  // SSOT, barrel and manifest behind a success result, and only the
  // next `atomsystem check` reported the syntax error submit itself
  // had created. Broken customCss was appended verbatim to
  // css/atom-ui.css and check still passed. Parse both before writing
  // anything (dryRun preflight included).
  const syntaxErrors: string[] = [];
  if (spec.componentCode?.trim()) {
    const syntaxError = codeSyntaxError(spec.componentCode, 'tsx');
    if (syntaxError) {
      syntaxErrors.push(
        `Field "componentCode" has a syntax error (${syntaxError}); ` +
          'the scaffolded component file would not build. Nothing was written. ' +
          'Fix the code and submit again.'
      );
    }
  }
  if (spec.customCss?.trim()) {
    const syntaxError = cssBraceSyntaxError(spec.customCss) ?? codeSyntaxError(spec.customCss, 'css');
    if (syntaxError) {
      syntaxErrors.push(
        `Field "customCss" has a syntax error (${syntaxError}); ` +
          'it is appended verbatim to css/atom-ui.css. Nothing was written. ' +
          'Fix the CSS and submit again.'
      );
    }
  }
  if (syntaxErrors.length > 0) {
    return { success: false, errors: syntaxErrors };
  }

  // An id that is already registered is a collision, not an update:
  // upserting it silently replaced the existing registration (e.g. an
  // AI spec reusing "button" destroyed Button's types/variants, and
  // every template using them then failed check) behind a success
  // banner. Replacing a registration must be explicit via
  // overwriteCode, the same opt-in that already gates overwriting the
  // component file. Refuse before scaffolding anything.
  // Only a registry actually saved in this project counts as existing:
  // with no SSOT on disk loadProjectRegistry returns the built-in
  // baseline seed, and treating the seed as a registration refused the
  // first import into a fresh project (analyze --import of the
  // project's own button), where replacing the seed is the point.
  const { registry: currentRegistry, existsOnDisk } = loadProjectRegistry(cwd);
  const existing = existsOnDisk
    ? currentRegistry.components.find((c) => c.id === spec.id)
    : undefined;
  if (existing && !spec.overwriteCode) {
    return {
      success: false,
      errors: [
        `Component id "${spec.id}" is already registered ("${existing.name}"). ` +
          `Nothing was written. Choose a new id for a new component, or set "overwriteCode": true ` +
          `in the spec to intentionally replace the existing registration and component file.`,
      ],
    };
  }

  // A distinct id whose PascalCase name differs only by case from a
  // registered component (mybutton after my-button) scaffolds onto the
  // same file on macOS/Windows: without componentCode the existing
  // file was kept and the new registration pointed at an export that
  // does not exist (check failed on the SSOT submit just created);
  // with componentCode it overwrote the first component. Colliding
  // with a registered export name (radio-group vs radio's RadioGroup)
  // is the same false success through the barrel. Refuse before
  // scaffolding anything; overwriteCode only replaces the same id.
  const pascalNameForCollision = toPascalCase(spec.id);
  const pascalCollision = currentRegistry.components.find(
    (c) =>
      c.id !== spec.id &&
      (toPascalCase(c.id).toLowerCase() === pascalNameForCollision.toLowerCase() ||
        registeredExportName(c).toLowerCase() === pascalNameForCollision.toLowerCase()) &&
      // Adoption exception: an auto-discovered entry exists only
      // because the designer's case-variant file (metricbadge.tsx)
      // was scanned; submitting its proper id (metric-badge) replaces
      // that entry below instead of colliding with it.
      !(
        c.autoDiscovered &&
        (c.sourceFile ?? '').split('/').pop()?.toLowerCase() ===
          `${pascalNameForCollision}.tsx`.toLowerCase()
      )
  );
  if (pascalCollision) {
    return {
      success: false,
      errors: [
        `Component id "${spec.id}" collides with registered component "${pascalCollision.id}": ` +
          `"${pascalNameForCollision}" differs from "${registeredExportName(pascalCollision)}" ` +
          'only by case or not at all, so both would share one components/ui file on ' +
          'macOS/Windows and one export name in the barrel. Nothing was written. ' +
          'Choose a distinct id.',
      ],
    };
  }

  // A binding to a nonexistent --atom- variable used to register
  // successfully, compile to var(--atom-color-does-not-exist), and only
  // fail the next `atomsystem check` — submit itself created the broken
  // SSOT behind a success result. Resolve every --atom- reference in
  // the spec against the variables the current SSOT declares (plus the
  // component-token variables this registration itself generates)
  // before scaffolding anything. Consumer-owned variables outside the
  // --atom- namespace stay allowed, matching the check audit.
  const baseDocument = readExistingBaseDocument(cwd);
  const declaredVariables = collectDeclaredCssVariables(baseDocument);
  for (const variable of options?.extraDeclaredVariables ?? []) {
    declaredVariables.add(variable);
  }
  for (const variable of spec.variables) {
    for (const prop of Object.keys(variable.tokenBindings)) {
      declaredVariables.add(`--atom-${spec.id}-${variable.id}-${prop}`);
    }
  }
  const unknownRefs: string[] = [];
  const checkSpecRef = (field: string, ref: string) => {
    if (!ref.startsWith('--atom-') || declaredVariables.has(ref)) return;
    const near = nearestName(ref, [...declaredVariables]);
    unknownRefs.push(
      `${field} "${ref}" is not a registered token variable.${near ? ` Did you mean "${near}"?` : ''}`
    );
  };
  spec.variables.forEach((variable, idx) => {
    for (const [prop, ref] of Object.entries(variable.tokenBindings)) {
      checkSpecRef(`variables[${idx}].tokenBindings.${prop}`, ref);
    }
    // Type-scoped bindings compile to the same var(...) declarations,
    // so an unregistered or category-mismatched reference there breaks
    // the surface exactly like one in tokenBindings.
    for (const [typeId, bindings] of Object.entries(variable.typeBindings ?? {})) {
      for (const [prop, ref] of Object.entries(bindings)) {
        checkSpecRef(`variables[${idx}].typeBindings.${typeId}.${prop}`, ref);
      }
    }
  });
  (spec.properties ?? []).forEach((property, idx) => {
    checkSpecRef(`properties[${idx}].defaultPaletteId`, property.defaultPaletteId);
  });
  // Existence is not enough: a spacing property defaulting to a color
  // token (split/grid/stack gap -> --atom-palette-gray-200) registered
  // clean and compiled to a gap declaration the browser drops. Judge
  // each property default, and each variable binding, against the
  // pointed-at token's $type. Bindings whose key has no property still
  // carry the default property set's category for that key
  // (background/textColor/borderColor=color, borderRadius=radius,
  // paddingX/paddingY=spacing): the shipped schema template omits
  // properties, so registration derives those defaults from the first
  // variable's bindings, and judging only spec.properties let a
  // background bound to a spacing token scaffold the component file +
  // barrel export before the registry compile failed — an orphan
  // exported component behind a "nothing was changed" error, which a
  // later unrelated submit then absorbed into the SSOT.
  const categoryByKey = new Map((spec.properties ?? []).map((p) => [p.key, p.category]));
  const defaultCategoryByKey = new Map(
    buildDefaultPropertiesForSpec(spec).map((p) => [p.key, p.category])
  );
  const checkCategory = (field: string, category: unknown, ref: string) => {
    const mismatch = findPropertyCategoryMismatch(baseDocument, category, ref);
    if (!mismatch) return;
    unknownRefs.push(
      `${field} "${ref}" is a ${mismatch.actualType} token, but category ` +
        `"${mismatch.category}" requires a ${mismatch.expectedType} token; ` +
        'the compiled declaration would be dropped by the browser.'
    );
  };
  (spec.properties ?? []).forEach((property, idx) => {
    checkCategory(`properties[${idx}].defaultPaletteId`, property.category, property.defaultPaletteId);
  });
  spec.variables.forEach((variable, idx) => {
    for (const [prop, ref] of Object.entries(variable.tokenBindings)) {
      checkCategory(
        `variables[${idx}].tokenBindings.${prop}`,
        categoryByKey.get(prop) ?? defaultCategoryByKey.get(prop),
        ref
      );
    }
    for (const [typeId, bindings] of Object.entries(variable.typeBindings ?? {})) {
      for (const [prop, ref] of Object.entries(bindings)) {
        checkCategory(
          `variables[${idx}].typeBindings.${typeId}.${prop}`,
          categoryByKey.get(prop) ?? defaultCategoryByKey.get(prop),
          ref
        );
      }
    }
  });
  if (unknownRefs.length > 0) {
    return {
      success: false,
      errors: [...unknownRefs, 'Nothing was written. Bind only registered token variables of the matching category.'],
    };
  }

  const pascalName = toPascalCase(spec.id);
  const uiDir = path.join(cwd, 'components', 'ui');
  // An existing case-variant file (metricbadge.tsx beside the scaffolded
  // MetricBadge.tsx) is the designer's component file: scaffolding the
  // PascalCase name beside it creates a pair git cannot check out on
  // macOS/Windows, so resolve the destination to the variant and keep
  // it, exactly like CLI `add` and studio install-components.
  const destName = caseVariantFile(uiDir, `${pascalName}.tsx`) ?? `${pascalName}.tsx`;
  // A same-basename module already in components/ui (rating-chip.ts)
  // shadows the scaffolded .tsx in extensionless resolution, so the
  // barrel would re-export that file instead of the component behind a
  // success result. Refuse before writing anything.
  const basenameCollision = moduleBasenameCollision(uiDir, destName);
  if (basenameCollision) {
    return {
      success: false,
      errors: [
        `components/ui/${basenameCollision} already exists and would shadow components/ui/${destName} ` +
          `in extensionless imports (the barrel's './${pascalName}' resolves ${basenameCollision} first), ` +
          `so the component would never be exported. Nothing was written. ` +
          `Rename or move ${basenameCollision}, or choose a distinct component id.`,
      ],
    };
  }
  // Destination shape before scaffolding: a blocked component/barrel
  // or save destination used to surface as a raw EISDIR/ENOTDIR stack
  // after earlier files were already written.
  const blocked = [
    ...blockedDestinations(cwd, [
      `components/ui/${destName}`,
      'components/ui/index.ts',
      ...REGISTRY_SAVE_DESTINATIONS,
    ]),
    ...(options?.confineToProject
      ? destinationsOutsideProject(cwd, [
          `components/ui/${destName}`,
          'components/ui/index.ts',
          ...REGISTRY_SAVE_DESTINATIONS,
        ])
      : []),
  ];
  if (blocked.length > 0) {
    return { success: false, errors: [blockedSaveMessage(blocked)] };
  }
  if (options?.dryRun) {
    return { success: true, component: specToStudioDefinition(spec, `components/ui/${destName}`) };
  }
  if (!fs.existsSync(uiDir)) {
    fs.mkdirSync(uiDir, { recursive: true });
  }

  const filesWritten: string[] = [];
  const componentRelPath = `components/ui/${destName}`;
  const componentAbsPath = path.join(uiDir, destName);

  // 1. Write React component TSX if new or explicit overwrite requested
  if (!fs.existsSync(componentAbsPath) || spec.componentCode || spec.overwriteCode) {
    const tsxCode = spec.componentCode ? `${spec.componentCode.trimEnd()}\n` : generateComponentTsx(spec);
    fs.writeFileSync(componentAbsPath, tsxCode, 'utf-8');
    filesWritten.push(componentRelPath);
  }

  // 2. Ensure barrel export in components/ui/index.ts (actual file name,
  //    so a kept case-variant is what the barrel points at)
  if (ensureUiBarrelExport(uiDir, destName.replace(/\.tsx$/i, ''))) {
    filesWritten.push('components/ui/index.ts');
  }

  // 3. Upsert into Project SSOT Registry and recompile artifacts
  const { registry } = loadProjectRegistry(cwd);
  const newDef = specToStudioDefinition(spec, componentRelPath);

  // Adoption: drop the auto-discovered entry for the same file
  // (metricbadge from metricbadge.tsx) that this registration
  // replaces; keeping both wrote two ids sharing one file/export
  // into the SSOT, which the next check then failed.
  registry.components = registry.components.filter(
    (c) =>
      !(
        c.autoDiscovered &&
        c.id !== newDef.id &&
        c.sourceFile === componentRelPath &&
        toPascalCase(c.id).toLowerCase() === pascalName.toLowerCase()
      )
  );
  const existingIdx = registry.components.findIndex((c) => c.id === newDef.id);
  if (existingIdx >= 0) {
    registry.components[existingIdx] = newDef;
  } else {
    registry.components.push(newDef);
  }

  const saveResult = saveProjectRegistry(cwd, registry, {
    confineToProject: options?.confineToProject,
  });
  return {
    success: true,
    component: newDef,
    registry: saveResult.registry,
    filesWritten: [...filesWritten, ...saveResult.filesWritten],
    specErrors: saveResult.specErrors,
    templateErrors: saveResult.templateErrors,
  };
}
