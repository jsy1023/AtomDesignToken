import fs from 'fs';
import os from 'os';
import path from 'path';
import { createRequire } from 'module';
import { decodeAuthoredText } from '../packages/figma-plugin/src/strictJson';

export interface ResolvedComponentFile {
  filePath: string;
  relPath: string;
  exportName: string;
  exportKind?: 'default';
}

/** Manifest facts about a registered component, when the caller has
 *  them: the real source file and the identifier it actually exports.
 *  Without them the resolver can only guess from the id, which misses
 *  nested local components (src/components/shell/…) entirely and
 *  reconstructs acronym exports wrong (pdf-viewer -> PdfViewer, while
 *  the file exports PDFViewer), so the preview silently rendered the
 *  first function export in the file instead. */
export interface ComponentPreviewHint {
  sourcePath?: string | null;
  exportName?: string;
  exportKind?: 'default';
  /** Recorded prop contract (local components): the preview host seeds
   *  a placeholder for every required prop, or a healthy component
   *  crashes on undefined (price.toLocaleString, items.map) and the
   *  error boundary blames a missing Provider. */
  requiredProps?: string[];
  propTypes?: Record<string, 'string' | 'number' | 'boolean' | Array<'string' | 'number' | 'boolean'>>;
  propOptions?: Record<string, Array<string | number | boolean>>;
  nonScalarProps?: Record<string, 'array' | 'callback' | 'object' | 'node'>;
}

/** JS literal entries seeding recorded required props in the preview
 *  host, mirroring the example/codegen placeholders: first literal
 *  option, typed scalar, [] / noop / {} / export name for node. */
function requiredPropSeedEntries(hint: ComponentPreviewHint | undefined, exportName: string): string {
  const seeded = new Set(['children', 'label', 'title', 'selected', 'symbol', 'onSelect', 'onChange']);
  const entries: string[] = [];
  for (const prop of hint?.requiredProps ?? []) {
    if (!/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(prop) || seeded.has(prop)) continue;
    seeded.add(prop);
    const options = hint?.propOptions?.[prop];
    const nonScalar = hint?.nonScalarProps?.[prop];
    const declared = hint?.propTypes?.[prop];
    const type = Array.isArray(declared) ? declared[0] : declared;
    let value: string;
    if (options?.length) value = JSON.stringify(options[0]);
    else if (nonScalar === 'array') value = '[]';
    else if (nonScalar === 'callback') value = '() => {}';
    else if (nonScalar === 'object') value = '{}';
    else if (nonScalar === 'node') value = JSON.stringify(exportName);
    else if (type === 'number') value = '1';
    else if (type === 'boolean') value = 'false';
    else value = JSON.stringify(exportName);
    entries.push(`${prop}: ${value},`);
  }
  return entries.length ? `\n    ${entries.join('\n    ')}` : '';
}

function toPascalCase(id: string): string {
  return id
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
}

