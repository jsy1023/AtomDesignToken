import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { batchProgressPercent, formatBatchProgressLine } from '../packages/figma-plugin/src/batchSync';
import { formatDriftReportLines, summarizeSlotDrift, type DriftReport } from '../packages/figma-plugin/src/driftReport';

const ui = readFileSync('packages/figma-plugin/src/ui.html', 'utf8');
const code = readFileSync('packages/figma-plugin/src/code.ts', 'utf8');
const manualGuide = readFileSync('docs/figma-manual-verification.md', 'utf8');
const pluginReadme = readFileSync('packages/figma-plugin/README.md', 'utf8');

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

describe('manual Figma verification guide', () => {
  it('covers the real-Figma-only checks and is linked from the plugin README', () => {
    for (const s of [
      'Variables 최초 동기화와 재동기화',
      '인스턴스, 토큰 값 변경',
      'slot host 생성',
      'Composition Plan 검증과 조립',
      '잘못된 Plan의 원자적 거부',
      'Drift 검사는 읽기 전용',
      '일괄 동기화 진행률과 실패 격리',
    ]) {
      expect(manualGuide).toContain(s);
    }
    expect(pluginReadme).toContain('docs/figma-manual-verification.md');
    expect(ui).toContain('선택한 컴포넌트 일괄 생성');
    expect(ui).not.toContain('전체 34개 컴포넌트');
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

describe('studio connection target', () => {
  it('defaults to the Local Studio port 4000 and shows port + project', () => {
    expect(ui).toContain("let studioBaseUrl = 'http://localhost:4000';");
    expect(ui).not.toContain("let studioBaseUrl = 'http://localhost:3000';");
    expect(ui).toContain('id="studioPortSelect"');
    expect(ui).toContain('id="connTarget"');
    expect(ui).toContain('regData.project');
    expect(ui).toContain('연결 대상: localhost:4000');
  });
});
