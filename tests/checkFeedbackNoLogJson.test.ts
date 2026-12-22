import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const REPO = path.resolve(__dirname, '..');
const run = (dir: string, argv: string[]) =>
  runCli([path.join(REPO, 'src/cli.ts'), ...argv], { cwd: dir, encoding: 'utf-8', timeout: 60_000 });

// General inspection (2026-12-22): `check feedback --json` in a project
// with no judgment log yet printed the human "아직 판정 로그가 없어요"
// line on stdout, so an agent appending --json uniformly got non-JSON
// exactly in the fresh-project case. The empty state must emit the same
// report shape as a real log (total 0) plus where the log would live.
describe('check feedback --json with no judgment log', () => {
  it('emits one parseable empty report naming the log path', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-check-feedback-'));
    const r = run(dir, ['check', 'feedback', '--json']);
    expect(r.status).toBe(0);
    const report = JSON.parse(r.stdout);
    expect(report.total).toBe(0);
    expect(report.approved).toBe(0);
    expect(report.rejected).toBe(0);
    expect(report.proposals).toEqual([]);
    expect(report.logExists).toBe(false);
    expect(report.log).toBe('.atomsystem/judgments.json');
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('plain check feedback still prints the human line', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-check-feedback-'));
    const r = run(dir, ['check', 'feedback']);
    expect(r.status).toBe(0);
    expect(r.stdout).toContain('.atomsystem/judgments.json');
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
