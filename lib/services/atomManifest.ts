import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type { StudioRegistry } from '../data/studioData';
import { resolveComponentAlias } from '../../packages/figma-plugin/src/componentAliases';
import { layoutTokenTypeMismatch, resolveTokenAlias, tokenSuffixCandidates } from '../../packages/figma-plugin/src/tokenAliases';
import { didYouMean } from '../../packages/figma-plugin/src/nameSuggestion';
import { parsePlanOptions } from '../../packages/figma-plugin/src/planOptions';
import { decodeAuthoredText, parseJsonStrict } from '../../packages/figma-plugin/src/strictJson';
import { componentSourceTokenRefs, parseCssClassTokenRefs } from './componentCssTokens';
import { BLOCK_MAP, COMPONENT_MAP } from './componentDeps';
import {
  componentCodeDefaultExport,
  componentCodeExportNames,
  toKebabCase,
} from './componentScaffold';
import { UI_SUPPORT_MODULE_FILES } from './uiSupportModules';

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
  /** 'package' for built-in AtomSystem components, 'local' for the
   *  consumer project's own (discovered/submit-registered) components. */
  origin?: 'local' | 'package';
  /** Registered component ids this component composes, when discovery
   *  detected package/local components in its imports + JSX usage. */
  composedOf?: string[];
  /** 'default' when a local component's file only default-exports it:
   *  plan codegen must default-import it, since a named import of a
   *  name the file never exports fails to build. Absent = named. */
  exportKind?: 'default';
  /** The identifier the source file actually exports, when it differs
   *  from PascalCase(id): an acronym name (HTMLCard, id htmlcard)
   *  does not survive the id round-trip, and reconstructing it made
   *  plan codegen import a name the file never exports. Absent =
   *  PascalCase(id) is the export name. */
  exportName?: string;
  /** false in a general project until `atomsystem add <id>` installs the file. */
  installed: boolean;
  sourceHash: string | null;
  props: string[];
  variants: string[];
  types: string[];
  statuses: string[];
  /** Plan design axes the component really implements. Built-ins follow
   *  the axis tables; submit-registered components (not in COMPONENT_MAP)
   *  are scaffolded with every axis, so plan validation/codegen must not
   *  reject or drop their variable/componentType/size. */
  planAxes?: { variant: boolean; variable: boolean; componentType: boolean; status: boolean; sizes: string[] };
  /** Props the source signature requires (no `?`, no default). Only set
   *  when extracted from a custom component's own source; plan/template
   *  validation rejects a node that omits one instead of generating a
   *  call that does not compile. */
  requiredProps?: string[];
  /** Plain primitive type per prop, read from the source signature
   *  (`price: number`). Only unambiguous string/number/boolean members
   *  are recorded; example generation uses it so a required numeric or
   *  boolean prop does not get a string placeholder that fails to
   *  compile when copied. */
  propTypes?: Record<string, 'string' | 'number' | 'boolean' | Array<'string' | 'number' | 'boolean'>>;
  /** Literal values a prop accepts, read from a literal-union member
   *  (`tone: 'hot' | 'cold'`, `level: 1 | 2 | 3`). Plan validation
   *  rejects values outside the list and example generation fills a
   *  required one with a real option instead of example text that
   *  does not compile. */
  propOptions?: Record<string, Array<string | number | boolean>>;
  /** Props whose source type no plan scalar can satisfy (`items:
   *  string[]`, `onSelect: (id: string) => void`, `range: {…}`).
   *  Plan validation rejects a scalar value for them instead of
   *  generating JSX that does not compile, and codegen fills a
   *  required one with a typed placeholder to wire in code. */
  nonScalarProps?: Record<string, 'array' | 'callback' | 'object' | 'node'>;
  /** True when `props` is the component's complete source signature
   *  (custom component, no HTML-attribute passthrough): the common
   *  props (children/variant/size/...) must not be assumed, because the
   *  real component would reject them. */
  exactProps?: boolean;
  /** True when `props` is only the readable part of the source
   *  signature (the props type is imported from an unreadable package
   *  or composed with an unread base): known names register and the
   *  common props are still not assumed, but the list must not be
   *  presented as the complete API. */
  partialProps?: boolean;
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
  // Every component carries an id anchor (native spread or DataAttrs
  // passthrough), so a plan can name the section it builds.
  'id',
  // Descriptive aria references work on every component the same way:
  // a plan can point a Calendar at the booking-rules text beside it or
  // name a Tree by the heading above it (ids of sibling plan nodes).
  'aria-describedby',
  'aria-labelledby',
  // The rest of the descriptive aria set React accepts via DataAttrs:
  // aria-hidden hides a decorative Skeleton/Avatar, details/errormessage
  // reference sibling text, live/atomic/relevant tune status roots,
  // roledescription/keyshortcuts name the role and its shortcut. Without
  // them a plan was rejected for props every component already honors.
  'aria-details',
  'aria-errormessage',
  'aria-hidden',
  'aria-live',
  'aria-atomic',
  'aria-relevant',
  'aria-roledescription',
  'aria-keyshortcuts',
  // Subtree language/direction when it differs from the page: a plan
  // embedding a Japanese Calendar in a Korean screen needs lang="ja" on
  // the root, not only locale="ja" internal strings.
  'lang',
  'dir',
  // Mounted-but-not-rendered / unfocusable-unclickable subtree state:
  // a plan hiding a panel without unmounting it, or inerting the page
  // behind a modal, needs hidden/inert on the root.
  'hidden',
  'inert',
  // Keyboard focus order: tabIndex 0 makes a scrollable region
  // keyboard-scrollable, -1 makes a panel a programmatic focus
  // target. Positive values break natural tab order and plan
  // validation rejects them.
  'tabIndex',
  'variant',
  'variable',
  'componentType',
  'type',
  'size',
  'status',
  'children',
  'className',
];


type PrimitivePropType = 'string' | 'number' | 'boolean';

export type NonScalarPropKind = 'array' | 'callback' | 'object' | 'node';

type PropTypeRecord =
  | PrimitivePropType
  | PrimitivePropType[]
  | { options: Array<string | number | boolean> }
  | { nonScalar: NonScalarPropKind }
  | 'ambiguous';

export interface ExtractedSourceProps {
  names: string[];
  required: string[];
  /** Unambiguous primitive member types (see ManifestComponent.propTypes). */
  types?: Record<string, PrimitivePropType | PrimitivePropType[]>;
  /** Literal-union member values (see ManifestComponent.propOptions). */
  options?: Record<string, Array<string | number | boolean>>;
  /** Non-scalar member kinds (see ManifestComponent.nonScalarProps). */
  nonScalar?: Record<string, NonScalarPropKind>;
  /** Spreads HTML attributes / rest props onto a DOM element, so the
   *  common props really are accepted. */
  passthrough: boolean;
  /** The props type could not be fully read (imported from an
   *  unreadable package, composed with an unread base): `names` are
   *  the known props only, not the complete signature. */
  partial?: boolean;
}

function stripTypeComments(block: string): string {
  // Comments are not code: an apostrophe in a JSDoc line ("Don't
  // render when empty") used to open a phantom string literal in
  // the member splitter, swallowing every member after it into one
  // unparseable segment while the signature still claimed exact.
  // String-literal types ('https://…', '}') keep their contents.
  let out = '';
  let quote: string | null = null;
  for (let i = 0; i < block.length; i++) {
    const ch = block[i];
    if (quote) {
      out += ch;
      if (ch === '\\') out += block[++i] ?? '';
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch;
      out += ch;
      continue;
    }
    if (ch === '/' && block[i + 1] === '/') {
      const end = block.indexOf('\n', i);
      if (end === -1) break;
      out += ' ';
      i = end - 1;
      continue;
    }
    if (ch === '/' && block[i + 1] === '*') {
      const end = block.indexOf('*/', i + 2);
      const stop = end === -1 ? block.length : end + 2;
      out += block.slice(i, stop).replace(/[^\n]/g, ' ');
      i = stop - 1;
      continue;
    }
    out += ch;
  }
  return out;
}

/** Classify one union part whose type no plan scalar can satisfy:
 *  arrays/tuples, callbacks, object shapes and element types. Named
 *  types stay unknown (a `Tone` alias may be a string union), except
 *  the few whose shape is fixed by the language/library. */
function nonScalarKind(part: string): NonScalarPropKind | undefined {
  const p = part.replace(/^readonly\s+/, '');
  if (p.endsWith('[]') || /^(?:Readonly)?Array\s*</.test(p) || p.startsWith('[')) return 'array';
  if (p.includes('=>')) return 'callback';
  if (/^(?:React\.)?(?:ReactElement|ReactPortal)\b/.test(p) || /^(?:React\.)?JSX\.Element\b/.test(p)) return 'node';
  if (p.startsWith('{') || /^(?:Record|Map|Set|WeakMap|WeakSet|Promise)\s*</.test(p) || p === 'Date') return 'object';
  return undefined;
}

/** Read a member type expression as a recordable prop type: a plain
 *  primitive, a mixed primitive union (`string | number`), or a
 *  literal union (`'hot' | 'cold'`, `1 | 2 | 3`, `true`), ignoring
 *  `undefined`/`null` parts. A primitive widened by literals of the
 *  same base (`string | 'hot'`) is just the primitive. A type with
 *  no scalar part at all (`string[]`, `(id: string) => void`,
 *  `{ min: number }`) records its non-scalar kind so plan
 *  validation can refuse a scalar instead of blessing JSX that
 *  does not compile; a scalar alternative (`string | string[]`)
 *  stays settable. Named types stay unrecorded rather than guessed. */
function parsePropTypeRecord(rest: string): PropTypeRecord | undefined {
  const parts: string[] = [];
  let current = '';
  let quote: string | null = null;
  let depth = 0;
  for (let i = 0; i < rest.length; i++) {
    const ch = rest[i];
    if (quote) {
      current += ch;
      if (ch === '\\') current += rest[++i] ?? '';
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"') quote = ch;
    else if ('([{<'.includes(ch)) depth++;
    else if (')]}>'.includes(ch)) depth--;
    if (ch === '|' && depth === 0) {
      parts.push(current);
      current = '';
      continue;
    }
    current += ch;
  }
  parts.push(current);
  const primitives: PrimitivePropType[] = [];
  const options: Array<string | number | boolean> = [];
  const kinds: NonScalarPropKind[] = [];
  for (const raw of parts) {
    const part = raw.trim();
    if (part === 'undefined' || part === 'null') continue;
    if (part === 'string' || part === 'number' || part === 'boolean') {
      if (!primitives.includes(part)) primitives.push(part);
      continue;
    }
    const str = part.match(/^'((?:\\.|[^'\\])*)'$/) ?? part.match(/^"((?:\\.|[^"\\])*)"$/);
    if (str) {
      const value = str[1].replace(/\\(.)/g, '$1');
      if (!options.includes(value)) options.push(value);
      continue;
    }
    if (/^-?\d+(?:\.\d+)?$/.test(part)) {
      const value = Number(part);
      if (!options.includes(value)) options.push(value);
      continue;
    }
    if (part === 'true' || part === 'false') {
      const value = part === 'true';
      if (!options.includes(value)) options.push(value);
      continue;
    }
    const kind = nonScalarKind(part);
    if (kind) {
      if (!kinds.includes(kind)) kinds.push(kind);
      continue;
    }
    return undefined;
  }
  if (options.length > 0 && primitives.length === 0) return { options };
  if (primitives.length === 1 && options.every((o) => typeof o === primitives[0])) {
    return primitives[0];
  }
  if (options.length === 0 && primitives.length > 1) return primitives;
  // No scalar part: the plan cannot set this prop at all. Mixed
  // kinds collapse to 'object', whose placeholder compiles for any.
  if (kinds.length > 0 && primitives.length === 0 && options.length === 0) {
    return { nonScalar: kinds.length === 1 ? kinds[0] : 'object' };
  }
  return undefined;
}

function samePropTypeRecord(a: PropTypeRecord, b: PropTypeRecord): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

