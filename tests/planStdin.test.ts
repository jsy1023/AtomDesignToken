import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { EXAMPLE_COMPOSITION_PLAN } from '../packages/figma-plugin/src/compositionPlan';
import { runCli } from './helpers/runCli';

const REPO = path.resolve(__dirname, '..');
const VALID = JSON.stringify(EXAMPLE_COMPOSITION_PLAN);

function runPlanStdin(extra: string[], input: string) {
  return runCli(['src/cli.ts', 'plan', ...extra], {
    cwd: REPO,
    encoding: 'utf-8',
    timeout: 60_000,
    input,
  });
}

describe('atomsystem plan - (stdin)', () => {
  it('--check - validates a piped plan (exit 0)', () => {
    const r = runPlanStdin(['--check', '-', '--json'], VALID);
    expect(r.status).toBe(0);
    expect(JSON.parse(r.stdout).ok).toBe(true);
  });

  it('--code - emits code from a piped plan', () => {
    const r = runPlanStdin(['--code', '-'], VALID);
    expect(r.status).toBe(0);
    expect(r.stdout.length).toBeGreaterThan(0);
  });

  it('--diff - <file> diffs stdin against a file', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-plan-stdin-'));
    const file = path.join(dir, 'plan.json');
    fs.writeFileSync(file, VALID);
    const r = runPlanStdin(['--diff', '-', file, '--json'], VALID);
    expect(r.status).toBe(0);
    expect(JSON.parse(r.stdout).ok).toBe(true);
  });

  it('--diff - - is a usage error (stdin can be read once)', () => {
    const r = runPlanStdin(['--diff', '-', '-'], VALID);
    expect(r.status).toBe(2);
  });

  it('--fix - without --out is a usage error and writes nothing', () => {
    const r = runPlanStdin(['--fix', '-'], VALID);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('--out');
  });

  it('--fix - --out=<path> writes the fixed plan to the file', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-plan-stdin-'));
    const out = path.join(dir, 'fixed.json');
    const r = runPlanStdin(['--fix', '-', `--out=${out}`, '--json'], VALID);
    expect(r.status).toBe(0);
    expect(JSON.parse(fs.readFileSync(out, 'utf-8')).id).toBe(EXAMPLE_COMPOSITION_PLAN.id);
  });

  it('invalid piped JSON is a structured error (exit 1)', () => {
    const r = runPlanStdin(['--check', '-', '--json'], '{nope');
    expect(r.status).toBe(1);
    expect(JSON.parse(r.stdout).errors[0].code).toBe('invalid-json');
  });
});
