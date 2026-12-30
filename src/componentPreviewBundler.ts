import fs from 'fs';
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
      return React.createElement(
        'div',
        { style: { padding: 12, fontSize: 12, color: '#ef4444', fontFamily: 'monospace' } },
        'Render Error: ' + String(this.state.error?.message || this.state.error)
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
    onChange: () => {},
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
      format: 'iife',
      jsx: 'automatic',
      nodePaths,
      alias: {
        '@': cwd,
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
      html: `<!doctype html><html><body style="font-family:monospace;padding:12px;font-size:12px;color:#ef4444;white-space:pre-wrap;">Bundle Error (${resolved.relPath}):\n${msg.replace(/</g, '&lt;')}</body></html>`,
    };
  }
}
