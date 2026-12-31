import fs from 'fs';
import path from 'path';
import http from 'http';
import { exec } from 'child_process';
import { compileTokensToCss } from './tokenCompiler';
import { writeBundledCssAssets } from '../lib/services/cssBundleWriter';
import { ATOM_MANIFEST_REL_PATH, writeAtomManifest } from '../lib/services/atomManifest';
import { AI_INSTRUCTION_TARGETS, refreshAiInstructions } from '../lib/services/aiInstructions';
import { writeBlockedDestinations } from '../lib/services/destinationShape';
import { findMalformedSsotFiles, loadProjectRegistry, malformedSsotMessage, type AtomSpecError } from '../lib/services/studioRegistryServer';
import {
  PRESET_SEMANTIC_BINDINGS,
  findSemanticPresetDivergence,
  type SemanticPresetDivergence,
} from '../lib/services/tokenReferenceAudit';
import { decodeAuthoredText, parseJsonStrict } from '../packages/figma-plugin/src/strictJson';
import { listenLocalServer } from './serverListen';

export interface FloatingThemeServerOptions {
  port?: number;
  host?: string;
  cwd?: string;
  openBrowser?: boolean;
}

const LOCAL_ORIGIN_RE = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i;
const MAX_BODY_BYTES = 1024 * 1024; // 1MB guard

interface ThemeSummary {
  id: string;
  name: string;
  description: string;
  mode: 'light' | 'dark';
  brandColor: string;
  bgPrimary: string;
  textPrimary: string;
}

function openUrlInBrowser(url: string): void {
  const platform = process.platform;
  const cmd =
    platform === 'win32'
      ? `start "" "${url}"`
      : platform === 'darwin'
        ? `open "${url}"`
        : `xdg-open "${url}"`;
  exec(cmd, () => {
    // Ignore errors if headless
  });
}

function resolveColorValue(doc: Record<string, any>, rawValue?: string): string {
  if (!rawValue || typeof rawValue !== 'string') return '';
  if (!rawValue.startsWith('{') || !rawValue.endsWith('}')) return rawValue;
  const parts = rawValue.slice(1, -1).split('.');
  let cur: any = doc;
  for (const part of parts) {
    if (cur && typeof cur === 'object' && part in cur) {
      cur = cur[part];
    } else {
      return rawValue;
    }
  }
  return typeof cur?.$value === 'string' ? cur.$value : rawValue;
}

function isPlainObject(value: unknown): value is Record<string, any> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Validate the theme section of a parsed tokens document and return its
 * presets. tokens.json is hand-editable, so a preset that is null, a
 * string `presets`, or a non-light/dark mode must be rejected naming the
 * bad field instead of crashing with a raw TypeError or listing string
 * indexes as themes. A missing theme/presets section is not an error
 * here; callers report "no presets" for that.
 */
export function readThemePresets(doc: unknown): Record<string, any> {
  if (!isPlainObject(doc)) {
    throw new Error('tokens/tokens.json must be a JSON object at the top level.');
  }
  if (doc.theme === undefined) return {};
  if (!isPlainObject(doc.theme)) {
    throw new Error('tokens/tokens.json: theme must be an object.');
  }
  if (doc.theme.activeThemeId !== undefined && typeof doc.theme.activeThemeId !== 'string') {
    throw new Error('tokens/tokens.json: theme.activeThemeId must be a string.');
  }
  const presets = doc.theme.presets;
  if (presets === undefined) return {};
  if (!isPlainObject(presets)) {
    throw new Error(
      'tokens/tokens.json: theme.presets must be an object mapping theme ids to presets.'
    );
  }
  for (const [id, preset] of Object.entries(presets)) {
    const at = `theme.presets.${id}`;
    if (!isPlainObject(preset)) {
      throw new Error(`tokens/tokens.json: ${at} must be an object.`);
    }
    for (const field of ['id', 'name', 'description', 'category', 'brandColor', 'borderRadius', 'fontFamily'] as const) {
      if (preset[field] !== undefined && typeof preset[field] !== 'string') {
        throw new Error(`tokens/tokens.json: ${at}.${field} must be a string.`);
      }
    }
    if (preset.mode !== undefined && preset.mode !== 'light' && preset.mode !== 'dark') {
      throw new Error(`tokens/tokens.json: ${at}.mode must be "light" or "dark".`);
    }
    if (preset.tokens !== undefined && !isPlainObject(preset.tokens)) {
      throw new Error(`tokens/tokens.json: ${at}.tokens must be an object.`);
    }
    // Token entries feed the CSS compiler directly: a non-string $value
    // crashed it with a raw "(refOrValue || \"\").trim is not a function",
    // and a string entry was silently dropped while apply claimed success.
    for (const [tokenId, entry] of Object.entries(preset.tokens ?? {})) {
      const entryAt = `${at}.tokens.${tokenId}`;
      if (!isPlainObject(entry)) {
        throw new Error(`tokens/tokens.json: ${entryAt} must be an object with a $value string.`);
      }
      if (entry.$value !== undefined && typeof entry.$value !== 'string') {
        throw new Error(`tokens/tokens.json: ${entryAt}.$value must be a string.`);
      }
      if (entry.targetVariable !== undefined && typeof entry.targetVariable !== 'string') {
        throw new Error(`tokens/tokens.json: ${entryAt}.targetVariable must be a string.`);
      }
    }
  }
  return presets;
}

