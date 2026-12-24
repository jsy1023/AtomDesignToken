import fs from 'fs';
import path from 'path';
import {
  INITIAL_PALETTE_VARIABLES,
  type AtomComponentSubmissionSpec,
  type StudioRegistry,
} from '../lib/data/studioData';
import { INITIAL_STUDIO_THEMES, type StudioTheme } from '../lib/data/themeData';
import {
  findMalformedSsotFiles,
  loadProjectRegistry,
  malformedSsotMessage,
  REGISTRY_SAVE_DESTINATIONS,
  saveProjectRegistry,
  submitComponentSpec,
} from '../lib/services/studioRegistryServer';
import { blockedDestinations } from '../lib/services/destinationShape';
import { mixHex } from '../lib/services/tokenContrast';
import { BLOCK_MAP } from '../lib/services/componentDeps';
import { KEBAB_ID_RE, toKebabCase } from '../lib/services/componentScaffold';
import { TOKEN_REPLACEMENTS } from './refactorEngine';

export interface ExtractedColorStat {
  value: string;
  count: number;
  sources: string[];
}

export interface TokenMappingItem {
  original: string;
  replacement: string;
  type: 'color' | 'spacing' | 'radius' | 'typography' | 'tailwind-color';
  line: number;
}

export interface DetectedComponentCandidate {
  id: string;
  name: string;
  category: 'Form' | 'Layout' | 'Feedback' | 'Navigation' | 'Data';
  sourceKind: 'existing-component' | 'raw-html-pattern' | 'uploaded-snippet';
  occurrences: number;
  files: string[];
  detectedVariants: string[];
  detectedStatuses: string[];
  hardcodedCount: number;
  tokenMappings: TokenMappingItem[];
  sourcePreview?: string;
  tokenizedPreview?: string;
  spec: AtomComponentSubmissionSpec;
}

export interface ProjectAnalysisReport {
  projectRoot: string;
  scannedFiles: number;
  /** Entries that could not be scanned (broken symlink, unreadable). */
  scanErrors: string[];
  suggestedBrandColor: string;
  /** False when suggestedBrandColor is the built-in fallback, not extracted. */
  brandColorDetected: boolean;
  extractedColors: ExtractedColorStat[];
  extractedRadii: Array<{ value: string; count: number }>;
  candidates: DetectedComponentCandidate[];
  analyzedAt: string;
}

export interface AnalyzeProjectOptions {
  targetPath?: string;
  files?: Array<{ name: string; content: string }>;
}

const IGNORE_DIRS = new Set([
  'node_modules',
  '.next',
  'dist',
  '.git',
  'build',
  'out',
  '.turbo',
  'coverage',
  'playwright-report',
  'test-results',
]);

const SOURCE_EXTENSIONS = new Set(['.tsx', '.jsx', '.ts', '.js', '.css', '.scss']);

const TAILWIND_COLOR_HEX: Record<string, string> = {
  'blue-500': '#3b82f6',
  'blue-600': '#2563eb',
  'indigo-500': '#6366f1',
  'indigo-600': '#4f46e5',
  'emerald-500': '#10b981',
  'emerald-600': '#059669',
  'red-500': '#ef4444',
  'red-600': '#dc2626',
  'amber-500': '#f59e0b',
  'violet-600': '#7c3aed',
  'rose-500': '#f43f5e',
  'teal-600': '#0d9488',
  'sky-500': '#0ea5e9',
  'orange-500': '#f97316',
};

/**
 * OKLab chroma of a hex color. Ink/slate/gray text and surface colors
 * sit below ~0.04 while real brand colors (even dark ones like
 * #14532d) are above ~0.08, so frequency alone must never promote a
 * near-neutral text color to brand primary. An exact-hex neutral list
 * missed every slate/gray scale step a real project actually uses.
 */
