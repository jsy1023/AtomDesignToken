import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { EXAMPLE_COMPOSITION_PLAN } from '../packages/figma-plugin/src/compositionPlan';
import { runCli } from './helpers/runCli';

const REPO = path.resolve(__dirname, '..');
const VALID = JSON.stringify(EXAMPLE_COMPOSITION_PLAN);

function run(extra: string[], input?: string, cwd = REPO) {
  return runCli(['src/cli.ts', ...extra], {
    cwd,
    encoding: 'utf-8',
    timeout: 60_000,
    input,
  });
}

describe('--out=- (stdout)', () => {
  it('plan --fix - --out=- prints only the fixed plan JSON to stdout', () => {
    const r = run(['plan', '--fix', '-', '--out=-'], VALID);
    expect(r.status).toBe(0);
    expect(JSON.parse(r.stdout).id).toBe(EXAMPLE_COMPOSITION_PLAN.id);
    expect(fs.existsSync(path.join(REPO, '-'))).toBe(false);
  });

  it('plan --fix --out=- --json is a usage error (stdout cannot carry both)', () => {
    const r = run(['plan', '--fix', '-', '--out=-', '--json'], VALID);
    expect(r.status).toBe(2);
  });

  it('tokens --export-figma --out=- prints only the DTCG JSON to stdout', () => {
    const r = run(['tokens', '--export-figma', '--out=-']);
    expect(r.status).toBe(0);
    expect(JSON.parse(r.stdout).exported.length).toBeGreaterThan(0);
    expect(fs.existsSync(path.join(REPO, '-'))).toBe(false);
  });

  it('tokens --cleanup --out=- prints only the markdown report to stdout', () => {
    const r = run(['tokens', '--cleanup', '--out=-']);
    expect(r.status).toBe(0);
    expect(r.stdout).toContain('#');
    expect(r.stdout).not.toContain('🧹');
    expect(fs.existsSync(path.join(REPO, '-'))).toBe(false);
  });

  it('release --migration --out=- prints only the guide markdown to stdout', () => {
    const r = run(['release', '--migration=0.19.0..unreleased', '--out=-']);
    expect(r.status).toBe(0);
    expect(r.stdout).toContain('#');
    expect(r.stdout).not.toContain('🧭');
    expect(fs.existsSync(path.join(REPO, '-'))).toBe(false);
  });

  it('a real --out=<path> still writes the file', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-out-stdout-'));
    const out = path.join(dir, 'fixed.json');
    const r = run(['plan', '--fix', '-', `--out=${out}`], VALID);
    expect(r.status).toBe(0);
    expect(JSON.parse(fs.readFileSync(out, 'utf-8')).id).toBe(EXAMPLE_COMPOSITION_PLAN.id);
  });
});