function readThemesFromTokens(tokenJsonPath: string): {
  activeThemeId: string;
  themes: ThemeSummary[];
} {
  const doc = parseJsonStrict(fs.readFileSync(tokenJsonPath)) as any;
  const presets = readThemePresets(doc);
  const activeThemeId: string = doc?.theme?.activeThemeId || Object.keys(presets)[0] || 'ocean-blue';

  const themes: ThemeSummary[] = Object.entries(presets).map(([id, preset]) => {
    const t = preset?.tokens || {};
    return {
      id,
      name: preset?.name || id,
      description: preset?.description || '',
      mode: preset?.mode === 'dark' ? 'dark' : 'light',
      brandColor: resolveColorValue(doc, t.primary?.$value || preset?.brandColor) || '#3182f6',
      bgPrimary: resolveColorValue(doc, t.bgPrimary?.$value) || (preset?.mode === 'dark' ? '#0f172a' : '#ffffff'),
      textPrimary: resolveColorValue(doc, t.textPrimary?.$value) || (preset?.mode === 'dark' ? '#f8fafc' : '#111111'),
    };
  });

  return { activeThemeId, themes };
}

export function applyThemeById(
  cwd: string,
  themeId: string
): {
  id: string;
  name: string;
  mode: string;
  manifestRefreshed: boolean;
  overwrittenSemantic: SemanticPresetDivergence[];
  specErrors: AtomSpecError[];
} {
  const tokenJsonPath = path.join(cwd, 'tokens', 'tokens.json');
  const cssPath = path.join(cwd, 'css', 'atom-ui.css');
  // Refuse before writing anything when a destination has the wrong
  // shape: tokens.json used to be rewritten first, so a directory at
  // css/atom-ui.css / atom.manifest.json / an AI guide crashed midway
  // and left the active theme changed while CSS and manifest still
  // described the old one. The manifest + guides are only rewritten
  // when a manifest already exists, so only then are they checked.
  const destinations = ['tokens/tokens.json', 'css/tokens.css', 'css/atom-ui.css'];
  if (fs.existsSync(path.join(cwd, ATOM_MANIFEST_REL_PATH))) {
    destinations.push(ATOM_MANIFEST_REL_PATH, ...Object.values(AI_INSTRUCTION_TARGETS));
  }
  const blocked = writeBlockedDestinations(cwd, destinations);
  if (blocked.length > 0) {
    throw new Error(
      `Cannot apply theme; blocked destination(s): ${blocked.join('; ')}. Nothing was written.`,
    );
  }
  // A shape-broken SSOT (presets intact, palette broken) used to apply
  // cleanly: CSS recompiled from the broken doc and, when a manifest
  // exists, the manifest + AI guides resynced from the baseline
  // registry, dropping custom tokens. Refuse before any write, like
  // the other manifest-regenerating writers. A bare tokens-only
  // project (no manifest yet) keeps working: nothing is resynced.
  if (fs.existsSync(path.join(cwd, ATOM_MANIFEST_REL_PATH))) {
    const malformedFiles = findMalformedSsotFiles(cwd);
    if (malformedFiles.length > 0) {
      throw new Error(
        `${malformedSsotMessage(malformedFiles)} Nothing was written; the theme was not applied and atom.manifest.json was not regenerated from defaults.`,
      );
    }
  }
  const doc = parseJsonStrict(fs.readFileSync(tokenJsonPath)) as any;
  const presets = readThemePresets(doc);
  // Theme ids resolve like MCP apply_theme and CLI add/recipe ids:
  // trim + case-fold to the registered preset id, which is what gets
  // stored as activeThemeId.
  const canonicalId =
    themeId in presets
      ? themeId
      : Object.keys(presets).find((id) => id.toLowerCase() === themeId.trim().toLowerCase());
  const selectedPreset = canonicalId ? presets[canonicalId] : undefined;
  if (!canonicalId || !selectedPreset) {
    throw new Error(`Theme "${themeId}" not found.`);
  }

  doc.theme = doc.theme || {};
  // Semantic edits that disagree with the outgoing active preset never
  // rendered (the preset block wins in :root and in the Figma export);
  // applying a theme discards them, so name them in the result instead
  // of dropping them behind a success report.
  const overwrittenSemantic = findSemanticPresetDivergence(doc);
  doc.theme.activeThemeId = canonicalId;
  // Materialize the applied preset into the semantic layer: the SSOT
  // semantic values are what the manifest, instructions, and studio
  // read back, so leaving the previous theme's values there made the
  // semantic layer describe a theme that was no longer active (and a
  // later semantic edit indistinguishable from stale state).
  const presetTokens = selectedPreset.tokens || {};
  for (const [presetKey, semanticTrail] of PRESET_SEMANTIC_BINDINGS) {
    const presetNode = presetTokens[presetKey];
    const raw =
      presetNode && typeof presetNode.$value === 'string'
        ? presetNode.$value
        : presetKey === 'primary' && typeof selectedPreset.brandColor === 'string'
          ? selectedPreset.brandColor
          : undefined;
    if (!raw) continue;
    let leaf: any = doc.theme.semantic;
    for (const key of semanticTrail) leaf = leaf && typeof leaf === 'object' ? leaf[key] : undefined;
    if (leaf && typeof leaf === 'object' && typeof leaf.$value === 'string') {
      leaf.$value = raw;
    }
  }
  doc.updatedAt = new Date().toISOString();
  // Compile before writing so a compile failure leaves tokens.json and
  // the CSS bundle in their previous, consistent state.
  const css = compileTokensToCss(doc);
  fs.writeFileSync(tokenJsonPath, `${JSON.stringify(doc, null, 2)}\n`, 'utf-8');
  writeBundledCssAssets(cwd, css);

  // Applying a theme rewrites tokens.json + CSS, which the manifest hashes.
  // Resync manifest + AI instructions in the same step (as MCP apply_theme
  // and the studio gateway already do) so init -> theme --set -> check does
  // not fail on drift this command created. A bare tokens-only project has
  // no manifest yet; do not invent one here.
  let manifestRefreshed = false;
  let specErrors: AtomSpecError[] = [];
  if (fs.existsSync(path.join(cwd, ATOM_MANIFEST_REL_PATH))) {
    const loaded = loadProjectRegistry(cwd);
    const { registry } = loaded;
    // Regenerating the manifest/guides around an invalid component spec
    // lists a component that cannot build as usable; name it in the
    // result like CLI add / MCP install do instead of plain success.
    specErrors = loaded.specErrors;
    const { manifest } = writeAtomManifest(cwd, registry);
    refreshAiInstructions(
      manifest,
      (file) => {
        const abs = path.join(cwd, file);
        return fs.existsSync(abs) ? decodeAuthoredText(fs.readFileSync(abs)) : null;
      },
      (file, content) => fs.writeFileSync(path.join(cwd, file), content)
    );
    manifestRefreshed = true;
  }

  return { id: canonicalId, name: selectedPreset.name || canonicalId, mode: selectedPreset.mode || 'light', manifestRefreshed, overwrittenSemantic, specErrors };
}

