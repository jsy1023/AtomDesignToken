import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type { StudioRegistry } from '../data/studioData';
import { resolveComponentAlias } from '../../packages/figma-plugin/src/componentAliases';
import { resolveTokenAlias, tokenSuffixCandidates } from '../../packages/figma-plugin/src/tokenAliases';
import { didYouMean } from '../../packages/figma-plugin/src/nameSuggestion';
import { parsePlanOptions } from '../../packages/figma-plugin/src/planOptions';

/**
 * atom.manifest.json — the small, deterministic contract that links the
 * local token studio, the actual project files, AI agents, templates and
 * Figma naming. The SSOT for design values stays `tokens/tokens.json`;
 * the manifest is a generated index over it (never hand-edited), so the
 * studio and AI tools can discover paths/components/templates without
 * guessing, and drift between the index and the project is detectable
 * via content hashes.
 */
export const ATOM_MANIFEST_REL_PATH = 'atom.manifest.json';
export const ATOM_TEMPLATES_REL_DIR = 'templates';
export const ATOM_MANIFEST_SCHEMA_VERSION = 1;

export interface ManifestComponent {
  id: string;
  name: string;
  category: string;
  sourcePath: string | null;
  /** false in a general project until `atomsystem add <id>` installs the file. */
  installed: boolean;
  sourceHash: string | null;
  props: string[];
  variants: string[];
  types: string[];
  statuses: string[];
  /** Registered child slots; 'default' accepts plan/template children. */
  slots: string[];
  /** variableId -> propertyKey -> token id (e.g. --atom-color-primary) */
  tokenBindings: Record<string, Record<string, string>>;
  tokenRefs: string[];
  /**
   * sha256 over the resolved SSOT values of `tokenRefs`. Bindings alone only
   * name variables, so without this a token *value* change (e.g. palette
   * blue-500) would leave the component fingerprint unchanged and Figma sync
   * would report `unchanged` even though the design value moved.
   */
  tokenValueHash: string;
  figma: {
    componentSetName: string;
    variantProperties: { variant: string[]; type: string[] };
  };
}

export interface ManifestTemplate {
  id: string;
  name: string;
  path: string;
  hash: string;
  componentRefs: string[];
  tokenRefs: string[];
  /** Template body as a composition plan, so Figma/studio can start from it without reading project files. */
  plan: AtomTemplateFile;
}

export interface AtomManifest {
  $schema: string;
  schemaVersion: number;
  name: string;
  version: string;
  generatedBy: string;
  studio: { port: number };
  /** Styling mode chosen at init: Tailwind utilities or atom CSS only. */
  styling: { tailwind: boolean };
  ssot: { tokens: string };
  outputs: { css: string[]; componentsDir: string; templatesDir: string };
  tokens: { ids: string[] };
  components: ManifestComponent[];
  templates: ManifestTemplate[];
  /** sha256 of every tracked project file, keyed by relative path. */
  hashes: Record<string, string>;
  /** sha256 over the canonical manifest without this field. */
  contentHash: string;
}

export interface TemplateNode {
  component: string;
  props?: Record<string, unknown>;
  layout?: Record<string, unknown>;
  tokenRefs?: string[];
  children?: TemplateNode[];
  slots?: Record<string, TemplateNode[]>;
}

export interface AtomTemplateFile {
  id: string;
  name: string;
  description?: string;
  layout?: Record<string, unknown>;
  tokenRefs?: string[];
  root: TemplateNode;
}

export interface ManifestDriftReport {
  ok: boolean;
  manifestExists: boolean;
  changedPaths: string[];
  missingPaths: string[];
  templateErrors: string[];
  expectedContentHash: string;
  actualContentHash: string | null;
}

const COMMON_COMPONENT_PROPS = [
  'variant',
  'variable',
  'componentType',
  'type',
  'size',
  'status',
  'children',
  'className',
];

