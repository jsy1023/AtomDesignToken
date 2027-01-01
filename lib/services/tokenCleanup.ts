// Unused-token cleanup report.
//
// `tokens --audit` only sees manifest bindings (component tokenRefs +
// template tokenRefs), so tokens used directly in CSS/source look
// unused. Deleting on that basis would break real usage. This report
// cross-checks source text for `var(--atom-...)` references and
// classifies every manifest token before anyone considers removal:
//
// - bound:            component/template binding in the manifest
// - source-used:      not bound, but referenced in scanned source
// - palette-foundation: unused foundation-tier scale step (palette
//                     colors, spacing, radius, type, breakpoint,
//                     motion...). Scales are consumer API surface:
//                     deleting an unreferenced step (breakpoint-xl,
//                     ease-exit) breaks the documented scale, so they
//                     are kept like palette steps for theme derivation
//                     and direct consumer use.
// - truly-unused:     no binding, no source reference, not foundation
//                     (semantic/component tokens only)
//
// Nothing is deleted; truly-unused is a review list for a human.

import fs from 'fs';
import path from 'path';
import type { AtomManifest } from './atomManifest';
import { auditTokenUsage } from './tokenAudit';
import { decodeAuthoredText } from '../../packages/figma-plugin/src/strictJson';

export type TokenCleanupClass = 'bound' | 'source-used' | 'palette-foundation' | 'truly-unused';

export interface TokenCleanupEntry {
  token: string;
  family: string;
  classification: TokenCleanupClass;
  /** Source files referencing the token (source-used only). */
  referencedIn: string[];
  recommendation: 'keep' | 'keep-foundation' | 'review-remove';
}

export interface TokenCleanupReport {
  totalTokens: number;
  counts: Record<TokenCleanupClass, number>;
  entries: TokenCleanupEntry[];
  trulyUnused: string[];
  /** family -> truly-unused tokens */
  trulyUnusedByFamily: Record<string, string[]>;
}

/**
 * Token families from the SSOT palette tier (tokens.json `palette.*`:
 * color, spacing, radius, shadow, typography, layout, breakpoint,
 * motion). Their variable names do not all carry a `palette-` prefix,
 * but every step is part of a published scale. Semantic families
 * (color/bg/text/border) are deliberately absent: an unreferenced
 * semantic token is a real removal candidate.
 */
export const FOUNDATION_TOKEN_FAMILIES = new Set([
  'palette', 'space', 'radius', 'shadow', 'typography', 'font',
  'container', 'layout', 'breakpoint', 'duration', 'ease',
]);

export function tokenFamily(token: string): string {
  // --atom-color-primary -> color, --atom-palette-blue-500 -> palette
  const parts = token.replace(/^--atom-/, '').split('-');
  return parts[0] ?? 'unknown';
}

