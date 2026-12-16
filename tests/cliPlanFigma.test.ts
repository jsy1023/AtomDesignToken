import { spawnSync } from 'child_process';
import path from 'path';
import { describe, expect, it } from 'vitest';

const REPO = path.resolve(__dirname, '..');
const run = (extra: string[]) => spawnSync('npx', ['tsx', 'src/cli.ts', 'plan', '--figma', 'templates/mobile-list.template.json', ...extra], { cwd: REPO, encoding: 'utf-8', timeout: 60_000 });

describe('atomsystem plan --figma dry-run', () => {
  it('reports missing components when nothing is synced', () => {
    const r = run(['--json']);
    expect(r.status).toBe(0);
    const report = JSON.parse(r.stdout);
    expect(report.ready).toBe(false);
    expect(report.missingComponentIds).toContain('bottom-nav');
    expect(report.steps.length).toBe(11);
  }, 60_000);

  it('ready when all used components are synced', () => {
    const r = run(['--json', '--synced=container,tabs,card,avatar,badge,progress,separator,button,bottom-nav']);
    const report = JSON.parse(r.stdout);
    expect(report.ready).toBe(true);
    expect(report.missingComponentIds).toEqual([]);
  }, 60_000);
});
