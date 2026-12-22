// Component bundle-size report: source + gzip bytes per registered
// component, so size regressions are visible before they ship.
// Pure over file contents; CLI reads the files.

import { gzipSync } from 'node:zlib';

export interface BundleEntry {
  id: string;
  path: string;
  bytes: number;
  gzipBytes: number;
}

export interface BundleReport {
  entries: BundleEntry[];
  /** Distinct source files behind the entries (several ids can share one). */
  fileCount: number;
  totalBytes: number;
  totalGzipBytes: number;
  largest: BundleEntry | null;
}

export function measureBundle(files: Array<{ id: string; path: string; source: string }>): BundleReport {
  const entries = files
    .map((f) => ({
      id: f.id,
      path: f.path,
      bytes: Buffer.byteLength(f.source, 'utf-8'),
      gzipBytes: gzipSync(Buffer.from(f.source, 'utf-8')).length,
    }))
    .sort((a, b) => b.gzipBytes - a.gzipBytes);
  // Several component ids install the same source file (heading/text/eyebrow
  // -> Typography.tsx, layout/section/split/grid/stack -> Layout.tsx).
  // Entries stay per component for attribution, but the totals are what
  // actually ships, so each distinct file counts once; otherwise the
  // --budget gate fails on bytes that are only shipped once.
  const uniqueFiles = entries.filter(
    (e, i, all) => all.findIndex((o) => o.path === e.path) === i,
  );
  return {
    entries,
    fileCount: uniqueFiles.length,
    totalBytes: uniqueFiles.reduce((n, e) => n + e.bytes, 0),
    totalGzipBytes: uniqueFiles.reduce((n, e) => n + e.gzipBytes, 0),
    largest: entries[0] ?? null,
  };
}

const kb = (n: number) => `${(n / 1024).toFixed(1)}KB`;

export function formatBundleLines(report: BundleReport): string[] {
  const lines = [
    `📦 컴포넌트 번들 크기 · ${report.entries.length}개 컴포넌트 · 파일 ${report.fileCount}개 · 원본 ${kb(report.totalBytes)} · gzip ${kb(report.totalGzipBytes)}`,
  ];
  for (const e of report.entries) {
    lines.push(`  ${e.id}: ${kb(e.bytes)} (gzip ${kb(e.gzipBytes)})`);
  }
  return lines;
}
