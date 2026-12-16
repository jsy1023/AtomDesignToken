import { spawnSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { EXAMPLE_COMPOSITION_PLAN } from '../packages/figma-plugin/src/compositionPlan';

const REPO = path.resolve(__dirname, '..');
// Local tsx binary: `npx tsx` adds resolution overhead and can flake under parallel load.
const TSX = path.join(REPO, 'node_modules', '.bin', 'tsx');

function runPlan(planText: string, extra: string[] = []) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-plan-'));
  const file = path.join(dir, 'plan.json');
  fs.writeFileSync(file, planText);
  return spawnSync(TSX, ['src/cli.ts', 'plan', '--check', file, ...extra], {
    cwd: REPO,
    encoding: 'utf-8',
    timeout: 60_000,
  });
}

describe('atomsystem plan --check', () => {
  it('accepts a valid plan (exit 0)', () => {
    const r = runPlan(JSON.stringify(EXAMPLE_COMPOSITION_PLAN));
    expect(r.status).toBe(0);
    expect(r.stdout).toContain('검증 통과');
  });

  it('rejects raw values with structured errors (exit 1, --json)', () => {
    const bad = {
      id: 'bad',
      name: 'Bad',
      root: { component: 'button', props: { children: 'x' }, tokenRefs: ['#ff0000'] },
    };
    const r = runPlan(JSON.stringify(bad), ['--json']);
    expect(r.status).toBe(1);
    const report = JSON.parse(r.stdout);
    expect(report.ok).toBe(false);
    expect(report.errors.length).toBeGreaterThan(0);
    expect(report.errors[0]).toHaveProperty('code');
    expect(report.errors[0]).toHaveProperty('path');
  });

  it('reports invalid JSON as a structured error (exit 1)', () => {
    const r = runPlan('{nope', ['--json']);
    expect(r.status).toBe(1);
    expect(JSON.parse(r.stdout).errors[0].code).toBe('invalid-json');
  });

  it('missing plan file is a usage/IO error (exit 2)', () => {
    const r = spawnSync(TSX, ['src/cli.ts', 'plan', '--check', '/tmp/does-not-exist-plan.json'], {
      cwd: REPO,
      encoding: 'utf-8',
      timeout: 60_000,
    });
    expect(r.status).toBe(2);
  });
});
