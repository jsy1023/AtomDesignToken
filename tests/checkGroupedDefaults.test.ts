import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const REPO = path.resolve(__dirname, '..');

function tempProject(withManifest = false) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-check-defaults-'));
  if (withManifest) {
    fs.copyFileSync(path.join(REPO, 'atom.manifest.json'), path.join(dir, 'atom.manifest.json'));
  }
  return dir;
}

function run(dir: string, argv: string[]) {
  return runCli([path.join(REPO, 'src/cli.ts'), ...argv], {
    cwd: dir,
    encoding: 'utf-8',
    timeout: 60_000,
  });
}

// `check manifest` / `check instructions` imply --check, and help lists
// `check tokens|feedback` as standalone gates — but both used to exit 2
// with a usage error unless the caller repeated the mode flag / report
// path that the grouped form is supposed to supply.
describe('check grouped defaults', () => {
  it('check tokens runs the token audit without an explicit mode flag', () => {
    const r = run(tempProject(true), ['check', 'tokens']);
    expect(r.status).toBe(0);
    expect(r.stdout).toContain('토큰 감사');
  });

  it('check tokens --contrast still honors the explicit mode', () => {
    const dir = tempProject(true);
    fs.mkdirSync(path.join(dir, 'tokens'));
    fs.copyFileSync(path.join(REPO, 'tokens/tokens.json'), path.join(dir, 'tokens/tokens.json'));
    const r = run(dir, ['check', 'tokens', '--contrast']);
    expect(r.status).toBe(0);
    expect(r.stdout).not.toContain('토큰 감사');
  });

  it('check feedback reads the project judgment log by default', () => {
    const dir = tempProject();
    fs.mkdirSync(path.join(dir, '.atomsystem'));
    fs.writeFileSync(
      path.join(dir, '.atomsystem/judgments.json'),
      JSON.stringify([{ subject: 'login plan', decision: 'approve' }]),
    );
    const r = run(dir, ['check', 'feedback', '--json']);
    expect(r.status).toBe(0);
    expect(JSON.parse(r.stdout).total).toBe(1);
  });

  it('check feedback with no judgment log yet reports none instead of usage error', () => {
    const r = run(tempProject(), ['check', 'feedback']);
    expect(r.status).toBe(0);
    expect(r.stdout + r.stderr).toContain('.atomsystem/judgments.json');
  });
});
