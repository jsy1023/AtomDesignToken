/**
 * Size budgets for generated snapshot files (manifest, AI instructions,
 * generated docs). A sudden jump usually means duplicated content or a
 * generator regression; CI fails so the drift is reviewed, not merged blind.
 * Budgets are generous headroom over current sizes, not targets.
 */
export interface SnapshotBudget {
  path: string;
  maxBytes: number;
}

export const SNAPSHOT_BUDGETS: SnapshotBudget[] = [
  // 170,174B after 1219 Task 6-4 attributed CSS/source token refs into
  // component tokenRefs (158,325B before) — reviewed growth, not duplication.
  { path: 'atom.manifest.json', maxBytes: 185_000 },
  { path: 'AGENTS.md', maxBytes: 40_000 },
  { path: 'CLAUDE.md', maxBytes: 32_000 },
  { path: '.cursorrules', maxBytes: 32_000 },
  { path: 'GEMINI.md', maxBytes: 40_000 },
  { path: 'docs/template-gallery.md', maxBytes: 68_000 },
  { path: 'docs/component-registry.md', maxBytes: 16_000 },
];

export interface SnapshotResult extends SnapshotBudget {
  bytes: number | null;
  ok: boolean;
}

export function checkSnapshots(
  sizes: Record<string, number | null>,
  budgets: SnapshotBudget[] = SNAPSHOT_BUDGETS,
): { ok: boolean; results: SnapshotResult[] } {
  const results = budgets.map((b) => {
    const bytes = sizes[b.path] ?? null;
    return { ...b, bytes, ok: bytes !== null && bytes <= b.maxBytes };
  });
  return { ok: results.every((r) => r.ok), results };
}

export function formatSnapshotLines(results: SnapshotResult[]): string[] {
  return results.map((r) =>
    r.bytes === null
      ? `❌ ${r.path} — 파일 없음 (예산 ${r.maxBytes}B)`
      : `${r.ok ? '✅' : '❌'} ${r.path} — ${r.bytes}B / ${r.maxBytes}B (${Math.round((r.bytes / r.maxBytes) * 100)}%)`,
  );
}
