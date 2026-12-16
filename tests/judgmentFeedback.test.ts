import { spawnSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import {
  formatJudgmentLines,
  parseJudgments,
  summarizeJudgments,
  type Judgment,
} from '../lib/services/judgmentFeedback';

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
      { subject: 'x', decision: 'approve', reasons: ['ok', 3] },
      { decision: 'approve' },
      { subject: 'y', decision: 'maybe' },
    ]);
    expect(judgments).toHaveLength(1);
    expect(judgments[0].reasons).toEqual(['ok']);
    expect(errors).toHaveLength(2);
    expect(parseJudgments({}).errors).toHaveLength(1);
  });

  it('CLI feedback --report prints proposals and exits 0', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-feedback-'));
    const file = path.join(dir, 'judgments.json');
    fs.writeFileSync(file, JSON.stringify(SAMPLE));
    const run = spawnSync('npx', ['tsx', 'src/cli.ts', 'feedback', '--report', file, '--json'], {
      cwd: REPO, encoding: 'utf-8', timeout: 60_000,
    });
    expect(run.status).toBe(0);
    const report = JSON.parse(run.stdout);
    expect(report.proposals.length).toBeGreaterThan(0);
  }, 60_000);
});