export function resolveProjectComponentFile(
  cwd: string,
  componentId: string,
  hint?: ComponentPreviewHint
): ResolvedComponentFile | null {
  const cleanId = componentId.trim();
  if (!cleanId || cleanId.includes('..') || cleanId.includes('/') || cleanId.includes('\\')) {
    return null;
  }

  const pascal = toPascalCase(cleanId);
  const exportName = hint?.exportName ?? pascal;

  // Registered component: its manifest sourcePath is the truth, wherever
  // in the project the file lives. The path must stay inside the
  // project (a hand-edited SSOT must not point the bundler outside);
  // a symlinked file inside the project is the project's own choice,
  // same as the flat search below already allowed.
  if (hint?.sourcePath) {
    const rel = hint.sourcePath.split('\\').join('/');
    if (!path.isAbsolute(rel) && /\.(tsx|jsx|ts|js)$/i.test(rel)) {
      const full = path.resolve(cwd, rel);
      const root = path.resolve(cwd);
      if (full.startsWith(root + path.sep)) {
        let isFile = false;
        try { isFile = fs.statSync(full).isFile(); } catch { /* missing/broken link */ }
        if (isFile) {
          return {
            filePath: full,
            relPath: path.relative(cwd, full).split(path.sep).join('/'),
            exportName,
            ...(hint.exportKind ? { exportKind: hint.exportKind } : {}),
          };
        }
      }
    }
  }
  const candidateDirs = [
    path.join(cwd, 'src', 'components'),
    path.join(cwd, 'src', 'components', 'ui'),
    path.join(cwd, 'components', 'ui'),
    path.join(cwd, 'components'),
    path.join(cwd, 'app', 'components'),
    path.join(cwd, 'src', 'app', 'components'),
  ];

  const targetNames = new Set([
    `${pascal}.tsx`,
    `${pascal}.jsx`,
    `${cleanId}.tsx`,
    `${cleanId}.jsx`,
  ]);
  const lowerTargets = new Set(Array.from(targetNames).map((n) => n.toLowerCase()));

  for (const dir of candidateDirs) {
    if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) continue;
    const entries = fs.readdirSync(dir);
    for (const entry of entries) {
      if (targetNames.has(entry) || lowerTargets.has(entry.toLowerCase())) {
        const full = path.join(dir, entry);
        // A broken symlink with the component's name must not crash the
        // preview list with a raw ENOENT; it simply is not a component file.
        let isFile = false;
        try { isFile = fs.statSync(full).isFile(); } catch { /* broken link */ }
        if (isFile) {
          return {
            filePath: full,
            relPath: path.relative(cwd, full).split(path.sep).join('/'),
            exportName,
            ...(hint?.exportKind ? { exportKind: hint.exportKind } : {}),
          };
        }
      }
    }
  }

  return null;
}

function loadEsbuild(cwd: string): typeof import('esbuild') | null {
  try {
    const req = createRequire(import.meta.url);
    return req('esbuild');
  } catch {
    try {
      const cwdReq = createRequire(path.join(cwd, 'package.json'));
      return cwdReq('esbuild');
    } catch {
      return null;
    }
  }
}

let previewStubDir: string | null = null;

/** App-router hooks have no router inside a preview iframe; alias
 *  next/* to inert stubs so navigation-aware sidebars still render
 *  their layout instead of dying with an invariant error. Stub files
 *  are materialized in a temp dir because esbuild's sync API cannot
 *  run plugins. */
function previewNextStubAliases(): Record<string, string> {
  if (!previewStubDir) {
    previewStubDir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-preview-stubs-'));
    const stubs: Record<string, string> = {
      'next-navigation.tsx': `
        export function useRouter() { return { push(){}, replace(){}, back(){}, forward(){}, refresh(){}, prefetch(){} }; }
        export function usePathname() { return '/'; }
        export function useSearchParams() { return new URLSearchParams(); }
        export function useParams() { return {}; }
        export function useSelectedLayoutSegment() { return null; }
        export function useSelectedLayoutSegments() { return []; }
        export function redirect() {}
        export function permanentRedirect() {}
        export function notFound() {}
      `,
      'next-router.tsx': `
        export function useRouter() { return { push(){}, replace(){}, back(){}, forward(){}, refresh(){}, prefetch(){}, pathname: '/', query: {}, asPath: '/', route: '/', events: { on(){}, off(){}, emit(){} } }; }
        export default { push(){}, replace(){}, back(){}, pathname: '/', query: {}, asPath: '/' };
      `,
      'next-link.tsx': `
        import React from 'react';
        export default function Link(props: any) {
          const { href, children, prefetch, replace, scroll, shallow, passHref, legacyBehavior, locale, ...rest } = props || {};
          return React.createElement('a', { href: typeof href === 'string' ? href : (href && href.pathname) || '#', ...rest }, children);
        }
      `,
      'next-image.tsx': `
        import React from 'react';
        export default function Image(props: any) {
          const { src, alt, fill, priority, placeholder, blurDataURL, loader, quality, unoptimized, ...rest } = props || {};
          return React.createElement('img', { src: typeof src === 'string' ? src : src?.src, alt: alt || '', ...rest });
        }
      `,
    };
    for (const [name, contents] of Object.entries(stubs)) {
      fs.writeFileSync(path.join(previewStubDir, name), contents);
    }
  }
  return {
    'next/navigation': path.join(previewStubDir, 'next-navigation.tsx'),
    'next/router': path.join(previewStubDir, 'next-router.tsx'),
    'next/link': path.join(previewStubDir, 'next-link.tsx'),
    'next/image': path.join(previewStubDir, 'next-image.tsx'),
  };
}