function parsePropMembers(
  rawBlock: string,
  into: Map<string, boolean>,
  types?: Map<string, PropTypeRecord>
): boolean {
  const block = stripTypeComments(rawBlock);
  // Only top-level members are props. A nested object type
  // (range?: { min: number; max: number }) used to register min/max
  // as required top-level props, so plans were forced to supply
  // props the component does not accept and generated code carrying
  // them did not compile. Members are split on top-level separators
  // (; , newline) rather than lines: a compact one-line declaration
  // ({ label: string; count: number }) used to register only its
  // first member, so plans using the rest were rejected as
  // unknown-prop and their requiredness was never enforced.
  // Returns false when the member list cannot be exact (index or
  // call signature accepts arbitrary props).
  const segments: string[] = [];
  let current = '';
  let brace = 0;
  let paren = 0;
  let bracket = 0;
  let angle = 0;
  let quote: string | null = null;
  for (let i = 0; i < block.length; i++) {
    const ch = block[i];
    if (quote) {
      current += ch;
      if (ch === '\\') {
        current += block[++i] ?? '';
      } else if (ch === quote) {
        quote = null;
      }
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch;
      current += ch;
      continue;
    }
    if (ch === '{') brace++;
    else if (ch === '}') brace = Math.max(0, brace - 1);
    else if (ch === '(') paren++;
    else if (ch === ')') paren = Math.max(0, paren - 1);
    else if (ch === '[') bracket++;
    else if (ch === ']') bracket = Math.max(0, bracket - 1);
    else if (ch === '<') angle++;
    else if (ch === '>' && block[i - 1] !== '=') angle = Math.max(0, angle - 1);
    if (
      (ch === ';' || ch === ',' || ch === '\n') &&
      brace === 0 && paren === 0 && bracket === 0 && angle === 0
    ) {
      segments.push(current);
      current = '';
      continue;
    }
    current += ch;
  }
  segments.push(current);

  for (const segment of segments) {
    const trimmed = segment.trim();
    if (!trimmed) continue;
    // Index signature ([key: string]: unknown) or call signature
    // ((id: string) => void): arbitrary props are accepted, so an
    // exact member list would reject real usage.
    if (trimmed.startsWith('[') || trimmed.startsWith('(')) return false;
    // Hyphenated props must be quoted in TypeScript
    // ('aria-label': string, the spelling the built-in components
    // use); single-quoted names dropped out of the exact signature,
    // so plans using them were rejected and a required aria-label
    // was never enforced.
    const m = trimmed.match(
      /^(?:readonly\s+)?['"]?([A-Za-z_$][\w$-]*)['"]?(\?)?\s*(?:<[^<>]*>)?\s*[:(]/
    );
    if (m && !into.has(m[1])) into.set(m[1], !m[2]);
    // Record a plain primitive, mixed primitive union, or literal
    // union member type (`price: number`, `tone: 'hot' | 'cold'`).
    // Anything richer stays unrecorded rather than guessed; the same
    // name read with two different records (union branches) becomes
    // ambiguous and is dropped.
    if (m && types && (m[0].endsWith(':') || m[0].endsWith('('))) {
      // Method shorthand (`onSelect(id: string): void`) is a callback
      // prop spelled without a colon type.
      const record = m[0].endsWith('(')
        ? { nonScalar: 'callback' as const }
        : parsePropTypeRecord(trimmed.slice(m[0].length));
      if (record) {
        const previous = types.get(m[1]);
        types.set(
          m[1],
          previous && !samePropTypeRecord(previous, record) ? 'ambiguous' : record
        );
      }
    }
  }
  return true;
}

function balancedBlock(source: string, openIndex: number): string | null {
  // Braces inside string literals and comments do not nest: a
  // glyph: '}' member used to end the props block early, dropping
  // every member after it while still claiming an exact signature.
  let depth = 0;
  let quote: string | null = null;
  for (let i = openIndex; i < source.length; i++) {
    const ch = source[i];
    if (quote) {
      if (ch === '\\') i++;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch;
      continue;
    }
    if (ch === '/' && source[i + 1] === '/') {
      const end = source.indexOf('\n', i);
      if (end === -1) return null;
      i = end;
      continue;
    }
    if (ch === '/' && source[i + 1] === '*') {
      const end = source.indexOf('*/', i + 2);
      if (end === -1) return null;
      i = end + 1;
      continue;
    }
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) return source.slice(openIndex + 1, i);
    }
  }
  return null;
}

function balancedParens(source: string, openIndex: number): string | null {
  let depth = 0;
  let quote: string | null = null;
  for (let i = openIndex; i < source.length; i++) {
    const ch = source[i];
    if (quote) {
      if (ch === '\\') i++;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch;
      continue;
    }
    if (ch === '/' && source[i + 1] === '/') {
      const end = source.indexOf('\n', i);
      if (end === -1) return null;
      i = end;
      continue;
    }
    if (ch === '/' && source[i + 1] === '*') {
      const end = source.indexOf('*/', i + 2);
      if (end === -1) return null;
      i = end + 1;
      continue;
    }
    if (ch === '(') depth++;
    else if (ch === ')') {
      depth--;
      if (depth === 0) return source.slice(openIndex, i + 1);
    }
  }
  return null;
}

/** Does the text right before a parameter list define `name`?
 *  function Name( / const Name [: Type] = [memo(] ( */
function definesComponent(prefix: string, name: string): boolean {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return (
    new RegExp(`\\bfunction\\s+${escaped}\\s*(?:<[^<>]*>)?\\s*$`).test(prefix) ||
    new RegExp(
      `(?:^|[;\\n])\\s*(?:export\\s+(?:default\\s+)?)?(?:const|let|var)\\s+${escaped}\\b[^=;]*=\\s*(?:[\\w.]+\\s*\\(\\s*)?$`
    ).test(prefix)
  );
}

/** Split a destructured parameter list on top-level commas only:
 *  a comma inside a default value (label = 'a,b', sizes = [1, 2],
 *  style = { margin: 0, padding: 0 }) is not an entry separator —
 *  splitting on it invented props ('b') in the exact signature. */
