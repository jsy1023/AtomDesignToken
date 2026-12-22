import fs from 'fs';
import { runCli } from './helpers/runCli';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import {
  appendJudgment,
  formatJudgmentLines,
  parseJudgments,
  readJudgmentLog,
  summarizeJudgments,
  type Judgment,
} from '../lib/services/judgmentFeedback';
import { callMcpTool } from '../src/mcp/tools';

const REPO = path.resolve(__dirname, '..');

const SAMPLE: Judgment[] = [
  { subject: 'mobile-list v1', decision: 'reject', reasons: ['spacing-too-tight'], components: ['card'], tokens: ['--atom-space-2'] },
  { subject: 'mobile-list v2', decision: 'reject', reasons: ['spacing-too-tight'], components: ['card'], tokens: ['--atom-space-2'] },
  { subject: 'login v1', decision: 'approve', components: ['card', 'button'] },
  { subject: 'dashboard v1', decision: 'approve', errorCodes: ['unknown-slot'] },
  { subject: 'dashboard v2', decision: 'approve', errorCodes: ['unknown-slot'] },
];

describe('judgment feedback loop', () => {
  it('aggregates decisions and repeated rejection signals into proposals', () => {
    const report = summarizeJudgments(SAMPLE);
    expect(report.total).toBe(5);
    expect(report.approved).toBe(3);
    expect(report.rejected).toBe(2);
    expect(report.rejectionReasons[0]).toEqual({ reason: 'spacing-too-tight', count: 2 });
    const kinds = report.proposals.map((p) => `${p.kind}:${p.target}`);
    expect(kinds).toContain('rule:spacing-too-tight');
    expect(kinds).toContain('token:--atom-space-2');
    // Approved despite the same validation error twice -> relax-rule proposal.
    expect(kinds).toContain('validation:unknown-slot');
    // card: 2 rejected vs 1 approved -> component proposal.
    expect(kinds).toContain('component:card');
    expect(formatJudgmentLines(report).join('\n')).toContain('규칙 개선 제안');
  });

  it('one-off taste below threshold produces no proposals', () => {
    const report = summarizeJudgments([
      { subject: 'a', decision: 'reject', reasons: ['color'] },
      { subject: 'b', decision: 'approve' },
    ]);
    expect(report.proposals).toEqual([]);
  });

  it('parseJudgments validates untrusted input', () => {
    const { judgments, errors } = parseJudgments([
      { subject: 'x', decision: 'approve', reasons: ['ok'] },
      { decision: 'approve' },
      { subject: 'y', decision: 'maybe' },
    ]);
    expect(judgments).toHaveLength(1);
    expect(judgments[0].reasons).toEqual(['ok']);
    expect(errors).toHaveLength(2);
    expect(parseJudgments({}).errors).toHaveLength(1);
  });

  it('parseJudgments rejects typo keys and mistyped fields instead of dropping the signal', () => {
    // A hand-written judgments file with `reason`/`component` typos, a
    // bare-string `reasons`, a numeric note, and non-string/empty array
    // entries used to parse cleanly: three rejections for the same reason
    // reported as one (plus an empty reason) with no proposal, exit 0.
    const { judgments, errors } = parseJudgments([
      { subject: 'a', decision: 'reject', reason: ['spacing-too-tight'], component: ['card'] },
      { subject: 'b', decision: 'reject', reasons: 'spacing-too-tight', components: 'card', note: 42 },
      { subject: 'c', decision: 'reject', reasons: ['spacing-too-tight', 3, ''] },
      { subject: 'd', decision: 'reject', reasons: ['spacing-too-tight'], recordedAt: 123 },
    ]);
    expect(judgments).toHaveLength(0);
    expect(errors.join('\n')).toContain('reason');
    expect(errors.join('\n')).toContain('reasons');
    expect(errors.join('\n')).toContain('note');
    expect(errors.join('\n')).toContain('recordedAt');
    // Explicit undefined (studio/MCP payloads) stays absent, not an error.
    const ok = parseJudgments([
      { subject: 'e', decision: 'approve', reasons: undefined, note: undefined },
    ]);
    expect(ok.errors).toEqual([]);
    expect(ok.judgments).toHaveLength(1);
  });

  it('duplicate tags in one judgment do not inflate proposal evidence', () => {
    const report = summarizeJudgments([
      { subject: 'a', decision: 'reject', reasons: ['color', 'color'], components: ['card', 'card'] },
    ]);
    expect(report.rejectionReasons).toEqual([{ reason: 'color', count: 1 }]);
    expect(report.byComponent.card).toEqual({ approved: 0, rejected: 1 });
    expect(report.proposals).toEqual([]);
  });

  it('whitespace-padded tags aggregate with their trimmed form', () => {
    // MCP trims subject/note but tags were stored raw, so the same
    // rejection reason recorded once as " spacing-too-tight " and once
    // as "spacing-too-tight" counted as two one-off signals and never
    // reached the proposal threshold.
    const { judgments, errors } = parseJudgments([
      { subject: ' a ', decision: 'reject', reasons: [' spacing-too-tight ', 'spacing-too-tight'], components: [' card '], note: ' 좁음 ' },
      { subject: 'b', decision: 'reject', reasons: ['spacing-too-tight'], components: ['card'] },
    ]);
    expect(errors).toEqual([]);
    expect(judgments[0]).toMatchObject({
      subject: 'a',
      reasons: ['spacing-too-tight'],
      components: ['card'],
      note: '좁음',
    });
    const report = summarizeJudgments(judgments);
    expect(report.rejectionReasons).toEqual([{ reason: 'spacing-too-tight', count: 2 }]);
    expect(report.proposals.map((p) => `${p.kind}:${p.target}`)).toContain('rule:spacing-too-tight');
  });

  it('appendJudgment persists to .atomsystem/judgments.json and readJudgmentLog reads it back', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-judgment-log-'));
    expect(readJudgmentLog(dir)).toMatchObject({ exists: false, judgments: [], errors: [] });
    const first = appendJudgment(dir, SAMPLE[0]);
    expect(first.total).toBe(1);
    expect(first.judgment.recordedAt).toBeTruthy();
    appendJudgment(dir, SAMPLE[1]);
    const log = readJudgmentLog(dir);
    expect(log.exists).toBe(true);
    expect(log.errors).toEqual([]);
    expect(log.judgments.map((j) => j.subject)).toEqual(['mobile-list v1', 'mobile-list v2']);
    expect(fs.existsSync(path.join(dir, '.atomsystem', 'judgments.json'))).toBe(true);
    // Invalid input and a corrupted log must never silently overwrite history.
    expect(() => appendJudgment(dir, { subject: 'x', decision: 'maybe' })).toThrow();
    fs.writeFileSync(path.join(dir, '.atomsystem', 'judgments.json'), 'not json');
    expect(readJudgmentLog(dir).errors.length).toBeGreaterThan(0);
    expect(() => appendJudgment(dir, SAMPLE[2])).toThrow();
    expect(fs.readFileSync(path.join(dir, '.atomsystem', 'judgments.json'), 'utf-8')).toBe('not json');
  });

  it('MCP record_judgment -> get_feedback_report round-trips through the project log', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-judgment-mcp-'));
    fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
    fs.copyFileSync(path.join(REPO, 'tokens/tokens.json'), path.join(dir, 'tokens/tokens.json'));
    fs.cpSync(path.join(REPO, 'templates'), path.join(dir, 'templates'), { recursive: true });
    fs.copyFileSync(path.join(REPO, 'atom.manifest.json'), path.join(dir, 'atom.manifest.json'));
    for (const judgment of SAMPLE.slice(0, 2)) {
      const recorded = callMcpTool(dir, 'record_judgment', { ...judgment });
      expect(recorded.isError).toBe(false);
    }
    const { payload, isError } = callMcpTool(dir, 'get_feedback_report', {});
    expect(isError).toBe(false);
    const report = (payload as any).report;
    expect(report.total).toBe(2);
    expect(report.proposals.map((p: any) => p.target)).toContain('spacing-too-tight');
    expect(() => callMcpTool(dir, 'record_judgment', { subject: 'x', decision: 'maybe' })).toThrow();
    expect(() => callMcpTool(dir, 'record_judgment', { subject: 'x', decision: 'reject', reasons: [3] })).toThrow();
  });

  it('CLI feedback --report prints proposals and exits 0', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-feedback-'));
    const file = path.join(dir, 'judgments.json');
    fs.writeFileSync(file, JSON.stringify(SAMPLE));
    const run = runCli(['src/cli.ts', 'feedback', '--report', file, '--json'], {
      cwd: REPO, encoding: 'utf-8', timeout: 60_000,
    });
    expect(run.status).toBe(0);
    const report = JSON.parse(run.stdout);
    expect(report.proposals.length).toBeGreaterThan(0);
  }, 60_000);
});