/** Extract `--atom-*` ids referenced via var() in a source text. */
export function extractTokenReferences(text: string): string[] {
  const refs = new Set<string>();
  for (const match of text.matchAll(/var\(\s*(--atom-[a-z0-9-]+)/g)) refs.add(match[1]);
  return [...refs];
}

/**
 * Source scanned for var(--atom-*) references, plus the shipped
 * css/atom-ui.css bundle. The bundle defines every token, but a
 * definition is not a var() reference to itself: its class rules and
 * alias declarations are real shipped usage (a minimal consumer has
 * no css/base and few installed components, yet .atom-switch-thumb
 * already renders with var(--atom-color-white) before switch is
 * added). Excluding it reported such tokens truly-unused, and
 * deleting one left the class variable undefined while check passed.
 * A token nothing references stays truly-unused. Copies of the
 * bundle elsewhere (root atom-ui.css, css/tokens.css) still do not
 * count. Shared by the CLI and the docs sync test so
 * docs/token-cleanup.md cannot drift from the report it claims to be.
 */
// Same source surface analyze/refactor/slop scan: a narrower set here
// (.scss/.less/Svelte/Astro/.mts screens, root index.html) reported
// tokens referenced only there as truly-unused removal candidates.
const SOURCE_EXTENSIONS = new Set([
  '.tsx', '.jsx', '.ts', '.js', '.mts', '.cts', '.mjs', '.cjs',
  '.css', '.scss', '.sass', '.less', '.vue', '.svelte', '.astro', '.html',
]);
// Generated bundles define/reference every token internally; counting
// them would rescue genuinely unused tokens wherever they are copied.
const GENERATED_BUNDLES = new Set(['atom-ui.css', 'tokens.css']);

export function collectTokenCleanupSources(root: string): Array<{ path: string; text: string }> {
  const sources: Array<{ path: string; text: string }> = [];
  const isSourceFile = (name: string) =>
    SOURCE_EXTENSIONS.has(path.extname(name).toLowerCase()) && !GENERATED_BUNDLES.has(name.toLowerCase());
  const readSource = (full: string) => {
    try {
      sources.push({ path: path.relative(root, full), text: decodeAuthoredText(fs.readFileSync(full)) });
    } catch { /* unreadable entry: skip, never crash the report */ }
  };
  // Dirent type checks are false for symlinks: a shared source tree linked
  // into components/ was silently skipped, so tokens used only there were
  // reported truly-unused (removal candidates), and a broken *.css link
  // crashed the read. Resolve with statSync, visit each real directory
  // once (cycle/duplicate-link safe), and skip unreadable entries.
  const visited = new Set<string>();
  const walk = (dir: string) => {
    let real: string;
    try { real = fs.realpathSync(dir); } catch { return; }
    if (visited.has(real)) return;
    visited.add(real);
    let entries: fs.Dirent[] = [];
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      let stat: fs.Stats;
      try { stat = fs.statSync(full); } catch { continue; }
      if (stat.isDirectory()) walk(full);
      else if (stat.isFile() && isSourceFile(entry.name)) readSource(full);
    }
  };
  // Same source surface the slop/refactor scans cover: a consumer on
  // the pages router, a styles/ folder, or .jsx/.vue files references
  // tokens just as really as app/*.tsx does, and missing those trees
  // reported live tokens as truly-unused removal candidates.
  for (const dir of ['css/base', 'components', 'app', 'pages', 'styles', 'lib', 'src']) walk(path.join(root, dir));
  // The shipped bundle at its canonical path only (see header): its
  // class/alias var() references are usage even for components not
  // yet installed in this project.
  const bundle = path.join(root, 'css', 'atom-ui.css');
  try {
    if (fs.statSync(bundle).isFile()) readSource(bundle);
  } catch { /* no bundle installed: hand-written sources only */ }
  // Root-level authored files sit outside every tree above: a Vite
  // index.html inline <style> or a root theme file referencing a token
  // was invisible, so the token read as a removal candidate. Files
  // only, never other root dirs.
  let rootEntries: fs.Dirent[] = [];
  try { rootEntries = fs.readdirSync(root, { withFileTypes: true }); } catch { /* unreadable root: trees above already reported */ }
  for (const entry of rootEntries) {
    if (!isSourceFile(entry.name)) continue;
    const full = path.join(root, entry.name);
    let stat: fs.Stats;
    try { stat = fs.statSync(full); } catch { continue; }
    if (stat.isFile()) readSource(full);
  }
  return sources;
}

