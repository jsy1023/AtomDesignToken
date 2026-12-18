import { spawnSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import {
  CI_GUARD_REL_PATH,
  renderCiGuardWorkflow,
  writeCiGuardWorkflow,
} from '../lib/services/ciGuard';

const REPO = path.resolve(__dirname, '..');

function runCli(cwd: string, args: string[]) {
  return spawnSync('npx', ['tsx', path.join(REPO, 'src/cli.ts'), ...args], {
    cwd,
    encoding: 'utf-8',
    timeout: 120_000,
  });
}

function tmpProject(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'atom-ci-'));
}

describe('atomsystem ci init', () => {
  it('renders the four local gates with the default 30KB budget', () => {
    const yaml = renderCiGuardWorkflow();
    expect(yaml).toContain('name: AtomSystem Guard');
    expect(yaml).toContain('run: npx atomsystem check');
    expect(yaml).toContain('run: npx atomsystem refactor --check');
    expect(yaml).toContain('run: npx atomsystem tokens --contrast');
    expect(yaml).toContain('run: npx atomsystem bundle --budget=30');
    expect(yaml).toContain('permissions:\n  contents: read');
    expect(renderCiGuardWorkflow({ budgetKb: 50 })).toContain('bundle --budget=50');
  });

  it('creates the workflow, is idempotent, keeps hand edits, --force regenerates', () => {
    const dir = tmpProject();
    const created = writeCiGuardWorkflow(dir);
    expect(created.status).toBe('created');
    expect(created.relPath).toBe(CI_GUARD_REL_PATH);
    expect(fs.readFileSync(created.absPath, 'utf-8')).toBe(renderCiGuardWorkflow());

    expect(writeCiGuardWorkflow(dir).status).toBe('unchanged');

    fs.writeFileSync(created.absPath, 'name: mine\n');
    expect(writeCiGuardWorkflow(dir).status).toBe('kept');
    expect(fs.readFileSync(created.absPath, 'utf-8')).toBe('name: mine\n');

    expect(writeCiGuardWorkflow(dir, { force: true }).status).toBe('overwritten');
    expect(fs.readFileSync(created.absPath, 'utf-8')).toBe(renderCiGuardWorkflow());
  });

  it('CLI: init writes the file, kept exits 1, bad usage exits 2', () => {
    const dir = tmpProject();
    const init = runCli(dir, ['ci', 'init', '--json']);
    expect(init.status, init.stdout + init.stderr).toBe(0);
    expect(JSON.parse(init.stdout)).toMatchObject({ status: 'created', path: CI_GUARD_REL_PATH });
    const file = path.join(dir, ...CI_GUARD_REL_PATH.split('/'));
    expect(fs.existsSync(file)).toBe(true);

    fs.writeFileSync(file, 'name: mine\n');
    const kept = runCli(dir, ['ci', 'init']);
    expect(kept.status).toBe(1);
    expect(fs.readFileSync(file, 'utf-8')).toBe('name: mine\n');

    const forced = runCli(dir, ['ci', 'init', '--force', '--budget=45']);
    expect(forced.status, forced.stdout + forced.stderr).toBe(0);
    expect(fs.readFileSync(file, 'utf-8')).toContain('bundle --budget=45');

    expect(runCli(dir, ['ci']).status).toBe(2);
    expect(runCli(dir, ['ci', 'bogus']).status).toBe(2);
    expect(runCli(dir, ['ci', 'init', '--budget=0']).status).toBe(2);
    expect(runCli(dir, ['ci', 'init', '--bogus']).status).toBe(2);
  }, 180_000);
});
