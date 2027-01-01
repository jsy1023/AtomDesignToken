// Filesystem walker for the Anti-AI-Slop audit: feeds project source
// files into the pure rule core (slopAudit.ts). Installed
// components/ui sources and generated token CSS are exempt — they are
// the design system itself, not screens built with it (same exemption
// the refactor/analyze scans apply). Node-only; keep out of browser
// bundles.
import fs from 'fs';
import path from 'path';
import { auditSlopSource, type SlopFinding } from './slopAudit';
import { isNonProductionScanPath } from './nonProductionSource';
import { decodeAuthoredText } from '../../packages/figma-plugin/src/strictJson';

// Same source surface analyze/refactor scan: a narrower set let
// slop in .scss/.less/.svelte/.astro/.mts screens pass the gate
// without ever being opened.
const SCAN_EXTENSIONS = new Set([
  '.tsx', '.jsx', '.ts', '.js', '.mts', '.cts', '.mjs', '.cjs',
  '.css', '.scss', '.sass', '.less', '.vue', '.svelte', '.astro', '.html',
]);
const IGNORE_DIRS = new Set(['node_modules', '.next', '.git', 'dist', 'build', 'coverage', '.gemini']);
const IGNORE_FILES = new Set(['atom-ui.css', 'tokens.css']);

export interface SlopScanResult {
  scannedFiles: number;
  findings: SlopFinding[];
  errors: number;
  warnings: number;
}

function isInstalledUiSource(relPath: string): boolean {
  const parts = relPath.split(path.sep);
  return parts.some((part, i) => part === 'components' && parts[i + 1] === 'ui');
}

function collectFiles(root: string, target: string, out: string[], scanRoot: string = target): void {
  const stat = fs.statSync(target);
  if (stat.isFile()) {
    if (SCAN_EXTENSIONS.has(path.extname(target).toLowerCase()) && !IGNORE_FILES.has(path.basename(target))) out.push(target);
    return;
  }
  for (const entry of fs.readdirSync(target, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!IGNORE_DIRS.has(entry.name)) collectFiles(root, path.join(target, entry.name), out, scanRoot);
    } else if (entry.isFile()) {
      const full = path.join(target, entry.name);
      if (!SCAN_EXTENSIONS.has(path.extname(entry.name).toLowerCase()) || IGNORE_FILES.has(entry.name)) continue;
      if (isInstalledUiSource(path.relative(root, full))) continue;
      // Tests/fixtures/vendor/minified files never ship as screens;
      // failing the gate on them blocks landing for non-production
      // code. Relative to the named target, so an explicit `tests`
      // target is still audited as requested.
      if (isNonProductionScanPath(path.relative(scanRoot, full))) continue;
      out.push(full);
    }
  }
}

/** Audit the given files/directories (paths relative to `root` in findings). */
export function scanSlopTargets(root: string, targets: string[]): SlopScanResult {
  const collected: string[] = [];
  for (const target of targets) collectFiles(root, path.resolve(root, target), collected);
  // Duplicate or overlapping targets (`app app`, `app app/page.tsx`)
  // name the same file more than once; audit it once so findings and
  // the scanned count match the project on disk.
  const seen = new Set<string>();
  const files = collected.filter((file) => {
    let key = path.resolve(file);
    try { key = fs.realpathSync(file); } catch { /* keep resolved path */ }
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const findings: SlopFinding[] = [];
  for (const file of files.sort()) {
    const rel = path.relative(root, file) || path.basename(file);
    findings.push(...auditSlopSource({ file: rel, content: decodeAuthoredText(fs.readFileSync(file)) }));
  }
  return {
    scannedFiles: files.length,
    findings,
    errors: findings.filter((f) => f.severity === 'error').length,
    warnings: findings.filter((f) => f.severity === 'warning').length,
  };
}