function getFloatingInjectScript(port: number): string {
  return `(function(){
  if (window.__atomFloatingThemeLoaded) return;
  window.__atomFloatingThemeLoaded = true;
  var BASE = 'http://localhost:${port}';
  var wrap = document.createElement('div');
  wrap.style.cssText = 'position:fixed;bottom:20px;right:20px;z-index:2147483647;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;';
  var panel = document.createElement('div');
  panel.style.cssText = 'display:none;width:280px;max-height:360px;overflow-y:auto;margin-bottom:8px;padding:10px;border-radius:12px;background:var(--bg-primary,#141821);color:var(--text-primary,#f3f4f6);border:1px solid var(--border-strong,#262c3a);box-shadow:0 16px 40px rgba(0,0,0,.35);';
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.textContent = '🎨 Theme';
  btn.style.cssText = 'padding:8px 14px;border-radius:999px;border:1px solid var(--border-strong,#262c3a);background:var(--accent-primary,#3182f6);color:#fff;font-size:12px;font-weight:600;cursor:pointer;box-shadow:0 8px 20px rgba(0,0,0,.25);';
  btn.onclick = function(){ panel.style.display = panel.style.display === 'none' ? 'block' : 'none'; };
  wrap.appendChild(panel);
  wrap.appendChild(btn);
  document.body.appendChild(wrap);
  function applyCss(th){
    var r = document.documentElement;
    r.setAttribute('data-atom-theme', th.id);
    r.style.colorScheme = th.mode;
    if (th.brandColor) { r.style.setProperty('--accent-primary', th.brandColor); r.style.setProperty('--atom-color-primary', th.brandColor); }
    if (th.bgPrimary) { r.style.setProperty('--bg-primary', th.bgPrimary); r.style.setProperty('--atom-bg-primary', th.bgPrimary); }
    if (th.textPrimary) { r.style.setProperty('--text-primary', th.textPrimary); r.style.setProperty('--atom-text-primary', th.textPrimary); }
  }
  var status = document.createElement('div');
  status.style.cssText = 'display:none;padding:7px 9px;margin:2px 0;border-radius:8px;font-size:12px;';
  function showStatus(text, ok){
    status.textContent = text;
    status.style.display = 'block';
    status.style.background = ok ? 'rgba(34,197,94,.15)' : 'rgba(239,68,68,.15)';
  }
  fetch(BASE + '/api/themes').then(function(r){ return r.json(); }).then(function(data){
    var activeId = data.activeThemeId;
    var themes = data.themes || [];
    var cur = themes.find(function(t){ return t.id === activeId; });
    if (cur) btn.textContent = '🎨 ' + cur.name;
    panel.innerHTML = '';
    panel.appendChild(status);
    themes.forEach(function(th){
      var item = document.createElement('button');
      item.type = 'button';
      item.style.cssText = 'width:100%;display:flex;align-items:center;justify-content:space-between;padding:7px 9px;margin:2px 0;border-radius:8px;border:1px solid transparent;background:' + (th.id===activeId?'rgba(59,130,246,.15)':'transparent') + ';color:inherit;font-size:12px;cursor:pointer;text-align:left;';
      var nameSpan = document.createElement('span');
      nameSpan.textContent = th.name;
      var modeSpan = document.createElement('span');
      modeSpan.style.cssText = 'opacity:.7;font-size:11px';
      modeSpan.textContent = th.id===activeId ? '✓' : th.mode;
      item.appendChild(nameSpan);
      item.appendChild(modeSpan);
      item.onclick = function(){
        var prev = cur;
        var prevLabel = btn.textContent;
        applyCss(th);
        btn.textContent = '🎨 ' + th.name;
        fetch(BASE + '/api/theme', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ themeId: th.id }) })
          .then(function(r){ return r.json(); })
          .then(function(out){
            if (!out.success) throw new Error(out.error || 'failed');
            cur = th;
            var overwritten = Array.isArray(out.overwrittenSemantic) ? out.overwrittenSemantic : [];
            var specErrors = Array.isArray(out.specErrors) ? out.specErrors : [];
            showStatus('✓ ' + th.name + ' 저장 완료' + overwritten.map(function(entry){
              return ' ⚠ ' + entry.semanticPath + ' (' + entry.semanticValue + ') 편집은 활성 테마에 덮여 반영되지 않았고, 이번 적용으로 프리셋 값으로 되돌아갔습니다';
            }).join('') + specErrors.map(function(entry){
              return ' ⚠ 무효한 컴포넌트 스펙 ' + entry.file + ': ' + (entry.errors || []).join('; ');
            }).join(''), true);
          })
          .catch(function(err){
            // The repaint above was optimistic: if the save was rejected
            // (broken SSOT, blocked write, server down) roll it back so the
            // page never shows a theme that was not saved.
            if (prev) applyCss(prev);
            btn.textContent = prevLabel;
            showStatus('저장 실패: ' + (err && err.message ? err.message : err), false);
          });
      };
      panel.appendChild(item);
    });
  }).catch(function(){
    panel.innerHTML = '';
    panel.appendChild(status);
    showStatus('테마 목록을 불러오지 못했습니다. 플로팅 테마 서버가 실행 중인지 확인하세요.', false);
  });
})();`;
}