export function buildTokenCleanupReport(
  manifest: AtomManifest,
  sources: Array<{ path: string; text: string }>
): TokenCleanupReport {
  const audit = auditTokenUsage(manifest);
  const bound = new Set(audit.usedTokens);

  const referencedIn = new Map<string, string[]>();
  for (const source of sources) {
    for (const ref of extractTokenReferences(source.text)) {
      const files = referencedIn.get(ref) ?? [];
      if (!files.includes(source.path)) files.push(source.path);
      referencedIn.set(ref, files);
    }
  }

  const entries: TokenCleanupEntry[] = manifest.tokens.ids.map((token) => {
    const family = tokenFamily(token);
    const refs = referencedIn.get(token) ?? [];
    let classification: TokenCleanupClass;
    if (bound.has(token)) classification = 'bound';
    else if (refs.length > 0) classification = 'source-used';
    else if (FOUNDATION_TOKEN_FAMILIES.has(family)) classification = 'palette-foundation';
    else classification = 'truly-unused';
    return {
      token,
      family,
      classification,
      referencedIn: classification === 'source-used' ? refs.sort() : [],
      recommendation:
        classification === 'truly-unused'
          ? 'review-remove'
          : classification === 'palette-foundation'
            ? 'keep-foundation'
            : 'keep',
    };
  });

  const counts: Record<TokenCleanupClass, number> = {
    bound: 0, 'source-used': 0, 'palette-foundation': 0, 'truly-unused': 0,
  };
  const trulyUnusedByFamily: Record<string, string[]> = {};
  for (const entry of entries) {
    counts[entry.classification] += 1;
    if (entry.classification === 'truly-unused') {
      (trulyUnusedByFamily[entry.family] ??= []).push(entry.token);
    }
  }

  return {
    totalTokens: entries.length,
    counts,
    entries,
    trulyUnused: entries.filter((e) => e.classification === 'truly-unused').map((e) => e.token),
    trulyUnusedByFamily,
  };
}

export function formatTokenCleanupLines(report: TokenCleanupReport): string[] {
  const c = report.counts;
  const lines = [
    `🧹 토큰 정리 리포트 · 전체 ${report.totalTokens}개`,
    `  바인딩 사용 ${c.bound} · 소스 참조 ${c['source-used']} · 팔레트·스케일 기반(유지) ${c['palette-foundation']} · 진짜 미사용 ${c['truly-unused']}`,
  ];
  if (report.trulyUnused.length > 0) {
    lines.push('진짜 미사용 (삭제 전 검토 대상, 자동 삭제 안 함):');
    for (const [family, tokens] of Object.entries(report.trulyUnusedByFamily).sort()) {
      lines.push(`  [${family}] ${tokens.join(', ')}`);
    }
  } else {
    lines.push('진짜 미사용 토큰 없음');
  }
  return lines;
}

export function renderTokenCleanupMarkdown(report: TokenCleanupReport): string {
  const c = report.counts;
  const lines = [
    '# 미사용 토큰 정리 리포트',
    '',
    '`atomsystem tokens --cleanup`으로 생성. manifest 바인딩만이 아니라',
    '소스(css/base, components, app, pages, styles, lib, src)와 배포 번들 css/atom-ui.css의 `var(--atom-*)` 참조까지',
    '교차 확인한 결과다. 자동 삭제는 하지 않는다.',
    '',
    `- 전체: ${report.totalTokens}개`,
    `- 바인딩 사용: ${c.bound}개`,
    `- 소스 참조 (바인딩 없음): ${c['source-used']}개`,
    `- 팔레트·스케일 기반 단계 (테마 파생·소비자 직접 사용용 유지): ${c['palette-foundation']}개`,
    `- 진짜 미사용 (검토 대상): ${c['truly-unused']}개`,
    '',
    '## 진짜 미사용 토큰',
    '',
  ];
  if (report.trulyUnused.length === 0) {
    lines.push('없음.', '');
  } else {
    for (const [family, tokens] of Object.entries(report.trulyUnusedByFamily).sort()) {
      lines.push(`### ${family} (${tokens.length})`, '');
      for (const token of tokens) lines.push(`- \`${token}\``);
      lines.push('');
    }
    lines.push(
      '삭제하려면: SSOT(tokens/tokens.json)에서 제거 후 manifest 재생성,',
      '`tokens --rename` 영향 분석으로 참조 0을 먼저 확인할 것.',
      ''
    );
  }
  const sourceUsed = report.entries.filter((e) => e.classification === 'source-used');
  if (sourceUsed.length > 0) {
    lines.push('## 소스에서만 참조되는 토큰 (바인딩 추가 후보)', '');
    for (const e of sourceUsed) {
      lines.push(`- \`${e.token}\` — ${e.referencedIn.slice(0, 3).join(', ')}${e.referencedIn.length > 3 ? ` 외 ${e.referencedIn.length - 3}곳` : ''}`);
    }
    lines.push('');
  }
  return lines.join('\n');
}
