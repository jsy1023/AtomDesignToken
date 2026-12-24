import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type { StudioRegistry } from '../data/studioData';
import { resolveComponentAlias } from '../../packages/figma-plugin/src/componentAliases';
import { layoutTokenTypeMismatch, resolveTokenAlias, tokenSuffixCandidates } from '../../packages/figma-plugin/src/tokenAliases';
import { didYouMean } from '../../packages/figma-plugin/src/nameSuggestion';
import { parsePlanOptions } from '../../packages/figma-plugin/src/planOptions';
import { componentSourceTokenRefs, parseCssClassTokenRefs } from './componentCssTokens';
import { COMPONENT_MAP } from './componentDeps';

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
  /** Plan design axes the component really implements. Built-ins follow
   *  the axis tables; submit-registered components (not in COMPONENT_MAP)
   *  are scaffolded with every axis, so plan validation/codegen must not
   *  reject or drop their variable/componentType/size. */
  planAxes?: { variant: boolean; variable: boolean; componentType: boolean; status: boolean; sizes: string[] };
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
export function normalizeLineEndingsForHash(content: Buffer): Buffer {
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
      const allowedProps = new Set([...component.props, ...COMMON_COMPONENT_PROPS]);
      if (node.props !== undefined && !isTemplateRecord(node.props)) {
        errors.push(`${relPath}: ${where}.props must be an object`);
      }
      for (const [key, value] of Object.entries(isTemplateRecord(node.props) ? node.props : {})) {
        if (!allowedProps.has(key)) {
          const near = didYouMean(key, allowedProps);
          errors.push(
            `${relPath}: ${where} (${node.component}) uses unknown prop "${key}"${near ? `; ${near}` : ''}`
          );
        }
        checkToken(value, `${where}.props.${key}`);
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
      fs.readFileSync(path.join(cwd, 'css', 'atom-ui.css'), 'utf-8')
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
      if (actualSourcePath) {
        try {
          const sourceText = fs.readFileSync(actualSourcePath, 'utf-8');
          for (const ref of componentSourceTokenRefs(sourceText, classTokenRefs, knownTokenIds)) {
            tokenRefs.add(ref);
          }
        } catch {
          // Not installed in this project; bindings alone describe it.
        }
      }
      const props: string[] = [];
      for (const spec of Array.isArray(comp.docs?.propsSpec) ? comp.docs.propsSpec : []) {
        if (spec.name && !props.includes(spec.name)) props.push(spec.name);
      }
      for (const prop of COMPONENT_CONTENT_PROPS[comp.id] ?? []) {
        if (!props.includes(prop)) props.push(prop);
      }
      for (const prop of COMMON_COMPONENT_PROPS) {
        if (!props.includes(prop)) props.push(prop);
      }
      const variants = variables.map((v) => v.id);
      const types = (Array.isArray(comp.types) ? comp.types : []).map((t) => t.id);
      // Heading/Text/Eyebrow share Typography.tsx: the Figma set name is
      // the component's own name, not the shared file's, or all three
      // would sync as one "Typography" set.
      const fileBase = sourcePath
        ? (sourcePath.split('/').pop() ?? sourcePath).replace(/\.tsx?$/i, '')
        : null;
      const figmaName = fileBase && fileBase.toLowerCase() === comp.id.replace(/-/g, '')
        ? fileBase
        : pascalCase(comp.id);
      return {
        id: comp.id,
        name: comp.name,
        category: comp.category,
        sourcePath,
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
          : { variant: true, variable: true, componentType: true, status: true, sizes: ['sm', 'md', 'lg'] },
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
    const resolved = path.resolve(cwd, candidate.replace(/\\/g, '/'));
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