function splitTopLevelEntries(block: string): string[] {
  const entries: string[] = [];
  let current = '';
  let brace = 0;
  let paren = 0;
  let bracket = 0;
  let angle = 0;
  let quote: string | null = null;
  for (let i = 0; i < block.length; i++) {
    const ch = block[i];
    if (quote) {
      current += ch;
      if (ch === '\\') current += block[++i] ?? '';
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') quote = ch;
    else if (ch === '{') brace++;
    else if (ch === '}') brace = Math.max(0, brace - 1);
    else if (ch === '(') paren++;
    else if (ch === ')') paren = Math.max(0, paren - 1);
    else if (ch === '[') bracket++;
    else if (ch === ']') bracket = Math.max(0, bracket - 1);
    else if (ch === '<') angle++;
    else if (ch === '>' && block[i - 1] !== '=') angle = Math.max(0, angle - 1);
    if (ch === ',' && brace === 0 && paren === 0 && bracket === 0 && angle === 0) {
      entries.push(current);
      current = '';
      continue;
    }
    current += ch;
  }
  entries.push(current);
  return entries;
}

/**
 * `Omit<React.HTMLAttributes<HTMLDivElement>, 'title'>` is the same
 * readable HTML-attribute passthrough as the bare attributes type:
 * the omitted keys are normally redeclared in the member block (the
 * submit scaffold omits the native string `title` to redeclare it
 * as rich content). Without this, the nested generics defeated the
 * composition check, the whole signature read as unreadable, and a
 * submitted component registered with the invented common axes
 * alone — its real title/description props were rejected by plan
 * validation. Rewrite each such Omit wrapper to the bare
 * attributes name so the composition checks below see it.
 */
function normalizeOmitHtmlAttributes(header: string): string {
  // ComponentProps<'button'> / ComponentPropsWithoutRef<'div'> is
  // the same native-attribute passthrough spelled through the tag
  // name — the most common custom-component signature. Only a
  // quoted tag qualifies: ComponentProps<typeof Other> carries
  // another component's props and stays unreadable.
  let result = header.replace(
    /\b(?:React\.)?ComponentProps(?:WithoutRef|WithRef)?\s*<\s*(['"])[\w-]+\1\s*>/g,
    'HTMLAttributes<>'
  );
  // DetailedHTMLProps<ButtonHTMLAttributes<...>, El>, HTMLProps<El>
  // and SVGProps<El> (the icon-component spelling) are the same
  // native-attribute passthrough under other React names; all three
  // read as unreadable and dropped the component's real props.
  result = result
    .replace(
      /\b(?:React\.)?DetailedHTMLProps\s*<\s*(?:React\.)?\w*HTMLAttributes\s*<[^<>]*>\s*,\s*[\w.]+\s*>/g,
      'HTMLAttributes<>'
    )
    .replace(/\b(?:React\.)?(?:HTMLProps|SVGProps)\s*<[^<>]*>/g, 'HTMLAttributes<>');
  let searchFrom = 0;
  for (;;) {
    const omit = /\b(Omit|Pick)\s*</.exec(result.slice(searchFrom));
    if (!omit) return result;
    omit.index += searchFrom;
    const rest = result.slice(omit.index + omit[0].length);
    const attrs = /^\s*(?:React\.)?(\w*HTMLAttributes)\s*</.exec(rest);
    if (!attrs) {
      // Omit<BaseProps, ...> is resolved by the type-expression
      // reader below; keep scanning for a later
      // Omit<HTMLAttributes<...>, ...> in the same header.
      searchFrom = omit.index + omit[0].length;
      continue;
    }
    // Balance the attributes' own <...> first, then the Omit<...>
    // wrapper around it (the omitted-keys list may quote '>'-free
    // names only, but stay quote-aware regardless).
    let depth = 0;
    let quote: string | null = null;
    let end = -1;
    for (let i = omit.index + omit[0].length - 1; i < result.length; i++) {
      const ch = result[i];
      if (quote) {
        if (ch === '\\') i++;
        else if (ch === quote) quote = null;
        continue;
      }
      if (ch === "'" || ch === '"' || ch === '`') quote = ch;
      else if (ch === '<') depth++;
      else if (ch === '>') {
        depth--;
        if (depth === 0) {
          end = i;
          break;
        }
      }
    }
    if (end === -1) return result;
    // Pick<attrs, 'id' | 'className'> is NOT passthrough: only the
    // picked keys are accepted. Rewrite it to a marker carrying
    // those keys so composition checks allow it without admitting
    // every native attribute, and callers register the keys.
    let replacement = `${attrs[1]}<>`;
    if (omit[1] === 'Pick') {
      const inner = result.slice(omit.index + omit[0].length, end);
      const keys = [...inner.matchAll(/['"]([\w-]+)['"]/g)].map((m) => `'${m[1]}'`);
      replacement = `PickedAttributes<${keys.join('|')}>`;
    }
    result = result.slice(0, omit.index) + replacement + result.slice(end + 1);
    searchFrom = omit.index + replacement.length;
  }
}

/** Keys carried by a normalized Pick<attrs, ...> marker. */
function pickedAttributeKeys(normalizedHeader: string): string[] {
  const keys: string[] = [];
  for (const marker of normalizedHeader.matchAll(/PickedAttributes<([^>]*)>/g)) {
    for (const key of marker[1].matchAll(/'([\w-]+)'/g)) keys.push(key[1]);
  }
  return keys;
}

/** Split a type composition on top-level ',' and '&' only: the
 *  commas inside Omit<Base, 'a' | 'b'> and the '&' inside a
 *  generic argument are not composition separators. */
function splitTopLevelComposition(expr: string): string[] {
  const parts: string[] = [];
  let current = '';
  let brace = 0;
  let paren = 0;
  let bracket = 0;
  let angle = 0;
  let quote: string | null = null;
  for (let i = 0; i < expr.length; i++) {
    const ch = expr[i];
    if (quote) {
      current += ch;
      if (ch === '\\') current += expr[++i] ?? '';
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') quote = ch;
    else if (ch === '{') brace++;
    else if (ch === '}') brace = Math.max(0, brace - 1);
    else if (ch === '(') paren++;
    else if (ch === ')') paren = Math.max(0, paren - 1);
    else if (ch === '[') bracket++;
    else if (ch === ']') bracket = Math.max(0, bracket - 1);
    else if (ch === '<') angle++;
    else if (ch === '>' && expr[i - 1] !== '=') angle = Math.max(0, angle - 1);
    if (
      (ch === ',' || ch === '&') &&
      brace === 0 && paren === 0 && bracket === 0 && angle === 0
    ) {
      parts.push(current);
      current = '';
      continue;
    }
    current += ch;
  }
  parts.push(current);
  return parts.map((part) => part.trim()).filter(Boolean);
}

/** Split a type expression on top-level '|' only (union branches);
 *  a '|' inside Omit<Base, 'a' | 'b'> is not a branch separator. */
function splitTopLevelUnion(expr: string): string[] {
  const parts: string[] = [];
  let current = '';
  let brace = 0;
  let paren = 0;
  let bracket = 0;
  let angle = 0;
  let quote: string | null = null;
  for (let i = 0; i < expr.length; i++) {
    const ch = expr[i];
    if (quote) {
      current += ch;
      if (ch === '\\') current += expr[++i] ?? '';
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') quote = ch;
    else if (ch === '{') brace++;
    else if (ch === '}') brace = Math.max(0, brace - 1);
    else if (ch === '(') paren++;
    else if (ch === ')') paren = Math.max(0, paren - 1);
    else if (ch === '[') bracket++;
    else if (ch === ']') bracket = Math.max(0, bracket - 1);
    else if (ch === '<') angle++;
    else if (ch === '>' && expr[i - 1] !== '=') angle = Math.max(0, angle - 1);
    if (
      ch === '|' &&
      brace === 0 && paren === 0 && bracket === 0 && angle === 0
    ) {
      parts.push(current);
      current = '';
      continue;
    }
    current += ch;
  }
  parts.push(current);
  return parts.map((part) => part.trim()).filter(Boolean);
}

/** The type expression starting at `start`, up to its top-level
 *  ';' (semicolons inside inline members or generics do not end
 *  it). Returns null when no terminating ';' is found. */
function readTypeExprUntilSemicolon(text: string, start: number): string | null {
  let brace = 0;
  let paren = 0;
  let bracket = 0;
  let angle = 0;
  let quote: string | null = null;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (quote) {
      if (ch === '\\') i++;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') quote = ch;
    else if (ch === '{') brace++;
    else if (ch === '}') brace = Math.max(0, brace - 1);
    else if (ch === '(') paren++;
    else if (ch === ')') paren = Math.max(0, paren - 1);
    else if (ch === '[') bracket++;
    else if (ch === ']') bracket = Math.max(0, bracket - 1);
    else if (ch === '<') angle++;
    else if (ch === '>' && text[i - 1] !== '=') angle = Math.max(0, angle - 1);
    else if (
      ch === ';' &&
      brace === 0 && paren === 0 && bracket === 0 && angle === 0
    ) {
      return text.slice(start, i);
    }
  }
  return null;
}

/**
 * Read a custom component's real prop signature from its source:
 * `*Props` interface/type members, an inline parameter type, and the
 * destructured parameter list. Auto-discovery used to register every
 * dropped-in component with the invented common axes (children /
 * variant / size / status) and none of its actual props, so a plan
 * using the real API was rejected while a plan using the invented
 * axes validated and generated code that does not compile against
 * the component. Returns null when no signature can be read (the
 * caller keeps the legacy registration rather than guessing).
 */
export function extractSourceProps(
  sourceText: string,
  componentName?: string,
  resolveImportText?: (specifier: string) => string | null
): ExtractedSourceProps | null {
  const members = new Map<string, boolean>();
  const memberTypes = new Map<string, PropTypeRecord>();
  let sawSignature = false;
  let partial = false;

  // interface XProps extends ... { ... } / type XProps = { ... }
  // A file can hold several components, each with its own *Props:
  // merging them registered the sibling's props (and required ones)
  // on this component, so plans were forced to supply props it does
  // not accept. When the component's own *Props exists it alone is
  // authoritative; several unattributable *Props make no claim.
  const declRe = /(?:interface|type)\s+(\w*Props)\b([^{;]*?)\{/g;
  const decls: {
    name: string;
    header: string;
    block: string | null;
    after: string;
    aliasExpr?: string;
  }[] = [];
  let decl: RegExpExecArray | null;
  while ((decl = declRe.exec(sourceText)) !== null) {
    const block = balancedBlock(sourceText, declRe.lastIndex - 1);
    decls.push({
      name: decl[1],
      header: decl[2],
      block,
      after: block === null
        ? ''
        : sourceText.slice(declRe.lastIndex + block.length + 1),
    });
  }
  // Brace-less derivations of a named base — type XProps =
  // Omit<Base, 'internal'>, Pick<Base, 'label'>, Partial<Base>,
  // or a plain alias — carry no member block for the scan above,
  // so the whole signature bailed to the invented common axes
  // even though the base is fully readable. Register the alias
  // expression for resolution below; an unreadable one still
  // bails to no exact claim.
  const braceDeclNames = new Set(decls.map((d) => d.name));
  for (const alias of sourceText.matchAll(
    /\btype\s+(\w*Props)\b\s*(?:<[^<>]*>)?\s*=\s*/g
  )) {
    if (braceDeclNames.has(alias[1])) continue;
    const expr = readTypeExprUntilSemicolon(
      sourceText,
      alias.index + alias[0].length
    );
    if (!expr || !/^[\w.(]/.test(expr.trim())) continue;
    decls.push({ name: alias[1], header: '', block: null, after: '', aliasExpr: expr });
  }
  const ownDecls = componentName
    ? decls.filter((d) => d.name === `${componentName}Props`)
    : [];
  if (ownDecls.length === 0 && new Set(decls.map((d) => d.name)).size > 1) {
    return null;
  }
  const selectedDecls = ownDecls.length > 0 ? ownDecls : decls;
  const attributed = ownDecls.length > 0;
  let passthrough = attributed
    ? selectedDecls.some((d) =>
        /\b(?:\w*HTMLAttributes|DOMAttributes|AriaAttributes)\s*</.test(
          normalizeOmitHtmlAttributes(d.header)
        )
      )
    : false;

  // Named bases composed into the selected declaration (extends
  // BaseProps, type XProps = BaseProps & { ... }, trailing
  // & BaseProps): resolved after the named-decl reader below is
  // defined. A base declared in this file or imported from a
  // relative file is fully readable, so its members register too;
  // an unresolvable base still bails to no exact claim.
  const pendingParts: string[] = [];
  for (const { header, block, after, aliasExpr } of selectedDecls) {
    if (aliasExpr !== undefined) {
      pendingParts.push(aliasExpr);
      sawSignature = true;
      continue;
    }
    // HTMLAttributes / PropsWithChildren composition is readable
    // (passthrough / children below); a plain named base or a
    // utility derivation of one (Omit<Base, 'x'> & { ... }) is
    // queued for resolution, anything else bails.
    const composed = splitTopLevelComposition(
      normalizeOmitHtmlAttributes(header)
        .replace(/^\s*<[^<>]*>/, '')
        .replace(/^\s*=\s*/, '')
        .replace(/^\s*extends\s+/, '')
        .replace(/\s*=\s*$/, '')
    );
    // React-qualified composition (extends React.HTMLAttributes<...>,
    // React.PropsWithChildren<{ ... }>) is the same readable
    // contract as the bare imported names; bailing on it fell back
    // to the invented common axes and rejected the real props.
    for (const part of composed) {
      // Leading-pipe union formatting (type XProps =\n | { ... }
      // | { ... }): the pipe rides in the header; the trailing
      // union handling below queues the whole expression.
      if (part === '|') continue;
      if (/^(?:React\.)?(?:\w*HTMLAttributes|DOMAttributes|AriaAttributes|PropsWithChildren|PropsWithRef|PropsWithoutRef|PickedAttributes)\b/.test(part)) continue;
      if (/^\w+\s*(?:<[\s\S]*>)?$/.test(part) || /^(?:Omit|Pick|Partial|Required|Readonly)\s*</.test(part)) {
        pendingParts.push(part);
      } else return null;
    }
    if (block === null) continue;
    // Trailing intersection or union: type XProps = { ... } &
    // BaseProps, or { label: string } | { text: string } — the
    // member list is incomplete (or only one branch of it), so an
    // exact claim would force the first branch's required props
    // and reject the other branch's real props.
    if (/^\s*\|/.test(after)) {
      // Union alias whose first branch is a member block
      // (type XProps = { label } | { text }): queue the whole
      // union for the known-but-partial reading below instead of
      // bailing to the invented common axes.
      const unionRest = readTypeExprUntilSemicolon(after, 0);
      if (!unionRest) return null;
      pendingParts.push(`{${block}}${unionRest}`);
      sawSignature = true;
      continue;
    }
    if (/^\s*&/.test(after)) {
      // A trailing intersection with only readable parts
      // ({ label } & DetailedHTMLProps<...>, & Pick<...>,
      // & Omit<Base, 'x'>) is still fully readable; a union or
      // an unread base is not.
      const trailingRest = after.replace(/^\s*&\s*/, '');
      const trailingRaw = /^\s*&/.test(after)
        ? readTypeExprUntilSemicolon(trailingRest, 0) ??
          trailingRest.split(';')[0]
        : null;
      const trailing = trailingRaw
        ? normalizeOmitHtmlAttributes(trailingRaw)
        : null;
      const trailingParts = trailing ? splitTopLevelComposition(trailing) : [];
      if (!trailing || trailingParts.length === 0) {
        return null;
      }
      for (const part of trailingParts) {
        if (/^(?:React\.)?(?:\w*HTMLAttributes|DOMAttributes|AriaAttributes|PickedAttributes)\b/.test(part)) continue;
        if (/^\w+\s*(?:<[\s\S]*>)?$/.test(part) || /^(?:Omit|Pick|Partial|Required|Readonly)\s*</.test(part)) {
          pendingParts.push(part);
        } else return null;
      }
      if (/\b(?:\w*HTMLAttributes|DOMAttributes|AriaAttributes)\s*</.test(trailing)) {
        passthrough = true;
      }
      for (const key of pickedAttributeKeys(trailing)) {
        if (!members.has(key)) members.set(key, false);
      }
    }
    sawSignature = true;
    if (!parsePropMembers(block, members, memberTypes)) return null;
    for (const key of pickedAttributeKeys(normalizeOmitHtmlAttributes(header))) {
      if (!members.has(key)) members.set(key, false);
    }
  }
  const selectedDeclNames = new Set(selectedDecls.map((d) => d.name));
  const declKeys = new Set(members.keys());
  const knownKeys = new Set<string>();
  let declSuperseded = false;
  // An annotation naming its own type supersedes the unattributed
  // declaration: drop its members before merging the annotation's,
  // so a Partial<...> annotation is not overridden by the sibling
  // declaration's requiredness for the same names.
  const supersedeDecl = () => {
    if (declSuperseded) return;
    declSuperseded = true;
    for (const key of declKeys) {
      members.delete(key);
      memberTypes.delete(key);
    }
  };

  const mergeMembers = (from: Map<string, boolean>) => {
    for (const [name, required] of from) {
      if (!members.has(name) || required) members.set(name, required);
      knownKeys.add(name);
    }
  };

  // Read one named type declaration (interface/type, any name) from a
  // text: the annotation may reference a type that is not spelled
  // *Props, or one imported from a sibling types file. Composition
  // with an unread base, a trailing union, or an index signature
  // makes the reading partial instead of exact.
  const readNamedDecl = (
    text: string,
    name: string,
    seen: Set<string> = new Set()
  ): { members: Map<string, boolean>; passthrough: boolean; partial: boolean } | null => {
    if (seen.has(name)) return null;
    seen.add(name);
    const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const match = new RegExp(
      `(?:interface|type)\\s+${escapedName}\\b(?:<[^<>]*>)?([^{;]*?)\\{`
    ).exec(text);
    if (!match) {
      // Brace-less derivation: type MidProps = Omit<Base, 'x'> —
      // resolve the alias expression instead of giving up.
      const alias = new RegExp(
        `\\btype\\s+${escapedName}\\b\\s*(?:<[^<>]*>)?\\s*=\\s*`
      ).exec(text);
      if (!alias) return null;
      const expr = readTypeExprUntilSemicolon(text, alias.index + alias[0].length);
      return expr ? readTypeExpr(text, expr, seen) : null;
    }
    const blockStart = match.index + match[0].length - 1;
    const block = balancedBlock(text, blockStart);
    if (block === null) return null;
    const after = text.slice(blockStart + block.length + 2);
    const found = new Map<string, boolean>();
    let declPartial = false;
    let declPassthrough = false;
    const composed = splitTopLevelComposition(
      normalizeOmitHtmlAttributes(match[1])
        .replace(/^\s*=\s*/, '')
        .replace(/^\s*extends\s+/, '')
        .replace(/\s*=\s*$/, '')
    );
    // A named base declared in the same text (or, for this file,
    // imported from a relative file) is readable: merge its members
    // recursively instead of downgrading the whole signature to
    // partial. An unreadable or cyclic base stays partial.
    const mergeBase = (part: string) => {
      const name = part.match(/^(\w+)\s*(?:<[\s\S]*>)?$/)?.[1];
      if (!name) {
        declPartial = true;
        return;
      }
      let base = readNamedDecl(text, name, new Set(seen));
      if (!base && text === sourceText) {
        const imported = importMap.get(name);
        const importedText =
          imported && resolveImportText
            ? resolveImportText(imported.specifier)
            : null;
        base = importedText
          ? readNamedDecl(importedText, imported!.original, new Set(seen))
          : null;
      }
      if (!base) {
        declPartial = true;
        return;
      }
      for (const [member, required] of base.members) {
        if (!found.has(member) || required) found.set(member, required);
      }
      declPassthrough = declPassthrough || base.passthrough;
      declPartial = declPartial || base.partial;
    };
    // A utility derivation composed into the declaration
    // (type XProps = Omit<Base, 'x'> & { ... }) resolves through
    // the same expression reader as a brace-less alias.
    const mergeExpr = (part: string) => {
      const result = readTypeExpr(text, part, new Set(seen));
      if (!result) {
        declPartial = true;
        return;
      }
      for (const [member, required] of result.members) {
        if (!found.has(member) || required) found.set(member, required);
      }
      declPassthrough = declPassthrough || result.passthrough;
      declPartial = declPartial || result.partial;
    };
    for (const part of composed) {
      if (/^(?:React\.)?(?:\w*HTMLAttributes|DOMAttributes|AriaAttributes)\b/.test(part)) declPassthrough = true;
      else if (/^(?:React\.)?PropsWithChildren\b/.test(part)) found.set('children', false);
      else if (/^(?:React\.)?(?:PropsWithRef|PropsWithoutRef|PickedAttributes)\b/.test(part)) {
        // Ref wrapper adds no plan prop; picked keys added below.
      } else if (/^(?:Omit|Pick|Partial|Required|Readonly|VariantProps|Record|ComponentProps(?:WithoutRef|WithRef)?)\s*</.test(part)) mergeExpr(part);
      else mergeBase(part);
    }
    for (const key of pickedAttributeKeys(normalizeOmitHtmlAttributes(match[1]))) {
      if (!found.has(key)) found.set(key, false);
    }
    if (!parsePropMembers(block, found, memberTypes)) declPartial = true;
    if (/^\s*&/.test(after)) {
      const trailingRest = after.replace(/^\s*&\s*/, '');
      const trailing = normalizeOmitHtmlAttributes(
        readTypeExprUntilSemicolon(trailingRest, 0) ??
          trailingRest.split(';')[0]
      );
      const trailingParts = splitTopLevelComposition(trailing);
      if (trailingParts.length === 0) declPartial = true;
      for (const part of trailingParts) {
        if (/^(?:React\.)?(?:\w*HTMLAttributes|DOMAttributes|AriaAttributes)\b/.test(part)) declPassthrough = true;
        else if (/^(?:React\.)?PickedAttributes\b/.test(part)) {
          for (const key of pickedAttributeKeys(trailing)) {
            if (!found.has(key)) found.set(key, false);
          }
        } else if (
          /^(?:Omit|Pick|Partial|Required|Readonly|VariantProps|Record|ComponentProps(?:WithoutRef|WithRef)?)\s*</.test(part) ||
          part.startsWith('{')
        ) mergeExpr(part);
        else mergeBase(part);
      }
    }
    if (/^\s*\|/.test(after)) {
      declPartial = true;
      for (const key of found.keys()) found.set(key, false);
      // The other branches' members are real props too; register
      // them optional instead of rejecting them as unknown.
      const unionRest = readTypeExprUntilSemicolon(after, 0);
      const branches = unionRest
        ? readTypeExpr(text, `{${block}}${unionRest}`, new Set(seen))
        : null;
      if (branches) {
        for (const member of branches.members.keys()) {
          if (!found.has(member)) found.set(member, false);
        }
        declPassthrough = declPassthrough || branches.passthrough;
      }
    }
    return { members: found, passthrough: declPassthrough, partial: declPartial };
  };

  const importMap = new Map<string, { original: string; specifier: string }>();
  for (const match of sourceText.matchAll(
    /import\s+(?:type\s+)?\{([^}]+)\}\s+from\s+['"]([^'"]+)['"]/g
  )) {
    for (const entry of match[1].split(',')) {
      const parsed = entry.trim().match(/^(?:type\s+)?(\w+)(?:\s+as\s+(\w+))?$/);
      if (parsed) {
        importMap.set(parsed[2] ?? parsed[1], {
          original: parsed[1],
          specifier: match[2],
        });
      }
    }
  }

  type ReadTypeResult = {
    members: Map<string, boolean>;
    passthrough: boolean;
    partial: boolean;
  };

  // Variant axes of a cva()/tv() config: const chipVariants =
  // cva('base', { variants: { tone: {...}, size: {...} } }).
  // Returns the axis names, [] for a config without variants, or
  // null when the definition cannot be read exactly (variants
  // held in a variable, definition not in this file or a
  // relative import).
  const readVariantAxes = (text: string, name: string): string[] | null => {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const clean = stripTypeComments(text);
    const def = new RegExp(
      `(?:const|let|var)\\s+${escaped}\\b[^=;]*=\\s*(?:[\\w.]+\\s*\\(\\s*)?(?:cva|tv)\\s*\\(`
    ).exec(clean);
    if (!def) {
      if (text !== sourceText) return null;
      const imported = importMap.get(name);
      const importedText =
        imported && resolveImportText
          ? resolveImportText(imported.specifier)
          : null;
      return importedText ? readVariantAxes(importedText, imported!.original) : null;
    }
    const call = balancedParens(clean, def.index + def[0].length - 1);
    if (call === null) return null;
    const variantsAt = /\bvariants\s*:/.exec(call);
    if (!variantsAt) return [];
    const afterColon = call.slice(variantsAt.index + variantsAt[0].length);
    const braceAt = afterColon.search(/\S/);
    if (braceAt === -1 || afterColon[braceAt] !== '{') return null;
    const block = balancedBlock(afterColon, braceAt);
    if (block === null) return null;
    const axes: string[] = [];
    for (const entry of splitTopLevelEntries(block)) {
      if (!entry.trim()) continue;
      const axis = entry.trim().match(/^['"]?([A-Za-z_$][\w$-]*)['"]?\s*:/)?.[1];
      if (!axis) return null;
      axes.push(axis);
    }
    return axes;
  };

  // Read a props type expression: a named base, an inline member
  // block, an intersection/union of those, or a utility derivation
  // of a readable base (Omit/Pick/Partial/Required/Readonly —
  // the standard way a custom component reuses a shared base).
  // Returns null when nothing in the expression can be read, so
  // callers keep the no-exact-claim fallback instead of guessing.
  const readTypeExpr = (
    text: string,
    rawExpr: string,
    seen: Set<string> = new Set()
  ): ReadTypeResult | null => {
    const expr = normalizeOmitHtmlAttributes(rawExpr.trim());
    if (!expr) return null;
    // Union: only the common reading is safe — every branch's
    // members known, none required, never exact.
    const unionParts = splitTopLevelUnion(expr);
    if (unionParts.length > 1) {
      const members = new Map<string, boolean>();
      let passthrough = false;
      let readAny = false;
      for (const part of unionParts) {
        const branch = readTypeExpr(text, part, new Set(seen));
        if (!branch) continue;
        readAny = true;
        passthrough = passthrough || branch.passthrough;
        for (const member of branch.members.keys()) members.set(member, false);
      }
      return readAny ? { members, passthrough, partial: true } : null;
    }
    const parts = splitTopLevelComposition(expr);
    if (parts.length > 1) {
      const members = new Map<string, boolean>();
      let passthrough = false;
      let partial = false;
      let readAny = false;
      for (const part of parts) {
        const result = readTypeExpr(text, part, new Set(seen));
        if (!result) {
          partial = true;
          continue;
        }
        readAny = true;
        passthrough = passthrough || result.passthrough;
        partial = partial || result.partial;
        for (const [member, required] of result.members) {
          if (!members.has(member) || required) members.set(member, required);
        }
      }
      return readAny ? { members, passthrough, partial } : null;
    }
    if (expr.startsWith('{')) {
      const block = balancedBlock(expr, 0);
      if (block === null) return null;
      const members = new Map<string, boolean>();
      const exact = parsePropMembers(block, members, memberTypes);
      return { members, passthrough: false, partial: !exact };
    }
    if (expr.startsWith('(') && expr.endsWith(')')) {
      return readTypeExpr(text, expr.slice(1, -1), seen);
    }
    const named = expr.match(/^([\w.]+)\s*(<)?/);
    if (!named) return null;
    const baseName = named[1].split('.').pop()!;
    let genericInner: string | null = null;
    if (named[2]) {
      const rest = expr.slice(named[0].length);
      let depth = 1;
      let end = -1;
      for (let i = 0; i < rest.length; i++) {
        if (rest[i] === '<') depth++;
        else if (rest[i] === '>') {
          depth--;
          if (depth === 0) {
            end = i;
            break;
          }
        }
      }
      if (end === -1 || rest.slice(end + 1).trim()) return null;
      genericInner = rest.slice(0, end);
    } else if (expr.slice(named[0].length).trim()) {
      return null;
    }
    if (
      /^(?:\w*HTMLAttributes|DOMAttributes|AriaAttributes|DetailedHTMLProps|HTMLProps|SVGProps)$/.test(baseName) ||
      (/^ComponentProps(?:WithoutRef|WithRef)?$/.test(baseName) &&
        genericInner !== null &&
        /^\s*(['"])[\w-]+\1\s*$/.test(genericInner))
    ) {
      return { members: new Map(), passthrough: true, partial: false };
    }
    if (baseName === 'PickedAttributes' && genericInner !== null) {
      const members = new Map<string, boolean>();
      for (const key of pickedAttributeKeys(expr)) members.set(key, false);
      return { members, passthrough: false, partial: false };
    }
    if (genericInner !== null && baseName === 'PropsWithChildren') {
      const inner = readTypeExpr(text, genericInner, seen);
      if (!inner) return null;
      if (!inner.members.has('children')) inner.members.set('children', false);
      return inner;
    }
    if (
      genericInner !== null &&
      (baseName === 'PropsWithRef' || baseName === 'PropsWithoutRef')
    ) {
      return readTypeExpr(text, genericInner, seen);
    }
    if (
      genericInner !== null &&
      /^(?:Omit|Pick|Partial|Required|Readonly)$/.test(baseName)
    ) {
      const args = splitTopLevelEntries(genericInner);
      const inner = readTypeExpr(text, args[0], seen);
      if (!inner) return null;
      const members = new Map(inner.members);
      if (baseName === 'Partial') {
        for (const member of members.keys()) members.set(member, false);
        return { members, passthrough: inner.passthrough, partial: inner.partial };
      }
      if (baseName === 'Required') {
        for (const member of members.keys()) members.set(member, true);
        return { members, passthrough: inner.passthrough, partial: inner.partial };
      }
      if (baseName === 'Readonly') {
        return { members, passthrough: inner.passthrough, partial: inner.partial };
      }
      // Omit/Pick keys must be quoted literals; keyof or a computed
      // key list cannot be read exactly.
      const keyText = args.slice(1).join(',');
      const keys = [...keyText.matchAll(/['"]([\w-]+)['"]/g)].map((m) => m[1]);
      if (keys.length === 0 || /[^\s|,'"[\w-]]/.test(keyText.replace(/['"][\w-]+['"]/g, ''))) {
        return { members, passthrough: inner.passthrough, partial: true };
      }
      if (baseName === 'Omit') {
        for (const key of keys) members.delete(key);
        return { members, passthrough: inner.passthrough, partial: inner.partial };
      }
      const picked = new Map<string, boolean>();
      for (const key of keys) {
        if (members.has(key)) picked.set(key, members.get(key)!);
        else if (inner.passthrough) picked.set(key, false);
      }
      return { members: picked, passthrough: false, partial: inner.partial };
    }
    if (genericInner !== null && /^(?:Exclude|Extract)$/.test(baseName)) {
      return null;
    }
    // VariantProps<typeof chipVariants>: the variant axes live in
    // the cva()/tv() config object, not in a type declaration.
    // This is the standard shadcn-style signature, yet it bailed
    // to the invented common axes, so the real label/tone/size
    // were rejected while invented variant/status validated.
    // Axes are optional (defaults apply); class/className ride
    // along. An unreadable config (variants held in a variable,
    // definition in an unread package) stays unread, never exact.
    if (genericInner !== null && baseName === 'VariantProps') {
      const target = genericInner.trim().match(/^typeof\s+([\w.]+)$/)?.[1];
      if (!target) return null;
      const axes = readVariantAxes(text, target.split('.').pop()!);
      if (!axes) return null;
      const members = new Map<string, boolean>();
      for (const axis of axes) members.set(axis, false);
      members.set('className', false);
      members.set('class', false);
      return { members, passthrough: false, partial: false };
    }
    // Record<'label' | 'tone', string>: literal keys are required
    // members. Record<string, ...> is an index signature —
    // arbitrary props, so partial with no named members.
    if (genericInner !== null && baseName === 'Record') {
      const keyText = splitTopLevelEntries(genericInner)[0]?.trim() ?? '';
      if (/^(?:string|number|symbol)$/.test(keyText)) {
        return { members: new Map(), passthrough: false, partial: true };
      }
      const keys = [...keyText.matchAll(/['"]([\w-]+)['"]/g)].map((m) => m[1]);
      if (keys.length === 0 || /[^\s|,'"[\w-]]/.test(keyText.replace(/['"][\w-]+['"]/g, ''))) {
        return null;
      }
      const members = new Map<string, boolean>();
      for (const key of keys) members.set(key, true);
      return { members, passthrough: false, partial: false };
    }
    // ComponentProps<typeof BaseChip>: reuse of a sibling
    // component's API. Read its *Props declaration in this file
    // or through a relative import; an unread component stays
    // unread instead of inventing axes.
    if (
      genericInner !== null &&
      /^ComponentProps(?:WithoutRef|WithRef)?$/.test(baseName)
    ) {
      const target = genericInner.trim().match(/^typeof\s+([\w.]+)$/)?.[1];
      if (!target) return null;
      const propsName = `${target.split('.').pop()!}Props`;
      let result = readNamedDecl(text, propsName, new Set(seen));
      if (!result && text === sourceText) {
        const imported = importMap.get(target.split('.').pop()!);
        const importedText =
          imported && resolveImportText
            ? resolveImportText(imported.specifier)
            : null;
        result = importedText
          ? readNamedDecl(importedText, `${imported!.original}Props`, new Set(seen))
          : null;
      }
      return result;
    }
    // Plain named base (generic arguments do not change the member
    // names): same file first, then a relative import.
    let result = readNamedDecl(text, baseName, new Set(seen));
    if (!result && text === sourceText) {
      const imported = importMap.get(baseName);
      const importedText =
        imported && resolveImportText
          ? resolveImportText(imported.specifier)
          : null;
      result = importedText
        ? readNamedDecl(importedText, imported!.original, new Set(seen))
        : null;
    }
    return result;
  };

  // A parameter annotation naming a type this file does not declare
  // used to leave the destructured names claiming to be the exact
  // signature: a required prop was never enforced and a real
  // non-destructured prop was rejected as unknown. Read the type
  // from this file or its relative import when possible; otherwise
  // the signature is partial, never exact and never invented.
  const resolveNamedType = (localName: string) => {
    if (selectedDeclNames.has(localName)) return;
    supersedeDecl();
    const local = readNamedDecl(sourceText, localName);
    if (local) {
      mergeMembers(local.members);
      passthrough = passthrough || local.passthrough;
      partial = partial || local.partial;
      return;
    }
    const imported = importMap.get(localName);
    const importedText =
      imported && resolveImportText ? resolveImportText(imported.specifier) : null;
    const remote = importedText
      ? readNamedDecl(importedText, imported!.original)
      : null;
    if (remote) {
      mergeMembers(remote.members);
      passthrough = passthrough || remote.passthrough;
      partial = partial || remote.partial;
      return;
    }
    partial = true;
  };

  // Resolve the selected declaration's composed parts (named
  // bases, utility derivations, brace-less aliases). Every part
  // must read fully (locally or through a relative import); one
  // unread part means the member list is incomplete, so no
  // exact claim.
  for (const part of pendingParts) {
    const base = readTypeExpr(sourceText, part);
    // A union alias (type XProps = { label } | { text }) is
    // readable as known-but-partial: every branch's members
    // register, none required, never exact. Bailing to null
    // replaced the real API with the invented common axes.
    if (base?.partial && splitTopLevelUnion(part).length > 1) {
      partial = true;
      for (const member of base.members.keys()) {
        members.set(member, false);
        declKeys.add(member);
      }
      passthrough = passthrough || base.passthrough;
      continue;
    }
    if (!base || base.partial) return null;
    for (const [member, required] of base.members) {
      if (!members.has(member) || required) members.set(member, required);
      declKeys.add(member);
    }
    passthrough = passthrough || base.passthrough;
  }

  const analyzeTypeExpr = (rawExpr: string, topLevel = true) => {
    // Cut at the first top-level ',', '=', ';' or unmatched ')':
    // the expression may be followed by another parameter, a
    // default value, or the function body.
    let expr = '';
    let brace = 0;
    let paren = 0;
    let bracket = 0;
    let angle = 0;
    let quote: string | null = null;
    for (let i = 0; i < rawExpr.length; i++) {
      const ch = rawExpr[i];
      if (quote) {
        expr += ch;
        if (ch === '\\') expr += rawExpr[++i] ?? '';
        else if (ch === quote) quote = null;
        continue;
      }
      if (ch === "'" || ch === '"' || ch === '`') quote = ch;
      else if (ch === '{') brace++;
      else if (ch === '}') brace = Math.max(0, brace - 1);
      else if (ch === '(') paren++;
      else if (ch === ')') {
        if (paren === 0 && brace === 0 && angle === 0) break;
        paren = Math.max(0, paren - 1);
      } else if (ch === '[') bracket++;
      else if (ch === ']') bracket = Math.max(0, bracket - 1);
      else if (ch === '<') angle++;
      else if (ch === '>' && rawExpr[i - 1] !== '=') angle = Math.max(0, angle - 1);
      if (
        (ch === ',' || ch === ';' || (ch === '=' && rawExpr[i + 1] !== '>')) &&
        brace === 0 && paren === 0 && bracket === 0 && angle === 0
      ) {
        break;
      }
      expr += ch;
    }
    expr = expr.trim();
    if (!expr) return;
    sawSignature = true;

    const analyzeComposition = (remainder: string, branchKeys: Set<string>) => {
      const rest = remainder.trim();
      if (rest.startsWith('&')) {
        analyzeTypeExpr(rest.slice(1), false);
      } else if (rest.startsWith('|')) {
        partial = true;
        for (const key of branchKeys) members.set(key, false);
        const before = new Set(members.keys());
        analyzeTypeExpr(rest.slice(1), false);
        for (const key of members.keys()) {
          if (!before.has(key)) members.set(key, false);
        }
      }
    };

    if (expr.startsWith('{')) {
      if (topLevel) supersedeDecl();
      const block = balancedBlock(expr, 0);
      if (block === null) {
        partial = true;
        return;
      }
      const before = new Set(members.keys());
      if (!parsePropMembers(block, members, memberTypes)) partial = true;
      const added = new Set<string>();
      for (const key of members.keys()) {
        if (!before.has(key)) {
          added.add(key);
          knownKeys.add(key);
        }
      }
      analyzeComposition(expr.slice(block.length + 2), added);
      return;
    }

    const named = expr.match(/^([\w.]+)\s*(<)?/);
    if (!named) {
      partial = true;
      return;
    }
    const base = named[1].split('.').pop()!;
    let remainder = expr.slice(named[0].length);
    let genericInner: string | null = null;
    if (named[2]) {
      let depth = 1;
      let end = -1;
      for (let i = 0; i < remainder.length; i++) {
        if (remainder[i] === '<') depth++;
        else if (remainder[i] === '>') {
          depth--;
          if (depth === 0) {
            end = i;
            break;
          }
        }
      }
      if (end === -1) {
        partial = true;
        return;
      }
      genericInner = remainder.slice(0, end);
      remainder = remainder.slice(end + 1);
    }
    const before = new Set(members.keys());
    if (base === 'PropsWithChildren' && genericInner !== null) {
      if (!members.has('children')) members.set('children', false);
      knownKeys.add('children');
      analyzeTypeExpr(genericInner, topLevel);
    } else if (
      (base === 'PropsWithRef' || base === 'PropsWithoutRef') &&
      genericInner !== null
    ) {
      analyzeTypeExpr(genericInner, topLevel);
    } else if (
      /^(?:\w*HTMLAttributes|DOMAttributes|AriaAttributes|DetailedHTMLProps|HTMLProps|SVGProps)$/.test(base) ||
      (/^ComponentProps(?:WithoutRef|WithRef)?$/.test(base) &&
        genericInner !== null &&
        /^\s*(['"])[\w-]+\1\s*$/.test(genericInner))
    ) {
      passthrough = true;
      if (topLevel) supersedeDecl();
    } else if (
      genericInner !== null &&
      /^(?:Omit|Pick|Partial|Required|Readonly|Record|Exclude|Extract|VariantProps|ComponentProps(?:WithoutRef|WithRef)?)$/.test(base)
    ) {
      if (topLevel) supersedeDecl();
      // A utility derivation of a readable base in an annotation
      // (({ label }: Omit<BaseProps, 'internal'>)) registers the
      // transformed members; native-attribute derivations keep
      // their passthrough / picked-keys reading through the same
      // expression reader. An unreadable base stays partial.
      const result = readTypeExpr(sourceText, expr);
      if (!result) {
        partial = true;
      } else {
        passthrough = passthrough || result.passthrough;
        partial = partial || result.partial;
        for (const [member, required] of result.members) {
          if (!members.has(member) || required) members.set(member, required);
          knownKeys.add(member);
        }
      }
    } else {
      resolveNamedType(base);
    }
    const added = new Set<string>();
    for (const key of members.keys()) {
      if (!before.has(key)) added.add(key);
    }
    analyzeComposition(remainder, added);
  };

  // With the component's own *Props attributed, inline types and
  // destructured lists in the file belong to sibling components as
  // often as to this one; the declaration alone is authoritative.
  // Without an attributed declaration the same attribution applies
  // to parameter lists: a sibling component's inline type (or a
  // helper function's) used to merge into this component, forcing
  // required props it does not accept and admitting invented ones.
  // Only the component's own parameter list is read; several
  // unattributable lists make no exact claim, a single list keeps
  // the legacy reading (anonymous default export).
  let paramScope = '';
  if (!attributed) {
    // Parameter lists are found by balanced scanning, not by a
    // brace-free regex: a default value with braces (style = {},
    // onClose = () => {}) or a nested destructure (user: { name })
    // used to make the whole signature unreadable, falling back to
    // the invented common axes. A candidate must open with a
    // destructure and be followed by a body/arrow (a definition,
    // not a call site passing an object literal).
    const candidates: { text: string; own: boolean; prefix: string }[] = [];
    let coveredUntil = -1;
    for (let i = 0; i < sourceText.length; i++) {
      if (sourceText[i] !== '(' || i < coveredUntil) continue;
      const text = balancedParens(sourceText, i);
      if (text === null || !/^\(\s*\{/.test(text)) continue;
      const after = sourceText.slice(i + text.length, i + text.length + 200);
      if (!/^\s*(?:=>|\{|:\s*[\w.<>\[\]|& ]+?(?:\{|=>))/.test(after)) continue;
      coveredUntil = i + text.length;
      const prefix = sourceText.slice(Math.max(0, i - 400), i);
      candidates.push({
        text,
        prefix,
        own: componentName ? definesComponent(prefix, componentName) : false,
      });
    }
    const own = candidates.filter((c) => c.own);
    let selected: { text: string; own: boolean; prefix: string }[];
    if (own.length > 0) {
      selected = own;
    } else if (componentName && candidates.length > 1) {
      return null;
    } else {
      selected = candidates;
    }
    paramScope = selected.map((c) => c.text).join('\n');
    if (
      /\b(?:\w*HTMLAttributes|DOMAttributes|AriaAttributes)\s*</.test(
        normalizeOmitHtmlAttributes(paramScope)
      )
    ) {
      passthrough = true;
    }

    for (const candidate of selected) {
      const braceIndex = candidate.text.indexOf('{');
      const destructure = balancedBlock(candidate.text, braceIndex);
      if (destructure === null) continue;
      sawSignature = true;
      // Parameter type first, so its requiredness wins over the
      // destructured names below: ({ label }: { label: string }),
      // ({ label }: ImportedProps), PropsWithChildren<...>, and
      // compositions with an unread base (partial, not exact).
      const annotation = candidate.text.slice(braceIndex + destructure.length + 2);
      const annotationType = annotation.match(/^\s*:\s*([\s\S]*)$/)?.[1];
      if (annotationType) analyzeTypeExpr(annotationType);
      // The props type may ride on the definition instead of the
      // parameter: const X: React.FC<Props> = ({ label }) => ...,
      // forwardRef<Ref, Props>(({ label }, ref) => ...),
      // memo<Props>(({ label }) => ...). An unread type there made
      // the destructured names claim exactness the same way.
      if (candidate.own || selected.length === 1) {
        const definitionAt = componentName
          ? candidate.prefix.search(
              new RegExp(
                `(?:const|let|var)\\s+${componentName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`
              )
            )
          : -1;
        const tail =
          definitionAt >= 0 ? candidate.prefix.slice(definitionAt) : candidate.prefix;
        const fc = tail.match(
          /(?:React\.)?(?:FC|FunctionComponent|ComponentType)\s*<\s*([\w.]+)\s*>/
        );
        const wrapped = candidate.prefix.match(
          /(?:React\.)?(forwardRef|memo)\s*<([\s\S]*)>\s*\(\s*$/
        );
        if (fc) {
          analyzeTypeExpr(fc[1]);
        } else if (wrapped) {
          const segments = splitTopLevelEntries(wrapped[2]);
          analyzeTypeExpr(
            wrapped[1] === 'forwardRef' ? segments[segments.length - 1] : segments[0]
          );
        }
      }
      // Destructured parameter list: ({ label, count = 0, ...rest }: Props)
      for (const entry of splitTopLevelEntries(stripTypeComments(destructure))) {
        const trimmed = entry.trim();
        if (!trimmed) continue;
        if (trimmed.startsWith('...')) { passthrough = true; continue; }
        const name = trimmed.match(/^['"]?([A-Za-z_$][\w$-]*)['"]?/)?.[1];
        if (name) {
          knownKeys.add(name);
          if (!members.has(name)) members.set(name, false);
        }
      }
    }
    // An annotation naming its own type supersedes a single
    // unattributed *Props declaration in the file (a sibling's):
    // its members must not stay registered on this component.
    if (declSuperseded) {
      for (const key of declKeys) {
        if (!knownKeys.has(key)) members.delete(key);
      }
    }
  }

  if (attributed
    ? selectedDecls.some((d) => /PropsWithChildren/.test(d.header))
    : /PropsWithChildren/.test(paramScope)) {
    sawSignature = true;
    if (!members.has('children')) members.set('children', false);
  }

  if (!sawSignature && componentName && !attributed) {
    // No destructure and no *Props declaration, but the definition
    // still names its props type: function X(props: ImportedProps),
    // const X: React.FC<Props> = (props) => ..., class X extends
    // Component<Props>, forwardRef<Ref, Props>((props, ref) => ...).
    // Falling back to the invented common axes rejected the real
    // API and validated axes the component does not accept.
    const escapedName = componentName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const typedParam = new RegExp(
      `(?:function\\s+${escapedName}\\s*\\(\\s*\\w+\\s*:\\s*|(?:const|let|var)\\s+${escapedName}\\b[^=;]*=\\s*(?:function\\s*)?\\(\\s*\\w+\\s*:\\s*)`
    ).exec(sourceText);
    const fcDecl = new RegExp(
      `(?:const|let|var)\\s+${escapedName}\\s*:\\s*(?:React\\.)?(?:FC|FunctionComponent|ComponentType)\\s*<\\s*([\\w.]+)\\s*>`
    ).exec(sourceText);
    const classDecl = new RegExp(
      `class\\s+${escapedName}\\s+extends\\s+(?:React\\.)?(?:Pure)?Component\\s*<\\s*([\\w.]+)\\s*>`
    ).exec(sourceText);
    const wrapped = new RegExp(
      `(?:const|let|var)\\s+${escapedName}\\b[^=;]*=\\s*(?:React\\.)?(forwardRef|memo)\\s*<([\\s\\S]*?)>\\s*\\(`
    ).exec(sourceText);
    if (typedParam) {
      analyzeTypeExpr(sourceText.slice(typedParam.index + typedParam[0].length));
    } else if (fcDecl) {
      analyzeTypeExpr(fcDecl[1]);
    } else if (classDecl) {
      analyzeTypeExpr(classDecl[1]);
    } else if (wrapped) {
      const segments = splitTopLevelEntries(wrapped[2]);
      analyzeTypeExpr(
        wrapped[1] === 'forwardRef' ? segments[segments.length - 1] : segments[0]
      );
    }
    if (declSuperseded) {
      for (const key of declKeys) {
        if (!knownKeys.has(key)) members.delete(key);
      }
    }
  }

  if (!sawSignature) {
    // A component that takes no props at all: exact empty signature.
    // The empty parameter list must be this component's own — a
    // no-argument helper in the file does not make a component
    // whose props type lives elsewhere prop-less.
    const escaped = componentName?.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const takesNoProps = escaped
      ? new RegExp(
          `(?:function\\s+${escaped}\\s*\\(\\s*\\)|(?:const|let|var)\\s+${escaped}\\b[^=;]*=\\s*(?:[\\w.]+\\s*\\(\\s*)?\\(\\s*\\)\\s*=>)`
        ).test(sourceText)
      : /(?:function\s+\w+\s*\(\s*\)|const\s+\w+\s*(?::[^=]+)?=\s*\(\s*\)\s*=>)/.test(sourceText);
    if (takesNoProps) {
      return { names: [], required: [], passthrough: false };
    }
    return null;
  }
  const types: Record<string, PrimitivePropType | PrimitivePropType[]> = {};
  const options: Record<string, Array<string | number | boolean>> = {};
  const nonScalar: Record<string, NonScalarPropKind> = {};
  for (const [name, record] of memberTypes) {
    if (record === 'ambiguous' || !members.has(name)) continue;
    if (typeof record === 'object' && !Array.isArray(record) && 'options' in record) options[name] = record.options;
    else if (typeof record === 'object' && !Array.isArray(record)) nonScalar[name] = record.nonScalar;
    else types[name] = record;
  }
  return {
    names: [...members.keys()],
    required: [...members.entries()].filter(([, req]) => req).map(([name]) => name),
    ...(Object.keys(types).length > 0 ? { types } : {}),
    ...(Object.keys(options).length > 0 ? { options } : {}),
    ...(Object.keys(nonScalar).length > 0 ? { nonScalar } : {}),
    passthrough,
    ...(partial ? { partial: true } : {}),
  };
}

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
  // disabled/loading/isIconOnly are the real Button props: without them
  // a plan could not disable or spin its submit button (the status axis
  // covers the visual state, these cover the actual behavior).
  // `form` associates a control/button outside the <form> element
  // (modal footer, sticky submit bar) with its form by id, like the
  // native form attribute; without it the value never submits.
  // Disclosure/toggle/nav trigger semantics: aria-expanded+aria-controls
  // name the panel a filter button opens, aria-haspopup its popup kind,
  // aria-pressed a toggle's state, aria-current the current-page CTA.
  // React Button spreads native attrs, but plans rejected all five.
  button: ['buttonType', 'form', 'name', 'value', 'disabled', 'loading', 'isIconOnly', 'aria-label', 'aria-expanded', 'aria-controls', 'aria-haspopup', 'aria-pressed', 'aria-current', 'href', 'target', 'rel', 'download', 'locale'],
  // Input constraints/keyboard hints: without minLength/pattern/
  // inputMode/enterKeyHint and numeric min/max/step a plan could not
  // express an OTP numeric keypad, a password minimum, or a bounded
  // quantity — the generated screen silently lost the constraint.
  // Initial values: defaultValue/defaultChecked are the uncontrolled
  // starting state of every form control. Without them an edit-form
  // plan generated blank fields and lost the saved selection.
  input: ['defaultValue', 'label', 'aria-label', 'placeholder', 'name', 'form', 'autoComplete', 'inputType', 'required', 'disabled', 'readOnly', 'autoFocus', 'minLength', 'maxLength', 'pattern', 'inputMode', 'enterKeyHint', 'spellCheck', 'autoCapitalize', 'autoCorrect', 'min', 'max', 'step', 'accept', 'multiple', 'clearable', 'passwordToggle', 'helperText', 'error', 'locale'],
  textarea: ['defaultValue', 'label', 'aria-label', 'placeholder', 'name', 'form', 'autoComplete', 'required', 'disabled', 'readOnly', 'autoFocus', 'clearable', 'rows', 'autoResize', 'maxRows', 'minLength', 'maxLength', 'inputMode', 'enterKeyHint', 'spellCheck', 'autoCapitalize', 'autoCorrect', 'helperText', 'error', 'locale'],
  select: ['defaultValue', 'label', 'aria-label', 'name', 'form', 'placeholder', 'loading', 'loadingText', 'emptyText', 'required', 'disabled', 'readOnly', 'autoFocus', 'clearable', 'options', 'helperText', 'error', 'locale'],
  combobox: ['defaultValue', 'label', 'aria-label', 'name', 'form', 'placeholder', 'loading', 'loadingText', 'emptyText', 'required', 'disabled', 'readOnly', 'autoFocus', 'autoComplete', 'clearable', 'options', 'helperText', 'error', 'locale'],
  'date-picker': ['defaultValue', 'label', 'aria-label', 'name', 'form', 'required', 'disabled', 'readOnly', 'autoFocus', 'autoComplete', 'min', 'max', 'clearable', 'helperText', 'error', 'locale'],
  checkbox: ['defaultChecked', 'label', 'aria-label', 'description', 'name', 'form', 'required', 'disabled', 'readOnly', 'autoFocus', 'indeterminate', 'helperText', 'error'],
  switch: ['defaultChecked', 'label', 'aria-label', 'name', 'form', 'required', 'disabled', 'readOnly', 'autoFocus', 'helperText', 'error'],
  radio: ['defaultValue', 'name', 'form', 'aria-label', 'required', 'disabled', 'readOnly', 'autoFocus', 'options', 'helperText', 'error'],
  'toggle-group': ['defaultValue', 'label', 'aria-label', 'name', 'form', 'required', 'disabled', 'readOnly', 'autoFocus', 'clearable', 'options', 'helperText', 'error', 'locale'],
  slider: ['defaultValue', 'label', 'aria-label', 'name', 'form', 'disabled', 'readOnly', 'autoFocus', 'min', 'max', 'step', 'showValue', 'helperText', 'error'],
  // options is the required React prop (TokenOption[]); without it a
  // plan token picker always generated options={[]} — no tokens to
  // pick. Same scalar spelling as select ("--atom-color-primary:Primary").
  'token-select': ['defaultValue', 'label', 'aria-label', 'name', 'form', 'placeholder', 'loading', 'loadingText', 'emptyText', 'required', 'disabled', 'readOnly', 'autoFocus', 'clearable', 'options', 'helperText', 'error', 'locale', 'showColorSwatch', 'showVarId', 'showValueBadge'],
  rating: ['defaultValue', 'label', 'aria-label', 'name', 'form', 'max', 'required', 'disabled', 'readOnly', 'autoFocus', 'clearable', 'helperText', 'error', 'locale'],
  // Dialogs: title names the panel, trigger labels the built-in open
  // button — without them a plan could not say how the dialog opens.
  modal: ['title', 'trigger', 'aria-label', 'closeOnBackdrop', 'closeOnEscape', 'showCloseButton', 'locale'],
  sheet: ['title', 'trigger', 'aria-label', 'closeOnBackdrop', 'closeOnEscape', 'showCloseButton', 'locale'],
  offcanvas: ['title', 'trigger', 'aria-label', 'description', 'placement', 'showCloseButton', 'closeOnBackdrop', 'closeOnEscape', 'locale'],
  // Display/navigation: without these a plan validated but generated a
  // hollow screen (Accordion content '', DropdownMenu items=[],
  // Pagination always 5 pages, Stepper current=0, Progress value=0).
  // `items` reuses the options spelling: Accordion "제목:내용, …",
  // DropdownMenu "edit:수정, delete:삭제".
  // `mode`/`openIds` are the plan spellings for Accordion type
  // single|multiple (plan `type` is the design type) and its initially
  // open item ids ("item-1,item-2", the ids generated from `items`).
  accordion: ['items', 'mode', 'openIds', 'emptyText', 'loading', 'loadingText', 'locale'],
  'dropdown-menu': ['trigger', 'items', 'emptyText', 'loading', 'loadingText', 'aria-label', 'locale'],
  // pageHrefTemplate ("/posts?page={page}") makes pagination real links;
  // without it a plan page list was buttons detached from the URL.
  pagination: ['totalPages', 'currentPage', 'pageHrefTemplate', 'aria-label', 'locale'],
  // items ("cart:장바구니:/cart, pay:결제") carries per-step hrefs; slash
  // children remain the label-only spelling. Done steps are navigation
  // back to earlier pages, so a plan step needs a real URL.
  stepper: ['items', 'current', 'aria-label', 'locale'],
  progress: ['value', 'max', 'indeterminate', 'showValue', 'aria-label'],
  alert: ['title', 'description', 'live', 'showCloseButton', 'locale'],
  toast: ['title', 'description', 'live', 'duration', 'showCloseButton', 'locale'],
  // `presence` is the plan spelling for Avatar status online|offline|busy
  // (plan `status` is the interaction status enum).
  // href makes the avatar a real link (comment author → profile page);
  // without it a plan avatar could only be a dead picture.
  avatar: ['src', 'alt', 'fallback', 'presence', 'locale', 'href', 'target', 'rel', 'download', 'disabled', 'aria-label', 'aria-current'],
  // Tooltip children is the trigger text; content is the bubble text.
  tooltip: ['content', 'position'],
  // Structured data (round 2): without these chart/tree/command-palette
  // always generated data={[]}/items={[]}, breadcrumb/bottom-nav could
  // only take slash labels (no href, no active item), and calendar could
  // not name a selected day. Scalar spellings: chart data
  // "1월:120, 2월:180", tree data "src > lib, README" (path segments),
  // breadcrumb items "홈:/, 프로필" (label:href), bottom-nav/command
  // items "home:홈, …" (id:label) with `active` naming the bottom-nav
  // item id, calendar selected "2026-12-25". `chartType` is the plan
  // spelling for Chart type line|bar|area.
  // Chart colors are token variables only ("var(--atom-…)"), matching
  // the studio token bindings; raw hex/named colors stay off-system.
  chart: ['data', 'chartType', 'height', 'loading', 'loadingText', 'emptyText', 'aria-label', 'locale', 'showGrid', 'showPoints', 'showLabels', 'showTooltip', 'disabled', 'strokeColor', 'fillColor', 'gridColor'],
  // Initial state: tabs defaultValue names the tab label to open on
  // (children "전체 / 완료", defaultValue "완료" — codegen maps it to
  // the generated tab-N value); tree defaultExpandedIds is a comma
  // list of node ids from `data` ("src,docs") to start expanded.
  tabs: ['defaultValue', 'aria-label', 'locale'],
  tree: ['data', 'selectedId', 'defaultExpandedIds', 'emptyText', 'loading', 'loadingText', 'aria-label', 'locale'],
  'command-palette': ['items', 'placeholder', 'emptyText', 'loading', 'loadingText', 'closeOnBackdrop', 'closeOnEscape', 'aria-label', 'locale'],
  breadcrumb: ['items', 'aria-label', 'locale', 'separator'],
  'bottom-nav': ['items', 'active', 'aria-label', 'locale'],
  // Calendar range: min/max are date strings like selected, disabledDates
  // is a comma list of them ("2026-12-13,2026-12-14") — without these a
  // booking plan could not block past days or holidays.
  calendar: ['selected', 'min', 'max', 'disabledDates', 'name', 'form', 'required', 'clearable', 'error', 'helperText', 'aria-label', 'locale'],
  // ThemeSwitcher initial/display state: without these a plan screen
  // always started on the SSOT theme, unlabeled, with the mode badge
  // and localStorage persistence on. allowInProduction is deliberately
  // NOT registered — the floating editor stays local-only.
  'theme-switcher': ['defaultThemeId', 'label', 'showModeBadge', 'persistKey', 'locale'],
  // Table scalar spelling: columns "이름, 상태", rows "홍길동, 활성;
  // 김영희, 대기" (";" separates rows). Without these a plan table
  // generated <Table>Table</Table> — bare text inside <table>.
  // caption names the table, emptyText fills the body when rows is
  // absent, striped/hoverable are the real Table props.
  table: ['columns', 'rows', 'caption', 'regionLabel', 'emptyText', 'loading', 'loadingText', 'locale', 'striped', 'hoverable'],
  // Round 3: Separator/Skeleton were the last display components with no
  // content props — a plan could not label a divider ("또는"), turn it
  // vertical (only the horizontal variant is registered), or size/circle
  // a loading skeleton (variant "circle" is not a real Skeleton prop).
  // Skeleton width/height are pixel numbers, like chart height.
  separator: ['label', 'orientation'],
  skeleton: ['circle', 'width', 'height'],
  // Layout/navigation structure: without these a plan could not make a
  // card interactive, drop container gutters for a full-bleed section,
  // stack a nav vertically, pin the navbar, or collapse the sidebar —
  // the generated layout reverted to defaults. nav/navbar/sidebar are
  // landmarks, so they take aria-label like breadcrumb/bottom-nav.
  // avatar/card/badge are href link surfaces like button: aria-label
  // names a link whose visible content is only an image, initials,
  // or a thumbnail, which alt/children alone cannot describe.
  // href makes the card a real link (detail-page navigation); without it
  // a plan card could only be a dead surface or a fake button.
  card: ['interactive', 'href', 'target', 'rel', 'download', 'disabled', 'aria-label', 'aria-current', 'locale'],
  // href makes the badge a real link (tag/topic chip → filtered list);
  // without it a plan badge could only be a dead label.
  // removable makes the badge a filter chip with a × remove button;
  // removeLabel/locale name that button for assistive tech.
  badge: ['href', 'target', 'rel', 'download', 'disabled', 'removable', 'removeLabel', 'locale', 'aria-label', 'aria-current'],
  // `as` names the semantic element (main/article/aside/…) so a plan
  // page body can be a landmark instead of always a plain div.
  // container/layout `as` can pick a landmark (main/aside/nav/…), so
  // they take aria-label like section: two asides in one plan must be
  // distinguishable by name, and both React components forward it.
  container: ['as', 'gutters', 'center', 'aria-label'],
  layout: ['as', 'aria-label'],
  nav: ['orientation', 'fluid', 'aria-label', 'locale'],
  navbar: ['sticky', 'bordered', 'aria-label', 'locale'],
  // Sidebar widths are CSS length strings ("20rem", "var(--…)") in
  // React; without them a plan sidebar always reverted to 260px/72px.
  sidebar: ['collapsed', 'width', 'collapsedWidth', 'aria-label', 'locale'],
  // Typography primitives: `as` is the semantic element (heading level /
  // p vs span), `size` rides the common size axis with per-component
  // values in COMPONENT_SIZES, measure caps line length, tone/align are
  // the text color/alignment enums. Without these a homepage plan could
  // not express a hero headline or subcopy at all.
  heading: ['as', 'measure', 'align', 'tone'],
  text: ['as', 'measure', 'align', 'tone'],
  eyebrow: ['as', 'measure', 'align', 'tone'],
  // Media frame: src/alt/caption carry the image and its accessible
  // name, aspect is the frame ratio enum, bordered the semantic frame
  // border. Without these a homepage plan could not express a product
  // screenshot with a caption at all.
  media: ['src', 'alt', 'caption', 'aspect', 'bordered'],
  // Site footer: brand/description/copyright carry the brand block and
  // legal line, columns the link groups ("제품:기능=/features; …").
  // Without these a homepage plan could not express its footer at all.
  footer: ['brand', 'description', 'columns', 'copyright', 'aria-label', 'locale'],
  // Homepage band: surface/bordered/spacing carry the alternating
  // section rhythm; split ratio/gap/align the asymmetric hero layout.
  // Without these a homepage plan could not express either at all.
  section: ['surface', 'bordered', 'spacing', 'aria-label'],
  split: ['ratio', 'gap', 'align'],
  // Responsive card/feature grid: cols is the desktop column count
  // (mobile collapses via the atom-grid-cols CSS), gap the spacing
  // token step. Grid shipped as a React export + CSS but was never
  // registered, so plans aliased it to layout and lost cols/gap.
  grid: ['cols', 'gap'],
  // Flex stack: direction/gap/align/justify/wrap are the StackProps
  // unions. Stack shipped as a React export + atom-stack CSS but was
  // never registered, so plans aliased it to layout and lost all five.
  stack: ['direction', 'gap', 'align', 'justify', 'wrap'],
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
  section: ['default'],
  split: ['default'],
  grid: ['default'],
  stack: ['default'],
  modal: ['default'],
  nav: ['default'],
  navbar: ['default'],
  // Homepage primitives: Media renders children inside the frame when
  // there is no src (video/code/custom surface) and Footer renders
  // children between the link columns and the copyright bar (newsletter
  // row), so both host default-slot nodes like the other containers.
  media: ['default'],
  footer: ['default'],
  offcanvas: ['default'],
  sheet: ['default'],
  sidebar: ['default'],
  tabs: ['default'],
  toast: ['default'],
};

function sha256(content: string | Buffer): string {
  return crypto.createHash('sha256').update(content).digest('hex');
}

/**
 * Line-ending-normalized bytes for hashing tracked text files. A Windows
 * CRLF checkout (or an editor that rewrites line endings) must hash
 * identically to the LF original, or `atomsystem check` reports fake drift
 * on every file. Byte-level so non-UTF8 content is preserved untouched;
 * buffers containing NUL are treated as binary and hashed raw.
 */
export function normalizeLineEndingsForHash(rawContent: Buffer): Buffer {
  // A UTF-8 BOM (Windows editor / PowerShell default) is not content
  // either: hashing it reports fake drift on an unchanged tokens.json.
  // UTF-16 (PowerShell 5.1 default) is the same content in another
  // encoding, not drift: hash its decoded UTF-8 form.
  const decoded =
    rawContent.length >= 2 &&
    ((rawContent[0] === 0xff && rawContent[1] === 0xfe) || (rawContent[0] === 0xfe && rawContent[1] === 0xff))
      ? Buffer.from(decodeAuthoredText(rawContent), 'utf-8')
      : rawContent;
  const content =
    decoded.length >= 3 && decoded[0] === 0xef && decoded[1] === 0xbb && decoded[2] === 0xbf
      ? decoded.subarray(3)
      : decoded;
  if (!content.includes(0x0d) || content.includes(0x00)) return content;
  const out = Buffer.alloc(content.length);
  let written = 0;
  for (let i = 0; i < content.length; i += 1) {
    const byte = content[i];
    if (byte === 0x0d) {
      out[written] = 0x0a;
      written += 1;
      if (content[i + 1] === 0x0a) i += 1;
    } else {
      out[written] = byte;
      written += 1;
    }
  }
  return out.subarray(0, written);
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

/**
 * The component file as it exists on disk: the canonical sourcePath,
 * or a case-variant of it (components/ui/button.tsx kept from a
 * shadcn-style project instead of the packaged Button.tsx). Without
 * this the manifest reported such a component as not installed while
 * `add` reported it kept, sending the user in a loop.
 */
function resolveActualSourcePath(cwd: string, sourcePath: string): string | null {
  const absPath = path.join(cwd, sourcePath);
  if (fs.existsSync(absPath)) return absPath;
  const dir = path.dirname(absPath);
  const base = path.basename(absPath).toLowerCase();
  try {
    const variant = fs.readdirSync(dir).find((entry) => entry.toLowerCase() === base);
    return variant ? path.join(dir, variant) : null;
  } catch {
    return null;
  }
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
    const hash = sha256(normalizeLineEndingsForHash(fs.readFileSync(absPath)));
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
    const parsed: unknown = parseJsonStrict(fs.readFileSync(tokensPath));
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

/**
 * Manifest path keys are always POSIX, whichever OS generated them.
 * Splitting on `path.sep` alone leaves Windows backslashes untouched when
 * the manifest is read/regenerated on POSIX (and vice versa), so normalize
 * both separators unconditionally.
 */
function toPosix(relPath: string): string {
  return relPath.replace(/\\/g, '/');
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
  // Only CSS variable names are token ids. A literal semantic value
  // (the imported brand hex) surfaces as paletteId '#ff0000' when the
  // registry is loaded back from disk; adding it made the manifest
  // written during analyze --import drift from the next check and
  // listed raw hexes as referenceable token ids.
  const addId = (id: string | undefined) => {
    if (id && id.startsWith('--')) ids.add(id);
  };
  for (const variable of registry.paletteVariables || []) {
    addId(variable.id);
  }
  for (const token of registry.statusTokens || []) {
    [token.id, token.paletteId, token.hoverPaletteId, token.subtlePaletteId].forEach(addId);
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
    const parsed = parseJsonStrict(fs.readFileSync(path.join(cwd, relPath))) as any;
    if (!parsed || typeof parsed !== 'object' || typeof parsed.id !== 'string' || !parsed.root) {
      return { template: null, error: `${relPath}: template must have string "id" and a "root" node` };
    }
    return { template: parsed as AtomTemplateFile };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'parse error';
    return { template: null, error: `${relPath}: ${msg}` };
  }
}

// Template files are hand-edited JSON, so every field is untrusted at
// runtime despite the static types. Shape-wrong values (tokenRefs or
// children as a string, layout as a string) must surface as named
// template errors, never as a raw TypeError stack from manifest
// generation — and never silently pass either.
const isTemplateRecord = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);

function collectTemplateRefs(
  node: TemplateNode | undefined,
  componentRefs: Set<string>,
  tokenRefs: Set<string>
): void {
  if (!isTemplateRecord(node)) return;
  if (typeof node.component === 'string') componentRefs.add(node.component);
  if (Array.isArray(node.tokenRefs)) {
    for (const ref of node.tokenRefs) {
      if (typeof ref === 'string') tokenRefs.add(ref);
    }
  }
  if (isTemplateRecord(node.layout)) {
    for (const [key, value] of Object.entries(node.layout)) {
      if (key.endsWith('Token') && typeof value === 'string') tokenRefs.add(value);
    }
  }
  if (isTemplateRecord(node.props)) {
    for (const value of Object.values(node.props)) {
      if (typeof value === 'string' && value.startsWith('--')) tokenRefs.add(value);
    }
  }
  if (Array.isArray(node.children)) {
    for (const child of node.children) collectTemplateRefs(child, componentRefs, tokenRefs);
  }
  if (isTemplateRecord(node.slots)) {
    for (const slotNodes of Object.values(node.slots)) {
      if (Array.isArray(slotNodes)) {
        for (const child of slotNodes) collectTemplateRefs(child, componentRefs, tokenRefs);
      }
    }
  }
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
  const checkLayout = (layout: unknown, where: string) => {
    if (layout === undefined) return;
    if (!isTemplateRecord(layout)) {
      errors.push(`${relPath}: ${where}.layout must be an object`);
      return;
    }
    for (const [key, value] of Object.entries(layout)) {
      if (!key.endsWith('Token')) continue;
      checkToken(value, `${where}.layout.${key}`, true);
      // Same value-type rule as plan validation: a color token in
      // gapToken would build into the manifest, then be dropped by
      // every generated screen and Figma bind without a word.
      if (typeof value === 'string' && knownTokens.has(value)) {
        const mismatch = layoutTokenTypeMismatch(key, value);
        if (mismatch) errors.push(`${relPath}: ${where}.layout.${key} ${mismatch}`);
      }
    }
  };
  const checkTokenRefs = (refs: unknown, where: string) => {
    if (refs === undefined) return;
    if (!Array.isArray(refs)) {
      errors.push(`${relPath}: ${where}.tokenRefs must be an array of token ids`);
      return;
    }
    refs.forEach((ref) => checkToken(ref, `${where}.tokenRefs`, true));
  };
  const nodeList = (value: unknown, where: string): TemplateNode[] => {
    if (value === undefined) return [];
    if (!Array.isArray(value)) {
      errors.push(`${relPath}: ${where} must be an array of nodes`);
      return [];
    }
    return value as TemplateNode[];
  };

  checkLayout(template.layout, template.id);
  checkTokenRefs(template.tokenRefs, template.id);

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
      const allowedProps = new Set(component.exactProps || component.partialProps ? component.props : [...component.props, ...COMMON_COMPONENT_PROPS]);
      if (node.props !== undefined && !isTemplateRecord(node.props)) {
        errors.push(`${relPath}: ${where}.props must be an object`);
      }
      for (const required of component.requiredProps ?? []) {
        // Same spelling as plan validation: a required non-scalar
        // prop (items: string[]) cannot be carried by a template
        // scalar, and codegen fills a typed placeholder, so
        // omission is correct — requiring it forced a wrong scalar.
        if (component.nonScalarProps?.[required]) continue;
        const satisfied = (isTemplateRecord(node.props) && node.props[required] !== undefined)
          || (required === 'children'
            && ((Array.isArray(node.children) && node.children.length > 0)
              || (isTemplateRecord(node.slots)
                && Object.values(node.slots).some((v) => Array.isArray(v) && v.length > 0))));
        if (!satisfied) {
          errors.push(
            `${relPath}: ${where} (${node.component}) is missing required prop "${required}" from its source signature`
          );
        }
      }
      for (const [key, value] of Object.entries(isTemplateRecord(node.props) ? node.props : {})) {
        if (!allowedProps.has(key)) {
          const near = didYouMean(key, allowedProps);
          errors.push(
            `${relPath}: ${where} (${node.component}) uses unknown prop "${key}"${near ? `; ${near}` : ''}`
          );
        }
        checkToken(value, `${where}.props.${key}`);
        // Recorded local signature types hold in templates exactly
        // as in plans: price="만원" for `price: number`, a value
        // outside a literal union, or a scalar for `items: string[]`
        // used to pass manifest generation and generate JSX that
        // does not compile, even though the manifest knew the type.
        const nonScalarKind = component.nonScalarProps?.[key];
        if (nonScalarKind) {
          errors.push(
            `${relPath}: ${where} (${node.component}) prop "${key}" is ${nonScalarKind === 'array' ? 'an array' : nonScalarKind === 'callback' ? 'a callback' : nonScalarKind === 'node' ? 'a rendered element' : 'an object'} in its source signature, so no template scalar can satisfy it; remove "${key}" — generated code fills a placeholder to wire in code`
          );
          continue;
        }
        const declaredOptions = component.propOptions?.[key];
        if (Array.isArray(declaredOptions) && declaredOptions.length > 0) {
          if (!declaredOptions.includes(value as string | number | boolean)) {
            errors.push(
              `${relPath}: ${where} (${node.component}) prop "${key}" must be one of ${declaredOptions.map((o) => JSON.stringify(o)).join(', ')} (its source signature declares a literal union); generated code with ${JSON.stringify(value)} does not compile`
            );
          }
          continue;
        }
        const declaredType = component.propTypes?.[key];
        const declaredTypes = Array.isArray(declaredType) ? declaredType : declaredType ? [declaredType] : [];
        if (declaredTypes.length > 0) {
          if (!declaredTypes.includes(typeof value as 'string' | 'number' | 'boolean')
            || (typeof value === 'number' && !Number.isFinite(value))) {
            errors.push(
              `${relPath}: ${where} (${node.component}) prop "${key}" must be a ${declaredTypes.join(' or ')} (its source signature declares ${key}: ${declaredTypes.join(' | ')}); generated code with ${JSON.stringify(value)} does not compile`
            );
          }
          continue;
        }
        if (key === 'options' || key === 'items') {
          const parsed = parsePlanOptions(value, key, undefined, { allowHref: component.id === 'bottom-nav' || component.id === 'dropdown-menu' || component.id === 'stepper' || component.id === 'command-palette', allowBadge: component.id === 'bottom-nav' });
          if (parsed.error) errors.push(`${relPath}: ${where} (${node.component}) ${parsed.error}`);
          else if ((component.id === 'breadcrumb' || component.id === 'token-select') && parsed.options?.some((o) => o.disabled)) {
            errors.push(`${relPath}: ${where} (${node.component}) ${key} entries cannot be disabled; remove the "disabled:" prefix`);
          }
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
    checkTokenRefs(node.tokenRefs, where);
    const children = nodeList(node.children, `${where}.children`);
    const slots: Record<string, unknown> = isTemplateRecord(node.slots) ? node.slots : {};
    if (node.slots !== undefined && !isTemplateRecord(node.slots)) {
      errors.push(`${relPath}: ${where}.slots must be an object`);
    }
    const registeredSlots = component?.slots ?? [];
    if (component && children.length > 0 && !registeredSlots.includes('default')) {
      errors.push(
        `${relPath}: ${where} (${node.component}) has no default slot for children (registered slots: ${registeredSlots.join(', ') || 'none'}); use props.children for text`
      );
    }
    for (const slot of Object.keys(slots)) {
      if (component && !registeredSlots.includes(slot)) {
        errors.push(
          `${relPath}: ${where} (${node.component}) uses unknown slot "${slot}"${didYouMean(slot, registeredSlots) ? `; ${didYouMean(slot, registeredSlots)}` : ''} (registered slots: ${registeredSlots.join(', ') || 'none'})`
        );
      }
    }
    children.forEach((child, i) => visit(child, `${where}.children[${i}]`));
    for (const [slot, slotNodes] of Object.entries(slots)) {
      nodeList(slotNodes, `${where}.slots.${slot}`).forEach((child, i) =>
        visit(child, `${where}.slots.${slot}[${i}]`)
      );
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
  // Tokens a component renders with through the shared base CSS classes
  // (core semantic surfaces etc.) are attributed from the shipped
  // css/atom-ui.css, present in both this repo and installed projects.
  // Absent CSS (bare fixture) simply means no class attribution.
  let classTokenRefs = new Map<string, Set<string>>();
  try {
    classTokenRefs = parseCssClassTokenRefs(
      decodeAuthoredText(fs.readFileSync(path.join(cwd, 'css', 'atom-ui.css')))
    );
  } catch {
    classTokenRefs = new Map();
  }
  const knownTokenIds = new Set(tokenIds);

  const components: ManifestComponent[] = [...(registry.components || [])]
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
    .map((comp) => {
      const sourcePath = comp.sourceFile ? toPosix(comp.sourceFile) : null;
      const tokenBindings: Record<string, Record<string, string>> = {};
      const tokenRefs = new Set<string>();
      // Wrong-typed axes are reported by the registration gate
      // (specErrors); the manifest build must not crash before that
      // report can print, so treat non-arrays as empty here.
      const variables = Array.isArray(comp.variables) ? comp.variables : [];
      for (const variable of variables) {
        const bindings: Record<string, string> = {};
        for (const key of Object.keys(variable.tokenBindings || {}).sort()) {
          bindings[key] = variable.tokenBindings[key];
          tokenRefs.add(variable.tokenBindings[key]);
        }
        tokenBindings[variable.id] = bindings;
      }
      const actualSourcePath = sourcePath ? resolveActualSourcePath(cwd, sourcePath) : null;
      let sourceText: string | null = null;
      if (actualSourcePath) {
        try {
          sourceText = decodeAuthoredText(fs.readFileSync(actualSourcePath));
          for (const ref of componentSourceTokenRefs(sourceText, classTokenRefs, knownTokenIds)) {
            tokenRefs.add(ref);
          }
        } catch {
          // Not installed in this project; bindings alone describe it.
        }
      }
      const props: string[] = [];
      const declaredProps = Array.isArray(comp.docs?.propsSpec) ? comp.docs.propsSpec : [];
      for (const spec of declaredProps) {
        if (spec.name && !props.includes(spec.name)) props.push(spec.name);
      }
      for (const prop of COMPONENT_CONTENT_PROPS[comp.id] ?? []) {
        if (!props.includes(prop)) props.push(prop);
      }
      // A custom (non-built-in) component with no declared propsSpec:
      // its source signature is the only honest prop list. Registering
      // the common axes instead rejected the real API and validated
      // invented props (children/variant/size) that generate code the
      // component does not accept.
      // A props type imported from a relative file (the usual
      // sibling types.ts layout) is read from that file, confined to
      // the project tree; package imports stay unreadable and the
      // signature registers as partial instead of exact.
      const resolveImportText = (specifier: string): string | null => {
        if (!actualSourcePath || !/^\.\.?\//.test(specifier)) return null;
        const base = path.resolve(path.dirname(actualSourcePath), specifier);
        const candidates = [
          base,
          `${base}.ts`,
          `${base}.tsx`,
          `${base}.d.ts`,
          path.join(base, 'index.ts'),
          path.join(base, 'index.tsx'),
        ];
        for (const candidate of candidates) {
          const resolved = path.resolve(candidate);
          if (!resolved.startsWith(path.resolve(cwd) + path.sep)) continue;
          try {
            if (fs.statSync(resolved).isFile()) {
              return decodeAuthoredText(fs.readFileSync(resolved));
            }
          } catch {
            // Try the next candidate spelling.
          }
        }
        return null;
      };
      // The identifier the file really exports for this component.
      // PascalCase(id) loses acronyms (HTMLCard -> htmlcard ->
      // Htmlcard): props attribution looked for HtmlcardProps, the
      // Figma set was named Htmlcard, and plan codegen imported a
      // name the file never exports. Read it from the source; a
      // named export wins over the default, matching codegen.
      const namedExports =
        !COMPONENT_MAP[comp.id] && sourceText
          ? componentCodeExportNames(sourceText)
          : [];
      const matchesId = (name: string) =>
        toKebabCase(name) === comp.id ||
        name.toLowerCase() === pascalCase(comp.id).toLowerCase();
      const defaultExportName =
        !COMPONENT_MAP[comp.id] && sourceText
          ? componentCodeDefaultExport(sourceText)?.name ?? undefined
          : undefined;
      const actualExportName =
        namedExports.find(matchesId) ??
        (defaultExportName && matchesId(defaultExportName)
          ? defaultExportName
          : undefined);
      const extracted = !COMPONENT_MAP[comp.id] && declaredProps.length === 0 && sourceText
        ? extractSourceProps(sourceText, actualExportName ?? pascalCase(comp.id), resolveImportText)
        : null;
      let requiredProps: string[] | undefined;
      let propTypes: ManifestComponent['propTypes'];
      let propOptions: ManifestComponent['propOptions'];
      let nonScalarProps: ManifestComponent['nonScalarProps'];
      let exactProps: boolean | undefined;
      let partialProps: boolean | undefined;
      if (extracted) {
        for (const prop of extracted.names) {
          if (!props.includes(prop)) props.push(prop);
        }
        if (extracted.passthrough) {
          for (const prop of COMMON_COMPONENT_PROPS) {
            if (!props.includes(prop)) props.push(prop);
          }
        } else if (extracted.partial) {
          partialProps = true;
        } else {
          exactProps = true;
        }
        if (extracted.required.length > 0) requiredProps = extracted.required;
        if (extracted.types) propTypes = extracted.types;
        if (extracted.options) propOptions = extracted.options;
        if (extracted.nonScalar) nonScalarProps = extracted.nonScalar;
      } else {
        for (const prop of COMMON_COMPONENT_PROPS) {
          if (!props.includes(prop)) props.push(prop);
        }
      }
      const variants = variables.map((v) => v.id);
      const types = (Array.isArray(comp.types) ? comp.types : []).map((t) => t.id);
      // Heading/Text/Eyebrow share Typography.tsx: the Figma set name is
      // the component's own name, not the shared file's, or all three
      // would sync as one "Typography" set.
      const fileBase = sourcePath
        ? (sourcePath.split('/').pop() ?? sourcePath).replace(/\.tsx?$/i, '')
        : null;
      const exportName =
        actualExportName && actualExportName !== pascalCase(comp.id)
          ? actualExportName
          : undefined;
      const figmaName = exportName
        ?? (fileBase && fileBase.toLowerCase() === comp.id.replace(/-/g, '')
          ? fileBase
          : pascalCase(comp.id));
      // Derived from the source file itself, not stored in the SSOT:
      // a local component that only default-exports must be
      // default-imported by plan codegen, and the file is the truth
      // if the designer later adds a named export (or removes one).
      const exportKind =
        !COMPONENT_MAP[comp.id] &&
        sourceText &&
        !(actualExportName && namedExports.includes(actualExportName)) &&
        componentCodeDefaultExport(sourceText)
          ? ('default' as const)
          : undefined;
      return {
        id: comp.id,
        name: comp.name,
        category: comp.category,
        sourcePath,
        origin: COMPONENT_MAP[comp.id] ? 'package' : 'local',
        ...(comp.composedOf?.length ? { composedOf: [...comp.composedOf] } : {}),
        ...(exportKind ? { exportKind } : {}),
        ...(exportName ? { exportName } : {}),
        installed: actualSourcePath !== null,
        sourceHash: actualSourcePath ? hashFileIfExists(actualSourcePath) : null,
        props,
        variants,
        types,
        statuses: Array.isArray(comp.supportedStatuses) ? comp.supportedStatuses : [],
        // Built-ins omit planAxes: the axis tables in compositionPlan /
        // reactSupport already describe them, and recording all of them would
        // bloat the manifest past its snapshot budget for no new fact.
        planAxes: COMPONENT_MAP[comp.id]
          ? undefined
          : extracted
            ? {
                variant: extracted.names.includes('variant'),
                variable: extracted.names.includes('variable'),
                componentType: extracted.names.includes('componentType') || extracted.names.includes('type'),
                status: extracted.names.includes('status'),
                sizes: extracted.names.includes('size') ? ['sm', 'md', 'lg'] : [],
              }
            : { variant: true, variable: true, componentType: true, status: true, sizes: ['sm', 'md', 'lg'] },
        ...(requiredProps ? { requiredProps } : {}),
        ...(propTypes ? { propTypes } : {}),
        ...(propOptions ? { propOptions } : {}),
        ...(nonScalarProps ? { nonScalarProps } : {}),
        ...(exactProps ? { exactProps } : {}),
        ...(partialProps ? { partialProps } : {}),
        slots: COMPONENT_SLOTS[comp.id]
          ?? (extracted?.names.includes('children') ? ['default'] : []),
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
  const templatePathById = new Map<string, string>();
  for (const relPath of listTemplateFiles(cwd)) {
    const { template, error } = readTemplateFile(cwd, relPath);
    if (!template) {
      if (error) templateErrors.push(error);
      continue;
    }
    // Copying a template file to customize it and forgetting to change
    // the id must not build a manifest with two templates under one id:
    // every id lookup (studio, MCP, Figma plan tab, AI instructions)
    // would silently resolve to whichever file sorts first, and the
    // customized copy would never take effect while `check` passes.
    const firstPath = templatePathById.get(template.id);
    if (firstPath) {
      templateErrors.push(
        `${relPath}: duplicate template id "${template.id}" (already declared in ${firstPath}); rename one template id so lookups stay unambiguous`
      );
      continue;
    }
    templatePathById.set(template.id, relPath);
    templateErrors.push(...validateTemplate(template, components, tokenIds, relPath));
    const componentRefs = new Set<string>();
    const tokenRefs = new Set<string>(
      Array.isArray(template.tokenRefs)
        ? template.tokenRefs.filter((ref): ref is string => typeof ref === 'string')
        : []
    );
    if (isTemplateRecord(template.layout)) {
      for (const [key, value] of Object.entries(template.layout)) {
        if (key.endsWith('Token') && typeof value === 'string') tokenRefs.add(value);
      }
    }
    collectTemplateRefs(template.root, componentRefs, tokenRefs);
    templates.push({
      id: template.id,
      name: typeof template.name === 'string' && template.name ? template.name : template.id,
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
    // The other files atomsystem copies into the project: support
    // modules the installed components import (Button -> ./labels),
    // the barrel "@/components/ui" resolves through, and installed
    // blocks. Hashing only component sources let deleting any of
    // these pass `check` while the app build broke on the missing
    // import. Only files that exist get a hash, so artifacts that
    // were never installed are not reported missing.
    'components/ui/index.ts',
    // Guidance init / skill install copies and the generated AI
    // instructions point at (atom.design.md, the installed skill):
    // deleting it left the AI following references to missing files
    // while `check`/`doctor` still reported sync.
    'atom.design.md',
    'atom.components.md',
    'atom.blocks.md',
    'atom.uxPattern.md',
    '.agents/skills/atomsystem/SKILL.md',
    ...UI_SUPPORT_MODULE_FILES.map((file) => `components/ui/${file}`),
    ...Object.values(BLOCK_MAP).map((block) => `components/blocks/${block.file}`),
    ...templates.map((t) => t.path),
  ];
  const hashes: Record<string, string> = {};
  for (const relPath of [...new Set(trackedPaths.map(toPosix))].sort()) {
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
      // A consumer project that pointed componentsDir at its own layout
      // (src/components, widgets/local, ...) keeps that choice across
      // regeneration; resetting it to components/ui silently moved
      // discovery back to a directory the project does not use. An
      // escaping or root path is not a components dir and falls back.
      componentsDir:
        safeProjectRelDir(cwd, readAtomManifest(cwd)?.outputs?.componentsDir) ??
        'components/ui',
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
    // Duplicated keys (stale + real contentHash) must not pass checksum.
    const parsed = parseJsonStrict(fs.readFileSync(manifestPath)) as any;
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
  // A manifest generated on Windows may carry backslash hash keys; compare
  // them as the POSIX keys generation now always emits.
  const actualHashes: Record<string, string> = {};
  for (const [key, value] of Object.entries(actual.hashes || {})) {
    actualHashes[toPosix(key)] = value;
  }
  const allPaths = new Set([...Object.keys(expected.hashes), ...Object.keys(actualHashes)]);
  for (const relPath of [...allPaths].sort()) {
    if (!(relPath in expected.hashes)) missingPaths.push(relPath);
    else if (actualHashes[relPath] !== expected.hashes[relPath]) changedPaths.push(relPath);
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
 * A project-relative directory from untrusted manifest data, or null
 * when it is not a non-empty string, is the project root itself, or
 * escapes the project (`../outside`, absolute paths elsewhere).
 */
function safeProjectRelDir(cwd: string, candidate: unknown): string | null {
  if (typeof candidate !== 'string' || !candidate.trim()) return null;
  const root = path.resolve(cwd);
  const resolved = path.resolve(cwd, candidate.replace(/\\/g, '/'));
  if (resolved === root || !resolved.startsWith(`${root}${path.sep}`)) return null;
  return toPosix(path.relative(root, resolved)) || null;
}

function isExistingDir(cwd: string, relDir: string): boolean {
  try {
    return fs.statSync(path.join(cwd, relDir)).isDirectory();
  } catch {
    return false;
  }
}

/**
 * Resolves the project's SSOT/CSS paths from the manifest when present
 * (guarded against paths escaping the project), falling back to the
 * conventional locations. The studio uses this instead of guessing.
 *
 * `componentsRelDirs` is where local component discovery scans: the
 * manifest's `outputs.componentsDir` first (when it is safe and
 * exists), then the conventional candidates that exist
 * (`components/ui`, `src/components`, `components`). A candidate that
 * is an ancestor or descendant of an already-included dir is dropped
 * — recursive scanning covers the nested tree once, so a project with
 * both `components/ui` and `src/components` (the usual consumer
 * layout) scans both, while the bare `components` ancestor does not
 * re-scan `components/ui` or sweep in unrelated siblings.
 */
export function resolveManifestPaths(cwd: string): {
  manifest: AtomManifest | null;
  tokensRelPath: string;
  cssRelPath: string;
  templatesRelDir: string;
  componentsRelDirs: string[];
  studioPort: number;
} {
  const manifest = readAtomManifest(cwd);
  const safeRel = (candidate: unknown, fallback: string): string => {
    if (typeof candidate !== 'string' || !candidate) return fallback;
    const resolved = path.resolve(cwd, candidate.replace(/\\/g, '/'));
    const root = path.resolve(cwd);
    if (resolved !== root && !resolved.startsWith(`${root}${path.sep}`)) return fallback;
    return toPosix(path.relative(root, resolved)) || fallback;
  };
  const componentsRelDirs: string[] = [];
  const includeDir = (relDir: string | null) => {
    if (!relDir || !isExistingDir(cwd, relDir)) return;
    const nested = componentsRelDirs.some(
      (included) =>
        included === relDir ||
        relDir.startsWith(`${included}/`) ||
        included.startsWith(`${relDir}/`)
    );
    if (!nested) componentsRelDirs.push(relDir);
  };
  includeDir(safeProjectRelDir(cwd, manifest?.outputs?.componentsDir));
  for (const candidate of ['components/ui', 'src/components', 'components']) {
    includeDir(candidate);
  }
  return {
    manifest,
    tokensRelPath: safeRel(manifest?.ssot?.tokens, 'tokens/tokens.json'),
    cssRelPath: safeRel(manifest?.outputs?.css?.[manifest.outputs.css.length - 1], 'css/atom-ui.css'),
    templatesRelDir: safeRel(manifest?.outputs?.templatesDir, ATOM_TEMPLATES_REL_DIR),
    componentsRelDirs,
    studioPort:
      typeof manifest?.studio?.port === 'number' && manifest.studio.port > 0
        ? manifest.studio.port
        : 4000,
  };
}
