/**
 * Batch sync planning for Figma component import.
 *
 * Syncing every registered component at once is one long adapter loop;
 * a single bad scene used to abort the whole import with no record of
 * what already landed. This pure core chunks the work into batches,
 * skips ids a previous (interrupted) run already completed so a retry
 * resumes instead of redoing, and aggregates per-item results into a
 * summary where failures are isolated and reported, never fatal to
 * the remaining items. No Figma API here; the adapter executes items.
 */

export interface BatchSyncItem {
  componentId: string;
}

export interface BatchSyncPlan<T extends BatchSyncItem> {
  /** Batches to execute, in order. Empty when everything is done. */
  batches: T[][];
  /** Items skipped because a previous run completed them. */
  skippedIds: string[];
  totalItems: number;
  batchSize: number;
}

export const DEFAULT_BATCH_SIZE = 8;

export function planBatchSync<T extends BatchSyncItem>(
  items: T[],
  options: { batchSize?: number; completedIds?: Iterable<string> } = {},
): BatchSyncPlan<T> {
  const batchSize = Math.max(1, Math.floor(options.batchSize ?? DEFAULT_BATCH_SIZE));
  const completed = new Set(options.completedIds ?? []);
  const skippedIds: string[] = [];
  const seen = new Set<string>();
  const pending: T[] = [];
  for (const item of items) {
    // Duplicate ids in one payload: first wins, later ones are noise.
    if (seen.has(item.componentId)) continue;
    seen.add(item.componentId);
    if (completed.has(item.componentId)) {
      skippedIds.push(item.componentId);
    } else {
      pending.push(item);
    }
  }
  const batches: T[][] = [];
  for (let i = 0; i < pending.length; i += batchSize) {
    batches.push(pending.slice(i, i + batchSize));
  }
  return { batches, skippedIds, totalItems: seen.size, batchSize };
}

export type BatchItemStatus = 'created' | 'updated' | 'unchanged' | 'failed';

export interface BatchItemResult {
  componentId: string;
  status: BatchItemStatus;
  error?: string;
}

export interface BatchSyncSummary {
  counts: Record<BatchItemStatus, number>;
  failures: { componentId: string; error: string }[];
  /** Ids safe to pass as completedIds on a resume run. */
  completedIds: string[];
  /** True when every planned item finished without failure. */
  complete: boolean;
}

export function summarizeBatchResults(results: BatchItemResult[]): BatchSyncSummary {
  const counts: Record<BatchItemStatus, number> = {
    created: 0,
    updated: 0,
    unchanged: 0,
    failed: 0,
  };
  const failures: { componentId: string; error: string }[] = [];
  const completedIds: string[] = [];
  for (const result of results) {
    counts[result.status]++;
    if (result.status === 'failed') {
      failures.push({ componentId: result.componentId, error: result.error ?? 'unknown error' });
    } else {
      completedIds.push(result.componentId);
    }
  }
  return { counts, failures, completedIds, complete: failures.length === 0 };
}

/**
 * Execute a batch plan with an async per-item handler. A handler throw
 * marks only that item failed; later batches still run. `onProgress`
 * fires after each batch with (done, total) item counts.
 */
export async function runBatchSync<T extends BatchSyncItem>(
  plan: BatchSyncPlan<T>,
  handler: (item: T) => Promise<BatchItemStatus>,
  onProgress?: (done: number, total: number) => void,
): Promise<BatchSyncSummary> {
  const results: BatchItemResult[] = [];
  const total = plan.batches.reduce((sum, batch) => sum + batch.length, 0);
  let done = 0;
  for (const batch of plan.batches) {
    for (const item of batch) {
      try {
        results.push({ componentId: item.componentId, status: await handler(item) });
      } catch (error) {
        results.push({
          componentId: item.componentId,
          status: 'failed',
          error: error instanceof Error ? error.message : String(error),
        });
      }
      done++;
    }
    onProgress?.(done, total);
  }
  return summarizeBatchResults(results);
}

/** Percent complete for a batch run; 100 when there is nothing to do. */
export function batchProgressPercent(done: number, total: number): number {
  if (total <= 0) return 100;
  return Math.min(100, Math.max(0, Math.round((done / total) * 100)));
}

/** One-line progress label the plugin UI shows while a batch sync runs. */
export function formatBatchProgressLine(done: number, total: number): string {
  return `⏳ 일괄 동기화 진행 중: ${done}/${total} (${batchProgressPercent(done, total)}%)`;
}