/** The consumer's `@/*` tsconfig mapping decides what `@/components/…`
 *  means: root layout maps to the project root, src layout to ./src.
 *  Hardcoding the root broke previews for every src-layout consumer. */
function previewAtAliasTarget(cwd: string): string {
  try {
    const raw = fs.readFileSync(path.join(cwd, 'tsconfig.json'), 'utf-8')
      .replace(/\/\*[\s\S]*?\*\//g, '').replace(/,\s*([}\]])/g, '$1');
    const paths = JSON.parse(raw)?.compilerOptions?.paths;
    const target = Array.isArray(paths?.['@/*']) ? paths['@/*'][0] : null;
    if (typeof target === 'string') {
      const dir = target.replace(/\/\*$/, '').replace(/^\.\//, '');
      const full = path.resolve(cwd, dir);
      if (full === path.resolve(cwd) || full.startsWith(path.resolve(cwd) + path.sep)) return full;
    }
  } catch { /* no tsconfig: root layout default */ }
  return cwd;
}

export function buildComponentPreviewHtml(
  cwd: string,
  componentId: string,
  hint?: ComponentPreviewHint
): { html: string; relPath: string } | null {
  const resolved = resolveProjectComponentFile(cwd, componentId, hint);
  if (!resolved) return null;

  const esbuild = loadEsbuild(cwd);
  if (!esbuild) {
    return {
      relPath: resolved.relPath,
      html: `<!doctype html><html><body style="font-family:sans-serif;padding:16px;color:#666;">esbuild unavailable for live code preview (${resolved.relPath})</body></html>`,
    };
  }

  const pkgDir = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
  const nodePaths = [
    path.join(cwd, 'node_modules'),
    path.join(pkgDir, 'node_modules'),
    path.join(process.cwd(), 'node_modules'),
  ].filter((p) => fs.existsSync(p));

  const importPath = resolved.filePath.split(path.sep).join('/');
  const virtualEntry = `
import React from 'react';
import { createRoot } from 'react-dom/client';
import * as Mod from ${JSON.stringify(importPath)};

// Pick exactly the registered export. Falling back to the first
// function export rendered a helper (or a sibling component) as if it
// were this component whenever the guessed name missed; showing
// "no component export found" is honest, a wrong preview is not.
const Comp = ${resolved.exportKind === 'default'
    ? 'Mod.default'
    : `Mod[${JSON.stringify(resolved.exportName)}] || Mod.default`};

function previewGuidance(message) {
  const m = String(message || '');
  if (/useRouter|next\\/navigation|app router|invariant.*router/i.test(m)) {
    return '이 컴포넌트는 페이지 이동(라우터)에 의존해요. 미리보기에서는 이동을 흉내 내지만, 실제 이동 동작은 앱에서만 확인할 수 있어요.';
  }
  if (/must be used within|Provider|QueryClient|useContext|context/i.test(m)) {
    return '이 컴포넌트는 앱 전체 Provider(테마·데이터 등) 안에서만 동작해요. 순수 UI 부분만 따로 분리하면(값은 props로 받기) 미리보기와 Figma 동기화가 모두 가능해져요.';
  }
  return '컴포넌트를 단독으로 그리지 못했어요. 앱 상태나 Provider에 의존한다면 순수 UI 부분만 분리해 props로 값을 받아보세요.';
}

class PreviewErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      const message = String(this.state.error?.message || this.state.error);
      return React.createElement(
        'div',
        {
          style: {
            padding: 16, fontSize: 13, lineHeight: 1.6, fontFamily: 'sans-serif',
            border: '1px solid var(--border-subtle, #e5e7eb)', borderRadius: 8,
            color: 'var(--text-primary, #111827)', background: 'var(--bg-secondary, #f9fafb)',
          },
        },
        React.createElement('strong', null, '미리보기를 단독으로 그릴 수 없어요'),
        React.createElement('p', { style: { margin: '6px 0' } }, previewGuidance(message)),
        React.createElement(
          'details',
          { style: { fontSize: 11, color: 'var(--text-secondary, #6b7280)' } },
          React.createElement('summary', null, '기술 정보'),
          React.createElement('pre', { style: { whiteSpace: 'pre-wrap' } }, message)
        )
      );
    }
    return this.props.children;
  }
}

function PreviewHost() {
  const [liveProps, setLiveProps] = React.useState({
    children: ${JSON.stringify(resolved.exportName)},
    label: ${JSON.stringify(resolved.exportName)},
    title: ${JSON.stringify(resolved.exportName)},
    selected: 'NVDA',
    symbol: 'NVDA',
    onSelect: () => {},
    onChange: () => {},${requiredPropSeedEntries(hint, resolved.exportName)}
  });

  React.useEffect(() => {
    const onMsg = (ev) => {
      const data = ev.data;
      if (!data || data.type !== 'ATOM_PREVIEW_UPDATE') return;
      if (data.cssVars && typeof data.cssVars === 'object') {
        Object.entries(data.cssVars).forEach(([k, v]) => {
          if (typeof v === 'string') {
            document.documentElement.style.setProperty(k, v);
          }
        });
      }
      if (data.props && typeof data.props === 'object') {
        setLiveProps((prev) => ({ ...prev, ...data.props }));
      }
    };
    window.addEventListener('message', onMsg);
    window.parent?.postMessage({ type: 'ATOM_PREVIEW_READY', componentId: ${JSON.stringify(componentId)} }, '*');
    const reportHeight = () => {
      const h = Math.max(document.body?.scrollHeight || 0, document.documentElement?.scrollHeight || 0);
      if (h > 0) {
        window.parent?.postMessage({ type: 'ATOM_PREVIEW_HEIGHT', componentId: ${JSON.stringify(componentId)}, height: h }, '*');
      }
    };
    reportHeight();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(reportHeight) : null;
    if (ro && document.body) ro.observe(document.body);
    return () => {
      window.removeEventListener('message', onMsg);
      if (ro) ro.disconnect();
    };
  }, []);

  if (!Comp) {
    return React.createElement('div', { style: { padding: 12, fontSize: 12, color: '#666' } }, 'No component export found in ${resolved.relPath}');
  }

  return React.createElement(
    PreviewErrorBoundary,
    null,
    React.createElement(Comp, liveProps)
  );
}

const rootEl = document.getElementById('atom-preview-root');
if (rootEl) {
  createRoot(rootEl).render(React.createElement(PreviewHost));
}
`;

  try {
    const result = esbuild.buildSync({
      stdin: {
        contents: virtualEntry,
        resolveDir: path.dirname(resolved.filePath),
        loader: 'tsx',
      },
      bundle: true,
      write: false,
      charset: 'utf8',
      format: 'iife',
      jsx: 'automatic',
      nodePaths,
      alias: {
        '@': previewAtAliasTarget(cwd),
        ...previewNextStubAliases(),
      },
      define: {
        'process.env.NODE_ENV': '"production"',
      },
    });

    const jsCode = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
    const cssPath = path.join(cwd, 'css', 'atom-ui.css');
    const projectCss = fs.existsSync(cssPath) ? decodeAuthoredText(fs.readFileSync(cssPath)) : '';

    const html = `<!doctype html>
<html lang="ko">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <link rel="stylesheet" href="/studio.css" />
  <style id="atom-project-css">${projectCss}</style>
  <style>
    body { margin: 0; padding: 16px; background: transparent; color: var(--text-primary, #111111); }
  </style>
</head>
<body>
  <div id="atom-preview-root"></div>
  <script>${jsCode}</script>
</body>
</html>`;

    return { html, relPath: resolved.relPath };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      relPath: resolved.relPath,
      html: `<!doctype html><html lang="ko"><body style="font-family:sans-serif;padding:16px;font-size:13px;line-height:1.6;color:#111827;"><div style="border:1px solid #e5e7eb;border-radius:8px;padding:16px;background:#f9fafb;"><strong>미리보기를 만들 수 없어요</strong><p>컴포넌트가 참조하는 모듈을 찾지 못했거나 앱 전용 설정에 의존해요. 순수 UI 부분만 분리하면 미리보기와 Figma 동기화가 가능해져요.</p><details style="font-size:11px;color:#6b7280;"><summary>기술 정보 (${resolved.relPath})</summary><pre style="white-space:pre-wrap;">${msg.replace(/</g, '&lt;')}</pre></details></div></body></html>`,
    };
  }
}