/**
 * Semantic content props a composition plan may set per component.
 * Without these the manifest only registered styling axes
 * (variant/type/size/status), so a plan could not say what a form field
 * is for: every template generated unlabeled blank inputs (the login
 * template produced two identical empty <Input />s — no label, no
 * email/password type, no name/autocomplete), which is unusable and
 * inaccessible. `inputType` is the plan spelling for the HTML input
 * type because plan `type` already means the design type.
 */
export const COMPONENT_CONTENT_PROPS: Record<string, string[]> = {
  // `buttonType` is the plan spelling for the HTML button type (plan
  // `type` is the design type); without it a plan could not mark the
  // login button as the form's submit button.
  button: ['buttonType'],
  input: ['label', 'placeholder', 'name', 'autoComplete', 'inputType', 'required', 'disabled', 'helperText', 'error'],
  textarea: ['label', 'placeholder', 'name', 'required', 'disabled', 'rows', 'maxLength', 'helperText', 'error'],
  select: ['label', 'aria-label', 'name', 'placeholder', 'disabled', 'options', 'helperText', 'error'],
  combobox: ['label', 'aria-label', 'name', 'placeholder', 'disabled', 'options', 'helperText', 'error'],
  'date-picker': ['label', 'aria-label', 'name', 'required', 'disabled', 'min', 'max', 'helperText', 'error'],
  checkbox: ['label', 'description', 'name', 'required', 'disabled', 'error'],
  switch: ['label', 'aria-label', 'name', 'disabled'],
  radio: ['name', 'aria-label', 'disabled', 'options'],
  'toggle-group': ['label', 'name', 'disabled', 'options'],
  slider: ['label', 'aria-label', 'name', 'disabled', 'min', 'max', 'step', 'helperText', 'error'],
  'token-select': ['label', 'aria-label', 'name', 'placeholder', 'disabled', 'helperText', 'error'],
  rating: ['label', 'name', 'max', 'disabled'],
  // Dialogs: title names the panel, trigger labels the built-in open
  // button — without them a plan could not say how the dialog opens.
  modal: ['title', 'trigger', 'aria-label'],
  sheet: ['title', 'trigger', 'aria-label'],
  offcanvas: ['title', 'trigger', 'aria-label', 'description'],
};

/**
 * Components whose React API hosts child nodes. Only these may receive
 * plan/template `children` (default slot) or named `slots`; leaf
 * components (button, badge, input...) take text via props.children.
 */
export const COMPONENT_SLOTS: Record<string, string[]> = {
  alert: ['default'],
  card: ['default'],
  container: ['default'],
  layout: ['default'],
  modal: ['default'],
  nav: ['default'],
  navbar: ['default'],
  offcanvas: ['default'],
  sheet: ['default'],
  sidebar: ['default'],
  tabs: ['default'],
  toast: ['default'],
};

function sha256(content: string | Buffer): string {
  return crypto.createHash('sha256').update(content).digest('hex');
}

// Studio endpoints rebuild the manifest on many requests (~35ms measured,
// mostly re-reading/hashing tracked files and re-parsing the SSOT). Cache
// keyed by (path, mtimeMs, size) so unchanged files are not re-read, while
// any edit (mtime or size change) invalidates immediately.
interface StatKeyed<T> {
  mtimeMs: number;
  size: number;
  value: T;
}
const fileHashCache = new Map<string, StatKeyed<string>>();
const tokensDocumentCache = new Map<string, StatKeyed<unknown>>();
export const manifestCacheStats = { hashHits: 0, hashMisses: 0, docHits: 0, docMisses: 0 };
export function clearManifestCaches(): void {
  fileHashCache.clear();
  tokensDocumentCache.clear();
  manifestCacheStats.hashHits = 0;
  manifestCacheStats.hashMisses = 0;
  manifestCacheStats.docHits = 0;
  manifestCacheStats.docMisses = 0;
}

