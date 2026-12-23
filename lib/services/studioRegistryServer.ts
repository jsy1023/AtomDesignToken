import { ATOM_VERSION } from '../version';
import fs from 'fs';
import path from 'path';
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
  ensureUiBarrelExport,
  generateComponentTsx,
  toKebabCase,
  toPascalCase,
  validateSubmissionSpec,
} from './componentScaffold';
import {
  atomTokens,
  AtomTokenSystem,
  isUnifiedTokensDocument,
  UNIFIED_TOKENS_DOCUMENT,
  UnifiedTokensDocument,
} from '../tokens';

export const TOKENS_SSOT_REL_PATH = path.join('tokens', 'tokens.json');
export const REGISTRY_REL_PATH = TOKENS_SSOT_REL_PATH;
const LEGACY_REGISTRY_REL_PATH = path.join('tokens', 'studio.registry.json');
import { writeBundledCssAssets } from './cssBundleWriter';
import { writeAtomManifest } from './atomManifest';
import { AI_INSTRUCTION_TARGETS, refreshAiInstructions } from './aiInstructions';
import { blockedDestinations } from './destinationShape';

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
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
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
      const raw = fs.readFileSync(ssotPath, 'utf-8');
      if (raw && raw.trim()) {
        const parsed = JSON.parse(raw);
        if (isUnifiedTokensDocument(parsed)) {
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
      const raw = fs.readFileSync(path.join(cwd, relPath), 'utf-8');
      return raw.trim() ? raw : null;
    } catch {
      return null;
    }
  };

  const ssotRaw = readNonEmpty(TOKENS_SSOT_REL_PATH);
  if (ssotRaw !== null) {
    try {
      if (isUnifiedTokensDocument(JSON.parse(ssotRaw))) return [];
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
      const parsed: unknown = JSON.parse(legacyRaw);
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

export function loadProjectRegistry(cwd: string): {
  registry: StudioRegistry;
  discoveredFiles: string[];
  existsOnDisk: boolean;
  specErrors: AtomSpecError[];
} {
  const ssotPath = path.join(cwd, TOKENS_SSOT_REL_PATH);
  const legacyPath = path.join(cwd, LEGACY_REGISTRY_REL_PATH);
  let existsOnDisk = false;
  let registry = buildBaselineRegistry(cwd);

  if (fs.existsSync(ssotPath)) {
    try {
      const raw = fs.readFileSync(ssotPath, 'utf-8');
      if (raw && raw.trim()) {
        const parsed = JSON.parse(raw);
        if (isUnifiedTokensDocument(parsed)) {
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
      const raw = fs.readFileSync(legacyPath, 'utf-8');
      if (raw && raw.trim()) {
        const parsed = JSON.parse(raw) as Partial<StudioRegistry>;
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

  const uiDir = path.join(cwd, 'components', 'ui');
  const discoveredFiles: string[] = [];
  const specErrors: AtomSpecError[] = [];

  // A regular file at components/ui is a broken project shape (doctor
  // reports it as unfixable); scanning it crashed every registry load
  // with a raw ENOTDIR stack instead of discovering nothing.
  if (fs.existsSync(uiDir) && fs.statSync(uiDir).isDirectory()) {
    const entries = fs.readdirSync(uiDir, { withFileTypes: true });

    // 1. Merge any declarative *.atom.json component specs in components/ui/
    for (const entry of entries) {
      if (!isFileEntry(uiDir, entry) || !entry.name.endsWith('.atom.json')) continue;
      const specPath = path.join(uiDir, entry.name);
      try {
        const rawSpec = JSON.parse(fs.readFileSync(specPath, 'utf-8'));
        const validation = validateSubmissionSpec(rawSpec);
        if (validation.valid) {
          const pascal = toPascalCase(validation.spec.id);
          // Point at the designer's case-variant file when one exists,
          // not at a PascalCase name that is not on disk.
          const destName = caseVariantFile(uiDir, `${pascal}.tsx`) ?? `${pascal}.tsx`;
          const def = specToStudioDefinition(validation.spec, `components/ui/${destName}`);
          const idx = registry.components.findIndex((c) => c.id === def.id);
          if (idx >= 0) {
            registry.components[idx] = { ...registry.components[idx], ...def };
          } else {
            registry.components.push(def);
          }
          discoveredFiles.push(`components/ui/${entry.name}`);
        } else {
          // Never drop a spec silently: the component would vanish from the
          // registry/manifest while every command still reports success.
          specErrors.push({ file: `components/ui/${entry.name}`, errors: validation.errors });
        }
      } catch (err) {
        specErrors.push({
          file: `components/ui/${entry.name}`,
          errors: [`Invalid JSON: ${err instanceof Error ? err.message : String(err)}`],
        });
      }
    }

    // 2. Scan *.tsx files and ensure every UI component is represented in the registry
    for (const entry of entries) {
      if (!isFileEntry(uiDir, entry) || !entry.name.endsWith('.tsx')) continue;
      const base = entry.name.replace(/\.tsx$/i, '');
      if (base.toLowerCase() === 'index') continue;

      const rawId = toKebabCase(base);
      const resolvedId = resolveStudioComponentId(rawId);
      const relSource = `components/ui/${entry.name}`;
      discoveredFiles.push(relSource);

      const existingIdx = registry.components.findIndex(
        (c) => c.id === resolvedId || c.id === rawId
      );
      // A file already registered as another component's source
      // (Heading/Text/Eyebrow share Typography.tsx) is not a new
      // auto-discovered component named after the file.
      if (existingIdx < 0
        && registry.components.some((c) => c.sourceFile === relSource)) {
        continue;
      }
      if (existingIdx >= 0) {
        if (!registry.components[existingIdx].sourceFile) {
          registry.components[existingIdx].sourceFile = relSource;
        }
        continue;
      }

      registry.components.push({
        id: resolvedId,
        name: `${base} (${resolvedId})`,
        category: 'Form',
        description: `components/ui/${entry.name}에서 자동 감지된 컴포넌트`,
        types: DEFAULT_COMPONENT_TYPES[resolvedId] || [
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
            description: `${base} 기본 시맨틱 스타일`,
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
      });
    }
  }

  return { registry, discoveredFiles, existsOnDisk, specErrors };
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
  options?: { tokensJson?: string; cssString?: string }
): { filesWritten: string[]; registry: StudioRegistry; templateErrors: string[] } {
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
  if (registry.themes !== undefined && !Array.isArray(registry.themes)) {
    throw new Error('Invalid registry: "themes" must be an array when present. tokens/tokens.json was not changed.');
  }
  if (options?.tokensJson && options.tokensJson.trim()) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(options.tokensJson);
    } catch {
      throw new Error('Invalid tokensJson: not valid JSON. tokens/tokens.json was not changed.');
    }
    if (!isUnifiedTokensDocument(parsed)) {
      throw new Error('Invalid tokensJson: expected the unified tokens shape (palette.color/spacing/radius, theme.semantic/presets, components). tokens/tokens.json was not changed.');
    }
  }
  const blocked = blockedDestinations(cwd, REGISTRY_SAVE_DESTINATIONS);
  if (blocked.length > 0) {
    throw new Error(blockedSaveMessage(blocked));
  }
  const baseDocument = readExistingBaseDocument(cwd);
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
  };

  const filesWritten: string[] = [];
  const tokensDir = path.join(cwd, 'tokens');
  if (!fs.existsSync(tokensDir)) {
    fs.mkdirSync(tokensDir, { recursive: true });
  }

  // 1. Write unified SSOT tokens/tokens.json (palette -> theme -> components)
  const renderTokensJson = (updatedAt: string) =>
    exportStudioToTokensJson(
      normalizedRegistry.paletteVariables,
      normalizedRegistry.components,
      normalizedRegistry.statusTokens,
      {
        activeThemeId: normalizedRegistry.activeThemeId,
        themes: normalizedRegistry.themes,
        brand: normalizedRegistry.brand,
        baseDocument,
        version: normalizedRegistry.version,
        updatedAt,
      }
    );
  let formattedTokensJson =
    options?.tokensJson && options.tokensJson.trim()
      ? options.tokensJson
      : renderTokensJson(normalizedRegistry.updatedAt);

  // Bump updatedAt only on a real content change (ignoring the stamp
  // itself), so repeated saves/builds are byte-identical when nothing
  // changed and the manifest hash stays stable.
  if (!(options?.tokensJson && options.tokensJson.trim())) {
    const existingPath = path.join(cwd, TOKENS_SSOT_REL_PATH);
    let existingRaw = '';
    try {
      existingRaw = fs.readFileSync(existingPath, 'utf-8');
    } catch {
      existingRaw = '';
    }
    if (existingRaw.trim()) {
      const stripStamp = (raw: string) => {
        try {
          const doc = JSON.parse(raw);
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
        return fs.readFileSync(path.join(cwd, file), 'utf-8');
      } catch {
        return null;
      }
    },
    (file, content) => fs.writeFileSync(path.join(cwd, file), content, 'utf-8')
  );
  for (const status of refreshed) {
    if (status.updated) filesWritten.push(status.file);
  }

  return {
    filesWritten,
    registry: normalizedRegistry,
    templateErrors: manifestResult.templateErrors,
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
  rawSpec: unknown
): {
  success: boolean;
  errors?: string[];
  component?: StudioComponentDefinition;
  registry?: StudioRegistry;
  filesWritten?: string[];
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
  const pascalName = toPascalCase(spec.id);
  const uiDir = path.join(cwd, 'components', 'ui');
  // An existing case-variant file (metricbadge.tsx beside the scaffolded
  // MetricBadge.tsx) is the designer's component file: scaffolding the
  // PascalCase name beside it creates a pair git cannot check out on
  // macOS/Windows, so resolve the destination to the variant and keep
  // it, exactly like CLI `add` and studio install-components.
  const destName = caseVariantFile(uiDir, `${pascalName}.tsx`) ?? `${pascalName}.tsx`;
  // Destination shape before scaffolding: a blocked component/barrel
  // or save destination used to surface as a raw EISDIR/ENOTDIR stack
  // after earlier files were already written.
  const blocked = blockedDestinations(cwd, [
    `components/ui/${destName}`,
    'components/ui/index.ts',
    ...REGISTRY_SAVE_DESTINATIONS,
  ]);
  if (blocked.length > 0) {
    return { success: false, errors: [blockedSaveMessage(blocked)] };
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

  const existingIdx = registry.components.findIndex((c) => c.id === newDef.id);
  if (existingIdx >= 0) {
    registry.components[existingIdx] = newDef;
  } else {
    registry.components.push(newDef);
  }

  const saveResult = saveProjectRegistry(cwd, registry);
  return {
    success: true,
    component: newDef,
    registry: saveResult.registry,
    filesWritten: [...filesWritten, ...saveResult.filesWritten],
  };
}