function getFloatingWidgetHtml(): string {
  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>AtomSystem Floating Theme Menu</title>
  <style>
    :root { color-scheme: light dark; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #0b0d12;
      color: #f3f4f6;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }
    .floating-panel {
      width: 100%;
      max-width: 420px;
      background: #141821;
      border: 1px solid #262c3a;
      border-radius: 16px;
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55);
      overflow: hidden;
    }
    .panel-header {
      padding: 16px 18px;
      border-bottom: 1px solid #262c3a;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .panel-title { font-size: 14px; font-weight: 700; display: flex; align-items: center; gap: 8px; }
    .panel-sub { font-size: 11px; color: #9ca3af; margin-top: 2px; }
    .badge {
      font-size: 11px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      padding: 3px 8px;
      border-radius: 999px;
      background: rgba(49, 130, 246, 0.16);
      color: #60a5fa;
      border: 1px solid rgba(49, 130, 246, 0.35);
    }
    .theme-list {
      padding: 12px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      max-height: 460px;
      overflow-y: auto;
    }
    .theme-item {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 11px 12px;
      border-radius: 10px;
      border: 1px solid #262c3a;
      background: #1a202c;
      color: inherit;
      cursor: pointer;
      text-align: left;
      transition: border-color 0.15s, background 0.15s, transform 0.1s;
    }
    .theme-item:hover { border-color: #4b5563; background: #202736; }
    .theme-item.active { border-color: #3b82f6; background: rgba(59, 130, 246, 0.14); }
    .theme-left { display: flex; align-items: center; gap: 10px; min-width: 0; }
    .swatch {
      width: 24px;
      height: 24px;
      border-radius: 8px;
      border: 1px solid rgba(255,255,255,0.2);
      flex-shrink: 0;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .swatch-dot { width: 10px; height: 10px; border-radius: 999px; }
    .theme-name { font-size: 13px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .theme-desc { font-size: 11px; color: #9ca3af; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 240px; }
    .theme-meta { font-size: 11px; color: #9ca3af; font-family: ui-monospace, monospace; flex-shrink: 0; }
    .panel-footer {
      padding: 10px 16px;
      border-top: 1px solid #262c3a;
      font-size: 11px;
      color: #9ca3af;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .status-ok { color: #34d399; font-weight: 600; }
  </style>
</head>
<body>
  <div class="floating-panel">
    <div class="panel-header">
      <div>
        <div class="panel-title">🎨 AtomSystem Theme Picker</div>
        <div class="panel-sub">선택 즉시 tokens/tokens.json &amp; css/atom-ui.css 전체 반영</div>
      </div>
      <span class="badge" id="active-badge">loading...</span>
    </div>
    <div class="theme-list" id="theme-list"></div>
    <div class="panel-footer">
      <span id="status-text">프로젝트와 무관하게 독립 실행 중</span>
      <span>Ctrl+C 로 종료</span>
    </div>
  </div>
  <script>
    async function loadThemes() {
      try {
        const res = await fetch('/api/themes');
        const data = await res.json();
        render(data.themes, data.activeThemeId);
      } catch (err) {
        document.getElementById('active-badge').textContent = '오류';
        document.getElementById('status-text').textContent = '테마 목록을 불러오지 못했습니다: ' + (err && err.message ? err.message : err);
      }
    }
    function render(themes, activeId) {
      document.getElementById('active-badge').textContent = activeId;
      const list = document.getElementById('theme-list');
      list.innerHTML = '';
      for (const th of themes) {
        const btn = document.createElement('button');
        btn.className = 'theme-item' + (th.id === activeId ? ' active' : '');
        const left = document.createElement('div');
        left.className = 'theme-left';
        const swatch = document.createElement('div');
        swatch.className = 'swatch';
        swatch.style.backgroundColor = th.bgPrimary || '';
        const dot = document.createElement('div');
        dot.className = 'swatch-dot';
        dot.style.backgroundColor = th.brandColor || '';
        swatch.appendChild(dot);
        const textWrap = document.createElement('div');
        const nameEl = document.createElement('div');
        nameEl.className = 'theme-name';
        nameEl.textContent = th.name;
        const descEl = document.createElement('div');
        descEl.className = 'theme-desc';
        descEl.textContent = th.description || th.id;
        textWrap.appendChild(nameEl);
        textWrap.appendChild(descEl);
        left.appendChild(swatch);
        left.appendChild(textWrap);
        const meta = document.createElement('span');
        meta.className = 'theme-meta';
        meta.textContent = th.id === activeId ? '✓ Active' : th.mode;
        btn.appendChild(left);
        btn.appendChild(meta);
        btn.onclick = async () => {
          const status = document.getElementById('status-text');
          status.textContent = '적용 중...';
          status.className = '';
          try {
            const r = await fetch('/api/theme', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ themeId: th.id }),
            });
            const out = await r.json();
            if (out.success) {
              const overwritten = Array.isArray(out.overwrittenSemantic) ? out.overwrittenSemantic : [];
              const specErrors = Array.isArray(out.specErrors) ? out.specErrors : [];
              status.textContent = '✓ ' + th.name + ' 적용 완료 (css/atom-ui.css 재컴파일됨)' + overwritten.map((entry) =>
                ' ⚠ ' + entry.semanticPath + ' (' + entry.semanticValue + ') 편집은 활성 테마에 덮여 반영되지 않았고, 이번 적용으로 프리셋 값으로 되돌아갔습니다'
              ).join('') + specErrors.map((entry) =>
                ' ⚠ 무효한 컴포넌트 스펙 ' + entry.file + ': ' + (entry.errors || []).join('; ')
              ).join('');
              status.className = 'status-ok';
              render(themes, th.id);
            } else {
              status.textContent = '오류: ' + (out.error || 'failed');
            }
          } catch (err) {
            status.textContent = '오류: ' + (err && err.message ? err.message : err);
          }
        };
        list.appendChild(btn);
      }
    }
    loadThemes();
  </script>
</body>
</html>`;
}

export function startFloatingThemeServer(options: FloatingThemeServerOptions = {}): http.Server {
  const port = options.port ?? 4010;
  const host = options.host ?? '127.0.0.1';
  const cwd = options.cwd ?? process.cwd();
  const tokenJsonPath = path.join(cwd, 'tokens', 'tokens.json');

  const server = http.createServer((req, res) => {
    const origin = req.headers.origin;
    const secFetchSite = req.headers['sec-fetch-site'];
    if (origin) {
      if (!LOCAL_ORIGIN_RE.test(origin)) {
        res.writeHead(403, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ success: false, error: 'Forbidden: Localhost origins only.' }));
        return;
      }
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
    } else if (secFetchSite === 'cross-site') {
      res.writeHead(403, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ success: false, error: 'Forbidden: Cross-site access denied.' }));
      return;
    }

    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    const url = new URL(req.url || '/', `http://localhost:${port}`);

    if (req.method === 'GET' && url.pathname === '/floating.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8', 'Cache-Control': 'no-cache' });
      res.end(getFloatingInjectScript(port));
      return;
    }

    if (req.method === 'GET' && url.pathname === '/api/themes') {
      try {
        const data = readThemesFromTokens(tokenJsonPath);
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify(data));
      } catch (err: any) {
        res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: err.message }));
      }
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/theme') {
      let body = '';
      let bytes = 0;
      req.on('data', (chunk: Buffer | string) => {
        bytes += typeof chunk === 'string' ? Buffer.byteLength(chunk) : chunk.length;
        if (bytes > MAX_BODY_BYTES) {
          req.destroy();
          return;
        }
        body += chunk;
      });
      req.on('end', () => {
        try {
          const parsed = parseJsonStrict(body || '{}') as any;
          const result = applyThemeById(cwd, parsed.themeId);
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ success: true, ...result }));
        } catch (err: any) {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ success: false, error: err.message }));
        }
      });
      return;
    }

    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
    res.end(getFloatingWidgetHtml());
  });

  listenLocalServer(server, {
    port,
    host,
    label: '플로팅 테마 메뉴',
    retryCommand: 'theme',
    onListening: () => {
    const url = `http://localhost:${port}`;
    console.log(`\n🎨 AtomSystem Floating Theme Menu running at:`);
    console.log(`   👉 ${url} (bound to ${host})\n`);
    console.log(`   Tokens file : ${path.relative(cwd, tokenJsonPath)}`);
    console.log(`   Target CSS  : css/atom-ui.css`);
    console.log(`\nPress Ctrl+C to stop the floating theme menu.\n`);
    if (options.openBrowser !== false) {
      openUrlInBrowser(url);
    }
    },
  });

  return server;
}
