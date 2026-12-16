import { describe, expect, it } from 'vitest';
import {
  planBatchSync,
  runBatchSync,
  summarizeBatchResults,
} from '../packages/figma-plugin/src/batchSync';

const items = (...ids: string[]) => ids.map((componentId) => ({ componentId }));

describe('figma batch sync core', () => {
  it('chunks into batches, dedupes, and skips completed ids for resume', () => {
    const plan = planBatchSync(items('a', 'b', 'c', 'd', 'e', 'a'), {
      batchSize: 2,
      completedIds: ['b'],
    });
    expect(plan.totalItems).toBe(5);
    expect(plan.skippedIds).toEqual(['b']);
    expect(plan.batches.map((batch) => batch.map((i) => i.componentId))).toEqual([
      ['a', 'c'],
      ['d', 'e'],
    ]);
  });

  it('defaults batch size and clamps invalid sizes', () => {
    expect(planBatchSync(items('a')).batchSize).toBe(8);
    expect(planBatchSync(items('a', 'b'), { batchSize: 0 }).batches).toHaveLength(2);
  });

  it('isolates failures: later items still run, summary supports resume', async () => {
    const progress: [number, number][] = [];
    const plan = planBatchSync(items('a', 'bad', 'c'), { batchSize: 2 });
    const summary = await runBatchSync(
      plan,
      async (item) => {
        if (item.componentId === 'bad') throw new Error('scene broken');
        return item.componentId === 'a' ? 'created' : 'unchanged';
      },
      (done, total) => progress.push([done, total]),
    );
    expect(summary.counts).toEqual({ created: 1, updated: 0, unchanged: 1, failed: 1 });
    expect(summary.failures).toEqual([{ componentId: 'bad', error: 'scene broken' }]);
    expect(summary.completedIds).toEqual(['a', 'c']);
    expect(summary.complete).toBe(false);
    expect(progress).toEqual([
      [2, 3],
      [3, 3],
    ]);
    // Resume run with completedIds only retries the failure.
    const retry = planBatchSync(items('a', 'bad', 'c'), { completedIds: summary.completedIds });
    expect(retry.batches.flat().map((i) => i.componentId)).toEqual(['bad']);
  });

  it('summarize marks all-success complete', () => {
    const summary = summarizeBatchResults([
      { componentId: 'a', status: 'updated' },
      { componentId: 'b', status: 'created' },
    ]);
    expect(summary.complete).toBe(true);
    expect(summary.completedIds).toEqual(['a', 'b']);
  });
});