function hexChroma(hex: string): number {
  const norm = normalizeHex(hex);
  const channels = [1, 3, 5].map((i) => {
    const c = parseInt(norm.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  const [r, g, b] = channels;
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return Math.hypot(a, bb);
}

const BRAND_CHROMA_MIN = 0.05;

/**
 * A color the project itself declares as brand/primary/accent
 * (`--brand: #7c3aed`, `$primary-color: …`, `accentColor: '…'`) is
 * stronger evidence than raw frequency, where a status color or the
 * hover shade can out-count the brand color. Suffixed variants such
 * as `--brand-hover` or `--primary-600` deliberately do not match.
 */
const DECLARED_BRAND_RE =
  /(?:--|\$)?\b(?:brand|primary|accent)(?:-color|Color)?\s*[:=]\s*['"]?(#[0-9a-fA-F]{3,6})\b/g;

const INSTALLED_BLOCK_FILES = new Set(Object.values(BLOCK_MAP).map((block) => block.file));

function isInstalledBlockFile(relFile: string): boolean {
  const marker = 'components/blocks/';
  const at = relFile.indexOf(marker);
  if (at < 0) return false;
  return INSTALLED_BLOCK_FILES.has(relFile.slice(at + marker.length));
}

// Already-installed atom assets are registered SSOT, not existing-project
// evidence. `classifyPath` is relative to the project root (cwd), not to
// the scanned subfolder: scanning targetPath "components" used to make
// installed ui/blocks look like user code again (raw-pattern candidates
// whose empty specs overwrote the registered ones) and hid custom
// components whose subfolder-relative path lost the components/ segment.
function isInstalledAssetFile(classifyPath: string): boolean {
  return (
    classifyPath.includes('components/ui/') ||
    isInstalledBlockFile(classifyPath) ||
    classifyPath === 'css/atom-ui.css' ||
    classifyPath.endsWith('/css/atom-ui.css') ||
    classifyPath === 'tokens/tokens.json' ||
    classifyPath.endsWith('/tokens/tokens.json')
  );
}

function collectSourceFiles(rootDir: string): { files: string[]; errors: string[] } {
  const results: string[] = [];
  const errors: string[] = [];
  const candidateRoots = ['src', 'app', 'components', 'pages', 'styles']
    .map((d) => path.join(rootDir, d))
    .filter((d) => {
      try {
        return fs.statSync(d).isDirectory();
      } catch {
        return false;
      }
    });

  const scanTargets = candidateRoots.length > 0 ? candidateRoots : [rootDir];
  // Real paths already entered/collected: a symlinked shared library is
  // real source and must be scanned, but a cycle link (src/loop -> src)
  // or the same file linked twice must not recurse or double-count.
  const visitedDirs = new Set<string>();
  const seenFiles = new Set<string>();
  const scanError = (at: string, err: unknown) => {
    const rel = path.relative(rootDir, at) || at;
    errors.push(`${rel}: ${err instanceof Error ? err.message : String(err)}`);
  };

  function walk(dir: string) {
    let realDir: string;
    try {
      realDir = fs.realpathSync(dir);
    } catch (err) {
      scanError(dir, err);
      return;
    }
    if (visitedDirs.has(realDir)) return;
    visitedDirs.add(realDir);
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch (err) {
      scanError(dir, err);
      return;
    }
    for (const entry of entries) {
      if (IGNORE_DIRS.has(entry.name)) continue;
      const fullPath = path.join(dir, entry.name);
      // Dirent type checks are false for symlinks, so resolve through
      // statSync: a linked component file/dir is scanned like a real one,
      // and a broken link is reported instead of silently skipped.
      let stats: fs.Stats;
      try {
        stats = fs.statSync(fullPath);
      } catch (err) {
        if (entry.isSymbolicLink()) scanError(fullPath, err);
        continue;
      }
      if (stats.isDirectory()) {
        walk(fullPath);
      } else if (stats.isFile() && SOURCE_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) {
        const rel = path.relative(rootDir, fullPath).split(path.sep).join('/');
        if (rel === 'css/atom-ui.css' || rel === 'tokens/tokens.json') continue;
        let realFile = fullPath;
        try {
          realFile = fs.realpathSync(fullPath);
        } catch {
          // statSync already succeeded; keep the link path as identity.
        }
        if (seenFiles.has(realFile)) continue;
        seenFiles.add(realFile);
        results.push(fullPath);
      }
    }
  }

  for (const target of scanTargets) {
    walk(target);
  }
  return { files: results, errors };
}

function inferCategory(id: string): 'Form' | 'Layout' | 'Feedback' | 'Navigation' | 'Data' {
  if (/button|input|select|textarea|checkbox|radio|switch|slider|form/.test(id)) return 'Form';
  if (/alert|toast|modal|dialog|badge|progress|skeleton|spinner/.test(id)) return 'Feedback';
  if (/nav|tab|breadcrumb|menu|sidebar|header|pagination/.test(id)) return 'Navigation';
  if (/table|chart|list|tree|calendar|metric|stat|data/.test(id)) return 'Data';
  return 'Layout';
}

function normalizeHex(hex: string): string {
  const lower = hex.toLowerCase();
  if (lower.length === 4) {
    return `#${lower[1]}${lower[1]}${lower[2]}${lower[2]}${lower[3]}${lower[3]}`;
  }
  return lower;
}

/**
 * Tokenizes a component source string by replacing hardcoded colors, spacing,
 * radii, and Tailwind palette classes with AtomSystem semantic CSS variable tokens.
 */
export function tokenizeComponentSource(
  content: string,
  customReplacements?: Record<string, string>
): {
  tokenizedCode: string;
  appliedCount: number;
  mappings: TokenMappingItem[];
} {
  const lines = content.split('\n');
  const ignoredLineIndices = new Set<number>();
  let inIgnoreBlock = false;

  lines.forEach((line, idx) => {
    if (line.includes('atom-ignore-start')) inIgnoreBlock = true;
    if (inIgnoreBlock || line.includes('atom-ignore')) ignoredLineIndices.add(idx);
    if (line.includes('atom-ignore-next-line') && idx + 1 < lines.length) {
      ignoredLineIndices.add(idx + 1);
    }
    if (line.includes('atom-ignore-end')) inIgnoreBlock = false;
  });

  const mappings: TokenMappingItem[] = [];
  const updatedLines = [...lines];

  // Apply user-customized overrides first
  if (customReplacements) {
    const customEntries = Object.entries(customReplacements).filter(
      ([orig, repl]) => orig.trim() && repl.trim() && orig !== repl
    );
    for (const [originalLiteral, replacementToken] of customEntries) {
      const escaped = originalLiteral.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp(escaped, 'g');
      updatedLines.forEach((line, lineIndex) => {
        if (ignoredLineIndices.has(lineIndex)) return;
        re.lastIndex = 0;
        if (re.test(line)) {
          re.lastIndex = 0;
          const matches = line.match(re) || [];
          matches.forEach((m) => {
            mappings.push({
              original: m,
              replacement: replacementToken,
              type: m.startsWith('#') ? 'color' : 'tailwind-color',
              line: lineIndex + 1,
            });
          });
          re.lastIndex = 0;
          updatedLines[lineIndex] = line.replace(re, replacementToken);
        }
      });
    }
  }

  // Apply standard AtomSystem semantic token rules
  for (const rule of TOKEN_REPLACEMENTS) {
    updatedLines.forEach((line, lineIndex) => {
      if (ignoredLineIndices.has(lineIndex)) return;
      rule.pattern.lastIndex = 0;
      if (rule.pattern.test(line)) {
        rule.pattern.lastIndex = 0;
        const matchResult = line.match(rule.pattern);
        if (matchResult) {
          matchResult.forEach((matchedStr) => {
            // Replace on the matched text itself so capture-group
            // ($1) and function replacements report the same string
            // the line rewrite below produces.
            const replacementStr = matchedStr.replace(
              new RegExp(rule.pattern.source, rule.pattern.flags.replace('g', '')),
              rule.replacement as any,
            );
            if (matchedStr !== replacementStr) {
              mappings.push({
                original: matchedStr,
                replacement: replacementStr,
                type: rule.type,
                line: lineIndex + 1,
              });
            }
          });
        }
        rule.pattern.lastIndex = 0;
        updatedLines[lineIndex] = line.replace(rule.pattern, rule.replacement as any);
      }
    });
  }

  return {
    tokenizedCode: updatedLines.join('\n'),
    appliedCount: mappings.length,
    mappings,
  };
}

function inferPrimaryBindings(mappings: TokenMappingItem[]): {
  background: string;
  textColor: string;
  borderColor: string;
  borderRadius: string;
  paddingX: string;
  paddingY: string;
} {
  let background = '--atom-color-primary';
  let textColor = '--atom-palette-white';
  let borderColor = '--atom-color-primary';
  let borderRadius = '--atom-radius-md';
  let paddingX = '--atom-space-4';
  let paddingY = '--atom-space-2';

  for (const m of mappings) {
    if (m.type === 'radius') {
      if (m.replacement.includes('--radius-lg')) borderRadius = '--atom-radius-lg';
      else if (m.replacement.includes('--radius-sm')) borderRadius = '--atom-radius-sm';
      else if (m.replacement.includes('--radius-full')) borderRadius = '--atom-radius-full';
    } else if (m.replacement.includes('--bg-secondary')) {
      background = '--atom-bg-secondary';
    } else if (m.replacement.includes('--atom-color-success')) {
      background = '--atom-color-success';
      borderColor = '--atom-color-success';
    } else if (m.replacement.includes('--atom-color-destructive')) {
      background = '--atom-color-destructive';
      borderColor = '--atom-color-destructive';
    } else if (m.replacement.includes('--text-primary')) {
      textColor = '--atom-text-primary';
    } else if (m.replacement.includes('--border-strong')) {
      borderColor = '--atom-border-strong';
    } else if (m.type === 'spacing') {
      if (m.original.startsWith('px-')) paddingX = '--atom-space-4';
      if (m.original.startsWith('py-')) paddingY = '--atom-space-2';
    }
  }

  return { background, textColor, borderColor, borderRadius, paddingX, paddingY };
}

function buildStandardSpec(
  id: string,
  displayName: string,
  category: 'Form' | 'Layout' | 'Feedback' | 'Navigation' | 'Data',
  description: string,
  detectedVariants: string[],
  detectedStatuses: string[],
  mappings: TokenMappingItem[] = []
): AtomComponentSubmissionSpec {
  const types = (detectedVariants.length > 0 ? detectedVariants : ['solid', 'outline']).map((v) => ({
    id: toKebabCase(v) || 'solid',
    name: `${v.charAt(0).toUpperCase() + v.slice(1)} Type`,
    description: `기존 코드에서 감지된 ${v} 외형 스타일`,
    whenToUse: `${displayName}의 ${v} 변형에 사용합니다.`,
  }));

  const statuses: Array<'default' | 'hover' | 'active' | 'focus' | 'disabled' | 'loading'> = [
    'default',
    'hover',
    'active',
    'focus',
    'disabled',
  ];
  if (detectedStatuses.includes('loading') && !statuses.includes('loading')) {
    statuses.push('loading');
  }

  const primaryBindings = inferPrimaryBindings(mappings);

  return {
    id,
    name: displayName,
    category,
    description,
    types,
    supportedStatuses: statuses,
    variables: [
      {
        id: 'primary',
        name: 'Primary (브랜드 강조)',
        description: '컴포넌트 스타일 분석을 통해 매핑된 시맨틱 토큰 바인딩',
        tokenBindings: primaryBindings,
      },
      {
        id: 'secondary',
        name: 'Secondary (보조/중립)',
        description: '보조 서피스 및 테두리 시맨틱 바인딩',
        tokenBindings: {
          background: '--atom-bg-secondary',
          textColor: '--atom-text-primary',
          borderColor: '--atom-border-subtle',
          borderRadius: primaryBindings.borderRadius,
          paddingX: '--atom-space-4',
          paddingY: '--atom-space-2',
        },
      },
    ],
  };
}

/**
 * Scans an existing project's source code (or uploaded snippets / targetPath)
 * to extract color/radius tokens, tokenization mappings, raw HTML UI patterns,
 * and existing custom components into AtomSystem drafts.
 */
export function analyzeProject(
  cwd: string,
  options: AnalyzeProjectOptions = {}
): ProjectAnalysisReport {
  const virtualFiles = Array.isArray(options.files) && options.files.length > 0 ? options.files : null;

  let scanRoot = cwd;
  let diskFiles: string[] = [];
  let scanErrors: string[] = [];

  if (!virtualFiles) {
    if (options.targetPath && options.targetPath.trim()) {
      const resolved = path.resolve(cwd, options.targetPath.trim());
      if (!fs.existsSync(resolved)) {
        throw new Error(`Target path does not exist: ${options.targetPath}`);
      }
      const stat = fs.statSync(resolved);
      if (stat.isFile()) {
        scanRoot = path.dirname(resolved);
        diskFiles = [resolved];
      } else if (stat.isDirectory()) {
        scanRoot = resolved;
        ({ files: diskFiles, errors: scanErrors } = collectSourceFiles(resolved));
      } else {
        throw new Error(`Unsupported target path type: ${options.targetPath}`);
      }
    } else {
      ({ files: diskFiles, errors: scanErrors } = collectSourceFiles(cwd));
    }
  }

  const fileEntries: Array<{
    relFile: string;
    classifyPath: string;
    content: string;
    isVirtual: boolean;
  }> = [];
  if (virtualFiles) {
    for (const vf of virtualFiles) {
      const cleanName = (vf.name || 'Component.tsx').replace(/\\/g, '/').replace(/^\/+/, '');
      fileEntries.push({
        relFile: cleanName,
        classifyPath: cleanName,
        content: vf.content || '',
        isVirtual: true,
      });
    }
  } else {
    for (const absFile of diskFiles) {
      const relFile = path.relative(scanRoot, absFile).split(path.sep).join('/');
      // Classification (installed-asset exclusion, components/ detection)
      // uses the project-root-relative path so a subfolder targetPath
      // classifies the same files the same way a root scan does. The
      // reported relFile stays scan-root-relative for import resolution.
      const classifyPath = path.relative(cwd, absFile).split(path.sep).join('/');
      try {
        const content = fs.readFileSync(absFile, 'utf-8');
        fileEntries.push({ relFile, classifyPath, content, isVirtual: false });
      } catch {
        continue;
      }
    }
  }

  const colorMap = new Map<string, { count: number; sources: Set<string> }>();
  const radiusMap = new Map<string, number>();
  const declaredBrandColors: string[] = [];

  const rawPatternDefs: Array<{
    id: string;
    name: string;
    category: 'Form' | 'Layout' | 'Feedback' | 'Navigation' | 'Data';
    regex: RegExp;
    description: string;
  }> = [
    {
      id: 'button',
      name: 'Button (기존 버튼 패턴)',
      category: 'Form',
      regex: /<button\b([^>]*)>/gi,
      description: '기존 프로젝트의 원시 <button> 태그에서 추출된 버튼 컴포넌트 후보',
    },
    {
      id: 'input',
      name: 'Input (기존 입력 필드 패턴)',
      category: 'Form',
      regex: /<input\b(?![^>]*type=['"](?:checkbox|radio|hidden)['"])([^>]*)>/gi,
      description: '기존 프로젝트의 원시 <input> 태그에서 추출된 입력 컴포넌트 후보',
    },
    {
      id: 'select',
      name: 'Select (기존 선택 박스 패턴)',
      category: 'Form',
      regex: /<select\b([^>]*)>/gi,
      description: '기존 프로젝트의 원시 <select> 태그에서 추출된 셀렉트 컴포넌트 후보',
    },
    {
      id: 'textarea',
      name: 'Textarea (기존 멀티라인 입력 패턴)',
      category: 'Form',
      regex: /<textarea\b([^>]*)>/gi,
      description: '기존 프로젝트의 원시 <textarea> 태그에서 추출된 텍스트영역 컴포넌트 후보',
    },
    {
      id: 'table',
      name: 'Table (기존 테이블 패턴)',
      category: 'Data',
      regex: /<table\b([^>]*)>/gi,
      description: '기존 프로젝트의 원시 <table> 태그에서 추출된 데이터 테이블 컴포넌트 후보',
    },
  ];

  const patternStats = new Map<
    string,
    {
      count: number;
      files: Set<string>;
      variants: Set<string>;
      statuses: Set<string>;
      mappings: TokenMappingItem[];
    }
  >();
  for (const def of rawPatternDefs) {
    patternStats.set(def.id, {
      count: 0,
      files: new Set(),
      variants: new Set(),
      statuses: new Set(),
      mappings: [],
    });
  }

  const candidates: DetectedComponentCandidate[] = [];
  const seenCandidateIds = new Set<string>();
  const isSingleFileTarget = !virtualFiles && diskFiles.length === 1;

  for (const { relFile, classifyPath, content, isVirtual } of fileEntries) {
    // Already-installed atom components render raw elements internally by
    // design; they are registered SSOT assets, not existing-project
    // evidence. Scanning them turned Button/Input into import candidates
    // whose empty extracted specs overwrote the rich registered ones, and
    // their internal colors counted as brand evidence. Installed blocks
    // (components/blocks/<Registered>Block.tsx, copied by `add`) are the
    // same: they became existing-component candidates that --import
    // scaffolded into components/ui, and the raw <button> sample inside
    // FileExplorerBlock overwrote the registered Button spec again. A
    // block file the user wrote themselves is still analyzed. Explicit
    // uploads and single-file targets are still analyzed as requested.
    if (!isVirtual && !isSingleFileTarget && isInstalledAssetFile(classifyPath)) {
      continue;
    }

    // 1. Extract HEX colors
    const hexMatches = content.match(/#[0-9a-fA-F]{3,8}\b/g) || [];
    for (const rawHex of hexMatches) {
      if (rawHex.length !== 4 && rawHex.length !== 7) continue;
      const norm = normalizeHex(rawHex);
      const entry = colorMap.get(norm) || { count: 0, sources: new Set<string>() };
      entry.count += 1;
      entry.sources.add(relFile);
      colorMap.set(norm, entry);
    }

    // 1b. Colors declared under a brand/primary/accent name.
    DECLARED_BRAND_RE.lastIndex = 0;
    let declaredMatch: RegExpExecArray | null;
    while ((declaredMatch = DECLARED_BRAND_RE.exec(content)) !== null) {
      const rawHex = declaredMatch[1];
      if (rawHex.length !== 4 && rawHex.length !== 7) continue;
      const norm = normalizeHex(rawHex);
      if (!declaredBrandColors.includes(norm)) declaredBrandColors.push(norm);
    }

    // 2. Extract Tailwind named colors (e.g. bg-blue-600, text-indigo-500)
    const twColorMatches = content.match(/\b(?:bg|text|border)-([a-z]+-\d{3})\b/g) || [];
    for (const cls of twColorMatches) {
      const key = cls.replace(/^(?:bg|text|border)-/, '');
      const hex = TAILWIND_COLOR_HEX[key];
      if (!hex) continue;
      const entry = colorMap.get(hex) || { count: 0, sources: new Set<string>() };
      entry.count += 1;
      entry.sources.add(relFile);
      colorMap.set(hex, entry);
    }

    // 3. Extract radius utilities
    const radiusMatches = content.match(/\brounded(?:-(?:none|sm|md|lg|xl|2xl|full|\[[^\]]+\]))?\b/g) || [];
    for (const r of radiusMatches) {
      radiusMap.set(r, (radiusMap.get(r) || 0) + 1);
    }

    const tokenResult = tokenizeComponentSource(content);

    // 4. Detect existing TSX/JSX components (outside components/ui/, or any uploaded/single-target component)
    const isComponentExt = relFile.endsWith('.tsx') || relFile.endsWith('.jsx');
    const isOutsideAtomUi = !classifyPath.includes('components/ui/');
    const isInComponentsDir =
      classifyPath.startsWith('components/') ||
      classifyPath.includes('/components/') ||
      isVirtual ||
      isSingleFileTarget;

    if (isComponentExt && isOutsideAtomUi && isInComponentsDir) {
      const base = path.basename(relFile, path.extname(relFile));
      const kebab = toKebabCase(base);
      if (kebab && KEBAB_ID_RE.test(kebab) && !seenCandidateIds.has(kebab)) {
        seenCandidateIds.add(kebab);
        const category = inferCategory(kebab);
        const variants = new Set<string>();
        const variantMatch = content.match(/variant\??:\s*([^;\n]+)/);
        if (variantMatch) {
          const literals = variantMatch[1].match(/['"]([a-zA-Z0-9-]+)['"]/g) || [];
          literals.forEach((l) => variants.add(l.replace(/['"]/g, '')));
        }
        const statuses = new Set<string>();
        if (content.includes('hover:')) statuses.add('hover');
        if (content.includes('disabled')) statuses.add('disabled');
        if (content.includes('loading')) statuses.add('loading');

        const variantList = Array.from(variants);
        const statusList = Array.from(statuses);
        candidates.push({
          id: kebab,
          name: isVirtual ? `${base} (불러온 컴포넌트)` : `${base} (기존 컴포넌트)`,
          category,
          sourceKind: isVirtual ? 'uploaded-snippet' : 'existing-component',
          occurrences: 1,
          files: [relFile],
          detectedVariants: variantList,
          detectedStatuses: statusList,
          hardcodedCount: tokenResult.appliedCount,
          tokenMappings: tokenResult.mappings.slice(0, 30),
          sourcePreview: content.slice(0, 4000),
          tokenizedPreview: tokenResult.tokenizedCode.slice(0, 4000),
          spec: buildStandardSpec(
            kebab,
            `${base} (${kebab})`,
            category,
            `${relFile}에서 분석된 기존 프로젝트 컴포넌트`,
            variantList,
            statusList,
            tokenResult.mappings
          ),
        });
      }
    }

    // 5. Detect raw HTML UI patterns
    for (const def of rawPatternDefs) {
      def.regex.lastIndex = 0;
      let match: RegExpExecArray | null;
      const stats = patternStats.get(def.id)!;
      let foundInFile = false;
      while ((match = def.regex.exec(content)) !== null) {
        foundInFile = true;
        stats.count += 1;
        stats.files.add(relFile);
        const attrs = match[1] || '';
        if (/\bbg-/.test(attrs) && !/\bbg-transparent\b/.test(attrs)) stats.variants.add('solid');
        if (/\bborder\b/.test(attrs)) stats.variants.add('outline');
        if (/\bbg-transparent\b/.test(attrs)) stats.variants.add('ghost');
        if (/\bhover:/.test(attrs)) stats.statuses.add('hover');
        if (/\bdisabled\b/.test(attrs)) stats.statuses.add('disabled');
      }
      if (foundInFile && stats.mappings.length < 20) {
        stats.mappings.push(...tokenResult.mappings.slice(0, 20 - stats.mappings.length));
      }
    }
  }

  for (const def of rawPatternDefs) {
    const stats = patternStats.get(def.id)!;
    if (stats.count > 0 && !seenCandidateIds.has(def.id)) {
      seenCandidateIds.add(def.id);
      const variantList = Array.from(stats.variants);
      const statusList = Array.from(stats.statuses);
      candidates.push({
        id: def.id,
        name: def.name,
        category: def.category,
        sourceKind: 'raw-html-pattern',
        occurrences: stats.count,
        files: Array.from(stats.files).slice(0, 10),
        detectedVariants: variantList,
        detectedStatuses: statusList,
        hardcodedCount: stats.mappings.length,
        tokenMappings: stats.mappings,
        spec: buildStandardSpec(
          def.id,
          def.name,
          def.category,
          def.description,
          variantList,
          statusList,
          stats.mappings
        ),
      });
    }
  }

  const extractedColors: ExtractedColorStat[] = Array.from(colorMap.entries())
    .map(([value, info]) => ({
      value,
      count: info.count,
      sources: Array.from(info.sources).slice(0, 5),
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 20);

  // Declared brand/primary/accent colors win first (even a deliberate
  // monochrome brand), then the most frequent chromatic color. When
  // only near-neutral ink/surface colors exist there is no brand color
  // to import, and brandColorDetected stays false instead of silently
  // turning the text color into the primary palette.
  const declaredCandidate = declaredBrandColors
    .map((value) => ({ value, count: colorMap.get(value)?.count ?? 0 }))
    .sort((a, b) => b.count - a.count)[0];
  const brandCandidate =
    declaredCandidate ??
    extractedColors.find((c) => hexChroma(c.value) >= BRAND_CHROMA_MIN);
  const suggestedBrandColor = brandCandidate ? brandCandidate.value : '#3182f6';

  const extractedRadii = Array.from(radiusMap.entries())
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  return {
    projectRoot: virtualFiles ? '(uploaded-snippets)' : scanRoot,
    scannedFiles: fileEntries.length,
    scanErrors,
    suggestedBrandColor,
    brandColorDetected: Boolean(brandCandidate),
    extractedColors,
    extractedRadii,
    candidates,
    analyzedAt: new Date().toISOString(),
  };
}

export interface ImportProjectOptions {
  themeName?: string;
  brandColor?: string;
  specs?: AtomComponentSubmissionSpec[];
  targetPath?: string;
  registerToStudio?: boolean;
  applyToSourceFiles?: boolean;
  targetFiles?: string[];
  customReplacements?: Record<string, string>;
  sourceSnippets?: Array<{ name: string; content: string }>;
}

export interface AppliedFileSummary {
  file: string;
  appliedCount: number;
}

export interface TokenizedSnippetResult {
  name: string;
  tokenizedCode: string;
  appliedCount: number;
}

/**
 * Applies selected analyzed theme tokens and component specs into the project's
 * SSOT (`tokens/tokens.json`, `css/atom-ui.css`, `components/ui/*.tsx`),
 * and optionally rewrites target component source files with semantic tokens.
 */
export function importAnalyzedProject(
  cwd: string,
  options: ImportProjectOptions
): {
  success: boolean;
  importedComponents: string[];
  appliedFiles: AppliedFileSummary[];
  tokenizedSnippets: TokenizedSnippetResult[];
  errors: string[];
  filesWritten: string[];
  registry: StudioRegistry;
} {
  const importedComponents: string[] = [];
  const appliedFiles: AppliedFileSummary[] = [];
  const tokenizedSnippets: TokenizedSnippetResult[] = [];
  const errors: string[] = [];
  const filesWritten = new Set<string>();

  // The studio import modal's brand color is a free-text HEX field, so a
  // typo must refuse before any write: a value the old {3,8} pattern did
  // not match ('3182f6' without '#') reported success while silently
  // skipping the brand theme, and one it did match but CSS cannot use
  // ('#12345') failed at the token save gate only after spec registration
  // and source rewrites had already landed. Only #rgb / #rrggbb can be
  // normalized and mixed into hover/subtle derivations downstream.
  const brandColorInput =
    options.brandColor === undefined ? undefined : options.brandColor.trim();
  if (
    brandColorInput !== undefined &&
    !/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(brandColorInput)
  ) {
    throw new Error(
      `Invalid brandColor ${JSON.stringify(options.brandColor)}: expected a HEX color like #3182f6. Nothing was written; fix the brand color and retry.`
    );
  }

  // A malformed SSOT refuses before any write: spec registration and the
  // brand-theme save already refused, but only after applyToSourceFiles
  // had rewritten source files — a partial import behind a failure
  // response, tokenized against a registry that could not be read.
  const malformedSsotFiles = findMalformedSsotFiles(cwd);
  if (malformedSsotFiles.length > 0) {
    throw new Error(
      `${malformedSsotMessage(malformedSsotFiles)} Nothing was written; no components were imported and no source files were changed.`
    );
  }

  // Destination shape before any write (spec scaffolds, source
  // tokenization, brand save): a blocked save destination used to
  // surface only after earlier files were already changed.
  const willSave =
    (options.registerToStudio !== false && (options.specs?.length ?? 0) > 0) ||
    brandColorInput !== undefined;
  if (willSave) {
    const blocked = blockedDestinations(cwd, REGISTRY_SAVE_DESTINATIONS);
    if (blocked.length > 0) {
      throw new Error(
        `Cannot import: ${blocked.join('; ')}. Nothing was written — move or remove the blocking path and retry.`
      );
    }
  }

  // 1. Register selected component specs into Studio SSOT
  if (options.registerToStudio !== false) {
    for (const spec of options.specs || []) {
      const res = submitComponentSpec(cwd, spec);
      if (res.success && res.component) {
        importedComponents.push(res.component.id);
        (res.filesWritten || []).forEach((f) => filesWritten.add(f));
      } else {
        errors.push(...(res.errors || [`Failed to import ${spec?.id || 'component'}`]));
      }
    }
  }

  const effectiveCustomReplacements: Record<string, string> = {
    ...(options.customReplacements || {}),
  };
  if (brandColorInput !== undefined) {
    const hex = brandColorInput;
    const brandMap: Record<string, string> = {
      [`bg-[${hex}]`]: 'bg-(--accent-primary)',
      [`text-[${hex}]`]: 'text-(--accent-primary)',
      [`border-[${hex}]`]: 'border-(--accent-primary)',
      [`bg-[${hex.toLowerCase()}]`]: 'bg-(--accent-primary)',
      [`text-[${hex.toLowerCase()}]`]: 'text-(--accent-primary)',
      [`border-[${hex.toLowerCase()}]`]: 'border-(--accent-primary)',
    };
    for (const [k, v] of Object.entries(brandMap)) {
      if (!(k in effectiveCustomReplacements)) {
        effectiveCustomReplacements[k] = v;
      }
    }
  }

  // 2. Apply semantic token replacements directly to selected source files
  if (options.applyToSourceFiles && Array.isArray(options.targetFiles) && options.targetFiles.length > 0) {
    let baseRoot = cwd;
    if (options.targetPath && options.targetPath.trim()) {
      const resolvedTarget = path.resolve(cwd, options.targetPath.trim());
      if (fs.existsSync(resolvedTarget)) {
        baseRoot = fs.statSync(resolvedTarget).isFile() ? path.dirname(resolvedTarget) : resolvedTarget;
      }
    }

    const normalizedBase = path.resolve(baseRoot);
    for (const relOrAbs of options.targetFiles) {
      if (!relOrAbs || typeof relOrAbs !== 'string') continue;
      const resolvedFile = path.resolve(normalizedBase, relOrAbs);
      // Security guard: ensure file stays within baseRoot
      if (
        resolvedFile !== normalizedBase &&
        !resolvedFile.startsWith(normalizedBase + path.sep)
      ) {
        errors.push(`Blocked out-of-scope file write: ${relOrAbs}`);
        continue;
      }
      if (!fs.existsSync(resolvedFile) || !fs.statSync(resolvedFile).isFile()) {
        errors.push(`Target file not found: ${relOrAbs}`);
        continue;
      }
      try {
        const original = fs.readFileSync(resolvedFile, 'utf-8');
        const tokenized = tokenizeComponentSource(original, effectiveCustomReplacements);
        if (tokenized.appliedCount > 0 && tokenized.tokenizedCode !== original) {
          fs.writeFileSync(resolvedFile, tokenized.tokenizedCode, 'utf-8');
          const relWritten = path.relative(cwd, resolvedFile).split(path.sep).join('/');
          filesWritten.add(relWritten);
          appliedFiles.push({ file: relWritten, appliedCount: tokenized.appliedCount });
        }
      } catch (err: unknown) {
        errors.push(
          `Failed to tokenize ${relOrAbs}: ${err instanceof Error ? err.message : 'Write error'}`
        );
      }
    }
  }

  // 3. Tokenize uploaded/pasted snippets for immediate copy/apply
  if (Array.isArray(options.sourceSnippets)) {
    for (const snippet of options.sourceSnippets) {
      if (!snippet || typeof snippet.content !== 'string') continue;
      const tokenized = tokenizeComponentSource(snippet.content, options.customReplacements);
      tokenizedSnippets.push({
        name: snippet.name || 'Component.tsx',
        tokenizedCode: tokenized.tokenizedCode,
        appliedCount: tokenized.appliedCount,
      });
    }
  }

  // 4. Optionally create & activate an imported brand theme
  const loaded = loadProjectRegistry(cwd);
  let registry = loaded.registry;

  if (brandColorInput !== undefined) {
    const brandHex = normalizeHex(brandColorInput);
    const themeId = 'imported-project-theme';
    const existingThemes: StudioTheme[] = registry.themes ? [...registry.themes] : [];

    // The brand color lives on the imported theme only. Overwriting the
    // shared --atom-palette-blue-500 palette token (the old behavior) left
    // blue-500 brand-colored after switching back to a built-in theme, so
    // chart/card tokens referencing blue-500 silently stayed yellow.
    // Heal projects imported before this fix: an existing imported theme
    // binding primary to blue-500 means that slot holds the old brand
    // color, so restore the built-in value on re-import.
    const paletteVars = [...registry.paletteVariables];
    const previousImport = existingThemes.find((t) => t.id === themeId);
    if (previousImport?.paletteBindings?.primary === '--atom-palette-blue-500') {
      const initialBlue500 = INITIAL_PALETTE_VARIABLES.find(
        (p) => p.id === '--atom-palette-blue-500'
      );
      const blue500Idx = paletteVars.findIndex((p) => p.id === '--atom-palette-blue-500');
      if (initialBlue500 && blue500Idx >= 0) {
        paletteVars[blue500Idx] = { ...paletteVars[blue500Idx], value: initialBlue500.value };
      }
    }

    const statusTokens = registry.statusTokens.map((st) =>
      st.id === '--atom-color-primary' ? { ...st, defaultValue: brandHex } : st
    );

    const baseTheme = INITIAL_STUDIO_THEMES[0];
    // Hover/subtle must derive from the brand color: inheriting the base
    // theme's palette bindings (blue-700 hover, blue-50 subtle) wins over
    // colors.* on save, so a yellow brand primary turned dark blue on
    // hover. Drop those two bindings and carry derived hexes instead —
    // 85% toward black matches the status hover color-mix, 12% brand in
    // white matches the subtle tint.
    const {
      primary: _basePrimary,
      primaryHover: _baseHover,
      primaryLight: _baseLight,
      ...baseBindings
    } = baseTheme.paletteBindings ?? {};
    const newTheme: StudioTheme = {
      ...baseTheme,
      id: themeId,
      name: options.themeName?.trim() || 'Imported Project Theme',
      category: 'custom',
      mode: 'light',
      description: '기존 프로젝트 코드 분석을 통해 자동 추출된 브랜드 테마',
      brandColor: brandHex,
      paletteBindings: baseBindings,
      colors: {
        ...baseTheme.colors,
        primary: brandHex,
        primaryHover: mixHex(brandHex, '#000000', 0.15), // atom-ignore: hover shade endpoint
        primaryLight: mixHex(brandHex, '#ffffff', 0.88), // atom-ignore: subtle tint endpoint
      },
    };

    const idx = existingThemes.findIndex((t) => t.id === themeId);
    if (idx >= 0) {
      existingThemes[idx] = newTheme;
    } else {
      existingThemes.unshift(newTheme);
    }

    registry = {
      ...registry,
      activeThemeId: themeId,
      paletteVariables: paletteVars,
      statusTokens,
      themes: existingThemes,
    };

    const saved = saveProjectRegistry(cwd, registry);
    saved.filesWritten.forEach((f) => filesWritten.add(f));
    registry = saved.registry;
  }

  return {
    success: errors.length === 0,
    importedComponents,
    appliedFiles,
    tokenizedSnippets,
    errors,
    filesWritten: Array.from(filesWritten),
    registry,
  };
}