function hashFileIfExists(absPath: string): string | null {
  try {
    const stat = fs.statSync(absPath);
    if (!stat.isFile()) return null;
    const cached = fileHashCache.get(absPath);
    if (cached && cached.mtimeMs === stat.mtimeMs && cached.size === stat.size) {
      manifestCacheStats.hashHits += 1;
      return cached.value;
    }
    manifestCacheStats.hashMisses += 1;
    const hash = sha256(fs.readFileSync(absPath));
    fileHashCache.set(absPath, { mtimeMs: stat.mtimeMs, size: stat.size, value: hash });
    return hash;
  } catch {
    return null;
  }
}

/** Parsed tokens/tokens.json, cached by mtime+size; null when absent/malformed. */
function readTokensDocument(cwd: string): unknown {
  const tokensPath = path.join(cwd, 'tokens', 'tokens.json');
  try {
    const stat = fs.statSync(tokensPath);
    const cached = tokensDocumentCache.get(tokensPath);
    if (cached && cached.mtimeMs === stat.mtimeMs && cached.size === stat.size) {
      manifestCacheStats.docHits += 1;
      return cached.value;
    }
    manifestCacheStats.docMisses += 1;
    const parsed: unknown = JSON.parse(fs.readFileSync(tokensPath, 'utf-8'));
    tokensDocumentCache.set(tokensPath, { mtimeMs: stat.mtimeMs, size: stat.size, value: parsed });
    return parsed;
  } catch {
    return null;
  }
}

