import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { batchProgressPercent, formatBatchProgressLine } from '../packages/figma-plugin/src/batchSync';
import { formatDriftReportLines, summarizeSlotDrift, type DriftReport } from '../packages/figma-plugin/src/driftReport';

const ui = readFileSync('packages/figma-plugin/src/ui.html', 'utf8');
const code = readFileSync('packages/figma-plugin/src/code.ts', 'utf8');

describe('batch sync progress', () => {
  it('formats percent and line, clamping edges', () => {
    expect(batchProgressPercent(0, 0)).toBe(100);
    expect(batchProgressPercent(1, 4)).toBe(25);
    expect(batchProgressPercent(9, 4)).toBe(100);
    expect(formatBatchProgressLine(3, 12)).toBe('⏳ 일괄 동기화 진행 중: 3/12 (25%)');
  });
  it('pins UI strings and message wiring', () => {
    for (const s of ['batchSyncProgress', 'batchSyncProgressBar', 'BATCH_SYNC_PROGRESS', '✅ 일괄 동기화 완료']) {
      expect(ui).toContain(s);
    }
    expect(code).toContain("type: 'BATCH_SYNC_PROGRESS'");
    expect(code).toContain('formatBatchProgressLine(done, total)');
  });
});

describe('drift slot status display', () => {
  const report = (evidence: string[]): DriftReport => ({
    manifestContentHash: 'x',
    clean: false,
    counts: { 'in-sync': 0, 'code-changed': 1, 'figma-renamed': 0, 'figma-missing': 0, 'removed-from-manifest': 0, 'never-synced': 0, 'unknown-stamp': 0 },
    entries: [{ kind: 'component', id: 'card', status: 'code-changed', figmaNodeId: '1', figmaName: 'AtomSystem / Card', expectedName: 'AtomSystem / Card', evidence, suggestedAction: 're-sync-from-code' }],
  });
  it('summarizes missing slot hosts', () => {
    const r = report(['slot host frame(s) missing in Figma: slot:default; re-sync creates them']);
    expect(summarizeSlotDrift(r).missingHostComponentIds).toEqual(['card']);
    expect(formatDriftReportLines(r).join('\n')).toContain('🧩 slot host 누락 1개: card');
  });
  it('reports no missing hosts', () => {
    expect(summarizeSlotDrift(report(['fingerprint differs'])).line).toContain('누락 없음');
  });
});
