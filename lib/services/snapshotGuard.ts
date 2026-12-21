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
  // 234,483B after 1220 Task 4 embedded the landing-editorial template plan
  // (13 templates; 224,185B at landing-devtool); 255,403B after stack became
  // the 52nd registered component — reviewed growth, not duplication.
  { path: 'atom.manifest.json', maxBytes: 265_000 },
  // Instruction files list every template; 13 templates after 1220 Task 4
  // (CLAUDE.md 32,124B) — reviewed growth, not duplication.
  { path: 'AGENTS.md', maxBytes: 42_000 },
  { path: 'CLAUDE.md', maxBytes: 34_000 },
  { path: '.cursorrules', maxBytes: 34_000 },
  { path: 'GEMINI.md', maxBytes: 40_000 },
  // 114,104B after 1220 Task 4 added the landing-editorial template
  // (13 templates; 101,600B at landing-devtool) — reviewed growth, not duplication.
  { path: 'docs/template-gallery.md', maxBytes: 125_000 },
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