/** Canonical JSON: recursively sorted keys, so generation is deterministic. */
export function canonicalStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalStringify).join(',')}]`;
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return `{${entries
    .map(([k, v]) => `${JSON.stringify(k)}:${canonicalStringify(v)}`)
    .join(',')}}`;
}

function toPosix(relPath: string): string {
  return relPath.split(path.sep).join('/');
}

function pascalCase(id: string): string {
  return id
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
}

function collectTokenIdsFromDocument(node: unknown, into: Set<string>): void {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    node.forEach((item) => collectTokenIdsFromDocument(item, into));
    return;
  }
  const record = node as Record<string, unknown>;
  if (typeof record.variable === 'string' && record.variable.startsWith('--')) {
    into.add(record.variable);
  }
  Object.values(record).forEach((value) => collectTokenIdsFromDocument(value, into));
}

function collectTokenIds(cwd: string, registry: StudioRegistry): string[] {
  const ids = new Set<string>();
  for (const variable of registry.paletteVariables || []) {
    if (variable.id) ids.add(variable.id);
  }
  for (const token of registry.statusTokens || []) {
    [token.id, token.paletteId, token.hoverPaletteId, token.subtlePaletteId].forEach(
      (id) => id && ids.add(id)
    );
  }
  // Semantic variables (e.g. --atom-color-primary-subtle) live only in the
  // SSOT document, so index every `variable` leaf of tokens/tokens.json.
  const document = readTokensDocument(cwd);
  if (document) collectTokenIdsFromDocument(document, ids);
  // Malformed SSOT is reported elsewhere; manifest keeps registry ids.
  return [...ids].sort();
}

/**
 * Resolves every `variable` leaf of the SSOT document to its literal value,
 * following DTCG references (`{palette.color.blue.500}`) and `var(--x)`
 * aliases. Used for per-component `tokenValueHash`, so a value-only token
 * change is visible to consumers (Figma sync) that otherwise only see
 * binding names. Unresolvable tokens map to null rather than throwing:
 * malformed SSOT is reported by drift/template validation elsewhere.
 */
export function collectResolvedTokenValues(cwd: string): Map<string, string | null> {
  const byVariable = new Map<string, unknown>();
  const byPath = new Map<string, unknown>();
  const document = readTokensDocument(cwd);
  if (!document) return new Map();
  const walk = (node: unknown, trail: string[]): void => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      node.forEach((item) => walk(item, trail));
      return;
    }
    const record = node as Record<string, unknown>;
    if ('$value' in record) {
      byPath.set(trail.join('.'), record.$value);
      if (typeof record.variable === 'string' && record.variable.startsWith('--')) {
        byVariable.set(record.variable, record.$value);
      }
    }
    for (const [key, value] of Object.entries(record)) {
      walk(value, [...trail, key]);
    }
  };
  walk(document, []);

  const resolve = (raw: unknown, depth: number): string | null => {
    if (raw === null || raw === undefined || depth > 16) return null;
    if (typeof raw === 'object') {
      // Structured DTCG values (e.g. typography composites): resolve each
      // field recursively and canonicalize, so changing fontSize/lineHeight
      // changes the hash instead of collapsing to "[object Object]".
      if (Array.isArray(raw)) {
        return canonicalStringify(raw.map((item) => resolve(item, depth + 1)));
      }
      return canonicalStringify(
        Object.fromEntries(
          Object.entries(raw as Record<string, unknown>).map(([key, value]) => [
            key,
            resolve(value, depth + 1),
          ])
        )
      );
    }
    if (typeof raw !== 'string') return String(raw);
    const reference = raw.match(/^\{(.+)\}$/);
    if (reference) return resolve(byPath.get(reference[1]), depth + 1);
    const alias = raw.match(/^var\(\s*(--[\w-]+)\s*(?:,[^)]*)?\)$/);
    if (alias) return resolve(byVariable.get(alias[1]), depth + 1);
    return raw;
  };

  const resolved = new Map<string, string | null>();
  for (const [variable, raw] of byVariable) {
    resolved.set(variable, resolve(raw, 0));
  }
  return resolved;
}

export function listTemplateFiles(cwd: string): string[] {
  const dir = path.join(cwd, ATOM_TEMPLATES_REL_DIR);
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) return [];
  return fs
    .readdirSync(dir)
    .filter((name) => name.endsWith('.template.json'))
    .sort()
    .map((name) => `${ATOM_TEMPLATES_REL_DIR}/${name}`);
}

function readTemplateFile(
  cwd: string,
  relPath: string
): { template: AtomTemplateFile | null; error?: string } {
  try {
    const parsed = JSON.parse(fs.readFileSync(path.join(cwd, relPath), 'utf-8'));
    if (!parsed || typeof parsed !== 'object' || typeof parsed.id !== 'string' || !parsed.root) {
      return { template: null, error: `${relPath}: template must have string "id" and a "root" node` };
    }
    return { template: parsed as AtomTemplateFile };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'parse error';
    return { template: null, error: `${relPath}: ${msg}` };
  }
}

function collectTemplateRefs(
  node: TemplateNode | undefined,
  componentRefs: Set<string>,
  tokenRefs: Set<string>
): void {
  if (!node || typeof node !== 'object') return;
  if (typeof node.component === 'string') componentRefs.add(node.component);
  (node.tokenRefs || []).forEach((ref) => tokenRefs.add(ref));
  for (const [key, value] of Object.entries(node.layout || {})) {
    if (key.endsWith('Token') && typeof value === 'string') tokenRefs.add(value);
  }
  for (const value of Object.values(node.props || {})) {
    if (typeof value === 'string' && value.startsWith('--')) tokenRefs.add(value);
  }
  (node.children || []).forEach((child) => collectTemplateRefs(child, componentRefs, tokenRefs));
  Object.values(node.slots || {}).forEach((slotNodes) =>
    (slotNodes || []).forEach((child) => collectTemplateRefs(child, componentRefs, tokenRefs))
  );
}

/**
 * Validates one template composition against the manifest contract:
 * every referenced component, prop, variant/type value and token must
 * exist. This is what makes templates a first-class layer instead of
 * example code that silently drifts from the component registry.
 */
export function validateTemplate(
  template: AtomTemplateFile,
  components: ManifestComponent[],
  tokenIds: string[],
  relPath = `templates/${template.id}.template.json`
): string[] {
  const errors: string[] = [];
  const byId = new Map(components.map((c) => [c.id, c]));
  const knownTokens = new Set(tokenIds);

  // Token-reference fields (tokenRefs, layout *Token) must hold CSS variable
  // ids; anything else there is a typo, not a free-form value, so reject it
  // instead of skipping validation. Prop values stay lenient: only strings
  // that look like variable ids are checked, other strings are plain props.
  // Templates are the strict layer: only registered ids survive, so an
  // alias that `add`/plan accept (dialog, spacing-4) is still an error
  // here — but the error must name the registered id to write instead,
  // or the author is stuck guessing why a name that worked elsewhere
  // fails in a template file.
  const tokenHint = (ref: string): string => {
    const alias = resolveTokenAlias(ref, tokenIds);
    if (alias && alias !== ref) return `; did you mean "${alias}"? (templates must use the registered token id)`;
    const suffix = tokenSuffixCandidates(ref, tokenIds);
    if (suffix.length > 1) return `; ambiguous — registered tokens ending in that word: ${suffix.join(', ')}`;
    const near = didYouMean(ref, tokenIds);
    return near ? `; ${near}` : '';
  };
  const checkToken = (ref: unknown, where: string, strict = false) => {
    if (typeof ref !== 'string' || !ref.startsWith('--')) {
      if (strict) {
        const hint = typeof ref === 'string' ? tokenHint(ref) : '';
        errors.push(
          `${relPath}: ${where} has malformed token reference ${JSON.stringify(ref)} (expected a CSS variable id like "--atom-space-4")${hint}`
        );
      }
      return;
    }
    if (!knownTokens.has(ref)) {
      errors.push(`${relPath}: ${where} references unknown token "${ref}"${tokenHint(ref)}`);
    }
  };
  const checkLayout = (layout: Record<string, unknown> | undefined, where: string) => {
    for (const [key, value] of Object.entries(layout || {})) {
      if (key.endsWith('Token')) checkToken(value, `${where}.layout.${key}`, true);
    }
  };

  checkLayout(template.layout, template.id);
  (template.tokenRefs || []).forEach((ref) => checkToken(ref, `${template.id}.tokenRefs`, true));

  const visit = (node: TemplateNode, where: string) => {
    if (!node || typeof node.component !== 'string') {
      errors.push(`${relPath}: ${where} is missing a "component" id`);
      return;
    }
    const component = byId.get(node.component);
    if (!component) {
      const alias = resolveComponentAlias(node.component, byId.keys());
      const hint = alias
        ? `; did you mean "${alias}"? ("${node.component}" is an alias accepted by add/plan; templates must use the registered component id)`
        : (() => { const near = didYouMean(node.component, byId.keys()); return near ? `; ${near}` : ''; })();
      errors.push(`${relPath}: ${where} references unknown component "${node.component}"${hint}`);
    } else {
      const allowedProps = new Set([...component.props, ...COMMON_COMPONENT_PROPS]);
      for (const [key, value] of Object.entries(node.props || {})) {
        if (!allowedProps.has(key)) {
          const near = didYouMean(key, allowedProps);
          errors.push(
            `${relPath}: ${where} (${node.component}) uses unknown prop "${key}"${near ? `; ${near}` : ''}`
          );
        }
        checkToken(value, `${where}.props.${key}`);
        if (key === 'options') {
          const parsed = parsePlanOptions(value);
          if (parsed.error) errors.push(`${relPath}: ${where} (${node.component}) ${parsed.error}`);
        }
        // Type IDs belong to componentType/type only; passing one as
        // variant (e.g. Button variant="solid") renders no type style.
        // Button ghost/outline are genuine variant aliases in code/CSS.
        const variantAliases = component.id === 'button' ? ['ghost', 'outline'] : [];
        if (
          (key === 'variant' || key === 'variable') &&
          typeof value === 'string' &&
          component.variants.length > 0 &&
          !component.variants.includes(value) &&
          !variantAliases.includes(value)
        ) {
          errors.push(
            `${relPath}: ${where} (${node.component}) uses unknown variant "${value}"${didYouMean(value, [...component.variants, ...variantAliases]) ? `; ${didYouMean(value, [...component.variants, ...variantAliases])}` : ''} (known: ${[...component.variants, ...variantAliases].join(', ')})`
          );
        }
        if (
          (key === 'componentType' || key === 'type') &&
          typeof value === 'string' &&
          component.types.length > 0 &&
          !component.types.includes(value)
        ) {
          errors.push(
            `${relPath}: ${where} (${node.component}) uses unknown type "${value}"${didYouMean(value, component.types) ? `; ${didYouMean(value, component.types)}` : ''} (known: ${component.types.join(', ')})`
          );
        }
      }
    }
    checkLayout(node.layout, where);
    (node.tokenRefs || []).forEach((ref) => checkToken(ref, `${where}.tokenRefs`, true));
    const registeredSlots = component?.slots ?? [];
    if (component && (node.children || []).length > 0 && !registeredSlots.includes('default')) {
      errors.push(
        `${relPath}: ${where} (${node.component}) has no default slot for children (registered slots: ${registeredSlots.join(', ') || 'none'}); use props.children for text`
      );
    }
    for (const slot of Object.keys(node.slots || {})) {
      if (component && !registeredSlots.includes(slot)) {
        errors.push(
          `${relPath}: ${where} (${node.component}) uses unknown slot "${slot}"${didYouMean(slot, registeredSlots) ? `; ${didYouMean(slot, registeredSlots)}` : ''} (registered slots: ${registeredSlots.join(', ') || 'none'})`
        );
      }
    }
    (node.children || []).forEach((child, i) => visit(child, `${where}.children[${i}]`));
    for (const [slot, slotNodes] of Object.entries(node.slots || {})) {
      (slotNodes || []).forEach((child, i) => visit(child, `${where}.slots.${slot}[${i}]`));
    }
  };

  visit(template.root, `${template.id}.root`);
  return errors;
}

export function buildAtomManifest(
  cwd: string,
  registry: StudioRegistry,
  options?: { port?: number; tailwind?: boolean }
): { manifest: AtomManifest; templateErrors: string[] } {
  const tokenIds = collectTokenIds(cwd, registry);
  const tokenValues = collectResolvedTokenValues(cwd);

  const components: ManifestComponent[] = [...(registry.components || [])]
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
    .map((comp) => {
      const sourcePath = comp.sourceFile ? toPosix(comp.sourceFile) : null;
      const tokenBindings: Record<string, Record<string, string>> = {};
      const tokenRefs = new Set<string>();
      for (const variable of comp.variables || []) {
        const bindings: Record<string, string> = {};
        for (const key of Object.keys(variable.tokenBindings || {}).sort()) {
          bindings[key] = variable.tokenBindings[key];
          tokenRefs.add(variable.tokenBindings[key]);
        }
        tokenBindings[variable.id] = bindings;
      }
      const props: string[] = [];
      for (const spec of comp.docs?.propsSpec || []) {
        if (spec.name && !props.includes(spec.name)) props.push(spec.name);
      }
      for (const prop of COMPONENT_CONTENT_PROPS[comp.id] ?? []) {
        if (!props.includes(prop)) props.push(prop);
      }
      for (const prop of COMMON_COMPONENT_PROPS) {
        if (!props.includes(prop)) props.push(prop);
      }
      const variants = (comp.variables || []).map((v) => v.id);
      const types = (comp.types || []).map((t) => t.id);
      const figmaName = sourcePath
        ? path.basename(sourcePath).replace(/\.tsx?$/i, '')
        : pascalCase(comp.id);
      return {
        id: comp.id,
        name: comp.name,
        category: comp.category,
        sourcePath,
        installed: sourcePath ? fs.existsSync(path.join(cwd, sourcePath)) : false,
        sourceHash: sourcePath ? hashFileIfExists(path.join(cwd, sourcePath)) : null,
        props,
        variants,
        types,
        statuses: comp.supportedStatuses || [],
        slots: COMPONENT_SLOTS[comp.id] ?? [],
        tokenBindings,
        tokenRefs: [...tokenRefs].sort(),
        tokenValueHash: sha256(
          canonicalStringify(
            Object.fromEntries(
              [...tokenRefs].sort().map((ref) => [ref, tokenValues.get(ref) ?? null])
            )
          )
        ),
        figma: {
          componentSetName: figmaName,
          variantProperties: { variant: variants, type: types },
        },
      };
    });

  const templates: ManifestTemplate[] = [];
  const templateErrors: string[] = [];
  for (const relPath of listTemplateFiles(cwd)) {
    const { template, error } = readTemplateFile(cwd, relPath);
    if (!template) {
      if (error) templateErrors.push(error);
      continue;
    }
    templateErrors.push(...validateTemplate(template, components, tokenIds, relPath));
    const componentRefs = new Set<string>();
    const tokenRefs = new Set<string>(template.tokenRefs || []);
    for (const [key, value] of Object.entries(template.layout || {})) {
      if (key.endsWith('Token') && typeof value === 'string') tokenRefs.add(value);
    }
    collectTemplateRefs(template.root, componentRefs, tokenRefs);
    templates.push({
      id: template.id,
      name: template.name || template.id,
      path: relPath,
      hash: hashFileIfExists(path.join(cwd, relPath)) || '',
      componentRefs: [...componentRefs].sort(),
      tokenRefs: [...tokenRefs].sort(),
      plan: template,
    });
  }
  templates.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));

  const trackedPaths = [
    'tokens/tokens.json',
    'css/tokens.css',
    'css/atom-ui.css',
    ...components.map((c) => c.sourcePath).filter((p): p is string => Boolean(p)),
    ...templates.map((t) => t.path),
  ];
  const hashes: Record<string, string> = {};
  for (const relPath of [...new Set(trackedPaths)].sort()) {
    const hash = hashFileIfExists(path.join(cwd, relPath));
    if (hash) hashes[relPath] = hash;
  }

  const withoutHash: Omit<AtomManifest, 'contentHash'> = {
    $schema: 'https://system.atomground.com/schemas/atom-manifest.schema.json',
    schemaVersion: ATOM_MANIFEST_SCHEMA_VERSION,
    name: 'atomsystem',
    version: registry.version || '0.0.0',
    generatedBy: 'atomsystem manifest',
    studio: { port: options?.port ?? readAtomManifest(cwd)?.studio.port ?? 4000 },
    styling: { tailwind: options?.tailwind ?? readAtomManifest(cwd)?.styling?.tailwind ?? false },
    ssot: { tokens: 'tokens/tokens.json' },
    outputs: {
      css: ['css/tokens.css', 'css/atom-ui.css'],
      componentsDir: 'components/ui',
      templatesDir: ATOM_TEMPLATES_REL_DIR,
    },
    tokens: { ids: tokenIds },
    components,
    templates,
    hashes,
  };

  return {
    manifest: { ...withoutHash, contentHash: sha256(canonicalStringify(withoutHash)) },
    templateErrors,
  };
}

export function writeAtomManifest(
  cwd: string,
  registry: StudioRegistry,
  options?: { port?: number; tailwind?: boolean }
): { manifest: AtomManifest; relPath: string; templateErrors: string[] } {
  const { manifest, templateErrors } = buildAtomManifest(cwd, registry, options);
  fs.writeFileSync(
    path.join(cwd, ATOM_MANIFEST_REL_PATH),
    `${JSON.stringify(manifest, null, 2)}\n`,
    'utf-8'
  );
  return { manifest, relPath: ATOM_MANIFEST_REL_PATH, templateErrors };
}

/**
 * Recomputes the manifest checksum from its actual contents. A hand-edited
 * manifest that keeps a stale `contentHash` fails this, so the studio never
 * silently accepts paths/ports that were not generated from the SSOT.
 */
export function verifyAtomManifestChecksum(manifest: AtomManifest): boolean {
  if (!manifest || typeof manifest.contentHash !== 'string') return false;
  const { contentHash, ...withoutHash } = manifest;
  return sha256(canonicalStringify(withoutHash)) === contentHash;
}

export function readAtomManifest(cwd: string): AtomManifest | null {
  const manifestPath = path.join(cwd, ATOM_MANIFEST_REL_PATH);
  if (!fs.existsSync(manifestPath)) return null;
  try {
    const parsed = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
    if (!parsed || typeof parsed !== 'object' || parsed.schemaVersion !== ATOM_MANIFEST_SCHEMA_VERSION) {
      return null;
    }
    if (!verifyAtomManifestChecksum(parsed as AtomManifest)) return null;
    return parsed as AtomManifest;
  } catch {
    return null;
  }
}

/**
 * Compares the manifest on disk with a freshly generated one. Any project
 * file edited outside the studio (tokens, CSS, component source, template)
 * shows up as a changed path until `atomsystem manifest` / `sync` refreshes it.
 */
export function checkManifestDrift(
  cwd: string,
  registry: StudioRegistry,
  options?: { port?: number; tailwind?: boolean }
): ManifestDriftReport {
  const { manifest: expected, templateErrors } = buildAtomManifest(cwd, registry, options);
  const actual = readAtomManifest(cwd);
  if (!actual) {
    // Distinguish "no manifest yet" from "manifest on disk but not accepted"
    // (malformed, wrong schema, or checksum mismatch from a hand edit).
    const existsOnDisk = fs.existsSync(path.join(cwd, ATOM_MANIFEST_REL_PATH));
    return {
      ok: false,
      manifestExists: existsOnDisk,
      changedPaths: existsOnDisk ? [ATOM_MANIFEST_REL_PATH] : [],
      missingPaths: existsOnDisk ? [] : [ATOM_MANIFEST_REL_PATH],
      templateErrors,
      expectedContentHash: expected.contentHash,
      actualContentHash: null,
    };
  }

  const changedPaths: string[] = [];
  const missingPaths: string[] = [];
  const allPaths = new Set([...Object.keys(expected.hashes), ...Object.keys(actual.hashes || {})]);
  for (const relPath of [...allPaths].sort()) {
    if (!(relPath in expected.hashes)) missingPaths.push(relPath);
    else if (actual.hashes?.[relPath] !== expected.hashes[relPath]) changedPaths.push(relPath);
  }
  // Compare full contents, not just the stored hash: a manifest whose fields
  // were edited (even with a recomputed checksum) must not read as clean
  // when it no longer matches what generation from the SSOT produces.
  if (canonicalStringify(actual) !== canonicalStringify(expected)) {
    if (!changedPaths.includes(ATOM_MANIFEST_REL_PATH)) {
      changedPaths.push(ATOM_MANIFEST_REL_PATH);
    }
  }

  return {
    ok: changedPaths.length === 0 && missingPaths.length === 0 && templateErrors.length === 0,
    manifestExists: true,
    changedPaths,
    missingPaths,
    templateErrors,
    expectedContentHash: expected.contentHash,
    actualContentHash: actual.contentHash || null,
  };
}

/**
 * Resolves the project's SSOT/CSS paths from the manifest when present
 * (guarded against paths escaping the project), falling back to the
 * conventional locations. The studio uses this instead of guessing.
 */
export function resolveManifestPaths(cwd: string): {
  manifest: AtomManifest | null;
  tokensRelPath: string;
  cssRelPath: string;
  templatesRelDir: string;
  studioPort: number;
} {
  const manifest = readAtomManifest(cwd);
  const safeRel = (candidate: unknown, fallback: string): string => {
    if (typeof candidate !== 'string' || !candidate) return fallback;
    const resolved = path.resolve(cwd, candidate);
    const root = path.resolve(cwd);
    if (resolved !== root && !resolved.startsWith(`${root}${path.sep}`)) return fallback;
    return toPosix(path.relative(root, resolved)) || fallback;
  };
  return {
    manifest,
    tokensRelPath: safeRel(manifest?.ssot?.tokens, 'tokens/tokens.json'),
    cssRelPath: safeRel(manifest?.outputs?.css?.[manifest.outputs.css.length - 1], 'css/atom-ui.css'),
    templatesRelDir: safeRel(manifest?.outputs?.templatesDir, ATOM_TEMPLATES_REL_DIR),
    studioPort:
      typeof manifest?.studio?.port === 'number' && manifest.studio.port > 0
        ? manifest.studio.port
        : 4000,
  };
}
