import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const cli = path.join(process.cwd(), 'src', 'cli.ts');
const run = (args: string[], cwd = process.cwd()) =>
  runCli([cli, ...args], { cwd, encoding: 'utf-8', timeout: 20000 });

// Pattern audit (2026-12-19): unknown flags and excess positionals fail
// before anything runs, and --budget validates its number, but the other
// numeric value flags did not. `studio --port=abc` crashed listen(NaN)
// with a raw stack, `init --port=4000abc --yes` silently initialized on
// 4000 (parseInt) after writing every file, `--port=0` bound a random
// port while printing localhost:0, and `feedback --threshold=abc`
// produced an empty report with exit 0 (Math.max(1, NaN) is NaN, so no
// signal ever reached the threshold). Numeric flag values must be
// validated up front, before any file is written or server started.
describe('CLI numeric flag values are validated before anything runs', () => {
  it('studio rejects a non-numeric or out-of-range --port instead of crashing', () => {
    for (const value of ['abc', '99999', '0', '-1', '4000abc', '0x10', '4e3', '']) {
      const r = run(['studio', `--port=${value}`, '--no-browser']);
      expect(r.status, `--port=${value}`).toBe(2);
      expect(r.stderr).toContain('--port');
      expect(r.stderr).toContain('1');
      expect(r.stderr).toContain('65535');
    }
  });

  it('init rejects an invalid --port before writing any file', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-port-'));
    const r = run(['init', '--port=4000abc', '--yes', '--no-tailwind'], dir);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('--port');
    expect(fs.readdirSync(dir)).toEqual([]);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('theme rejects an invalid --port before starting the floating server', () => {
    const r = run(['theme', '--port=abc', '--no-open']);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('--port');
  });

  it('feedback rejects a non-numeric or non-positive --threshold', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-threshold-'));
    const file = path.join(dir, 'judgments.json');
    fs.writeFileSync(file, JSON.stringify([
      { subject: 'a', decision: 'reject', reasons: ['too-flat'] },
      { subject: 'b', decision: 'reject', reasons: ['too-flat'] },
    ]));
    for (const value of ['abc', '0', '-1', '2.5', '']) {
      const r = run(['feedback', '--report', file, `--threshold=${value}`, '--json'], dir);
      expect(r.status, `--threshold=${value}`).toBe(2);
      expect(r.stderr).toContain('--threshold');
    }
    // Grouped form is validated too.
    const grouped = run(['check', 'feedback', '--report', file, '--threshold=abc'], dir);
    expect(grouped.status).toBe(2);
    expect(grouped.stderr).toContain('--threshold');
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('valid numeric values still work', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-threshold-'));
    const file = path.join(dir, 'judgments.json');
    fs.writeFileSync(file, JSON.stringify([
      { subject: 'a', decision: 'reject', reasons: ['too-flat'] },
      { subject: 'b', decision: 'reject', reasons: ['too-flat'] },
    ]));
    const feedback = run(['feedback', '--report', file, '--threshold=2', '--json'], dir);
    expect(feedback.status).toBe(0);
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
