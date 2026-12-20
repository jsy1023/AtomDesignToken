import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const REPO = process.cwd();
const cli = path.join(REPO, 'src', 'cli.ts');
const run = (args: string[], cwd: string) => runCli([cli, ...args], { cwd, encoding: 'utf-8' });

const dirs: string[] = [];
const tmp = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-out-shape-'));
  dirs.push(dir);
  return dir;
};
afterEach(() => {
  while (dirs.length) fs.rmSync(dirs.pop()!, { recursive: true, force: true });
});

const seedManifest = (dir: string) =>
  fs.copyFileSync(path.join(REPO, 'atom.manifest.json'), path.join(dir, 'atom.manifest.json'));
const seedTokens = (dir: string) => {
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  fs.copyFileSync(path.join(REPO, 'tokens', 'tokens.json'), path.join(dir, 'tokens', 'tokens.json'));
};

// The --out writers (plan --fix, tokens --cleanup/--export-figma,
// release --migration) wrote straight to the user path: a directory at
// --out crashed with a raw EISDIR stack, a missing parent with ENOENT,
// and export-figma misreported the write failure as an unreadable SSOT.
// Same contract as the other destination-shape checks: name the blocked
// path, exit 2, no raw stack; a missing parent directory is created.
describe('--out destination shape', () => {
  it('release --migration refuses a directory --out without a raw stack', () => {
    const dir = tmp();
    fs.mkdirSync(path.join(dir, 'outdir'));
    const r = run(['release', '--migration=0.19.0..unreleased', '--out=outdir'], dir);
    expect(r.status, r.stdout + r.stderr).toBe(2);
    expect(r.stdout + r.stderr).toContain('outdir');
    expect(r.stdout + r.stderr).not.toContain('EISDIR');
  });

  it('tokens --cleanup refuses a directory --out without a raw stack', () => {
    const dir = tmp();
    seedManifest(dir);
    fs.mkdirSync(path.join(dir, 'outdir'));
    const r = run(['tokens', '--cleanup', '--out=outdir'], dir);
    expect(r.status, r.stdout + r.stderr).toBe(2);
    expect(r.stdout + r.stderr).toContain('outdir');
    expect(r.stdout + r.stderr).not.toContain('EISDIR');
  });

  it('tokens --cleanup creates a missing --out parent directory', () => {
    const dir = tmp();
    seedManifest(dir);
    const r = run(['tokens', '--cleanup', '--out=reports/cleanup.md'], dir);
    expect(r.status, r.stdout + r.stderr).toBe(0);
    expect(fs.existsSync(path.join(dir, 'reports', 'cleanup.md'))).toBe(true);
  });

  it('tokens --export-figma refuses a directory --out, not as an unreadable SSOT', () => {
    const dir = tmp();
    seedTokens(dir);
    fs.mkdirSync(path.join(dir, 'outdir'));
    const r = run(['tokens', '--export-figma', '--out=outdir'], dir);
    expect(r.status, r.stdout + r.stderr).toBe(2);
    expect(r.stdout + r.stderr).toContain('outdir');
    expect(r.stdout + r.stderr).not.toContain('EISDIR');
    expect(r.stdout + r.stderr).not.toContain('tokens/tokens.json을 읽을 수 없습니다');
  });

  it('plan --fix refuses a directory --out and leaves the plan untouched', () => {
    const dir = tmp();
    seedManifest(dir);
    const plan = { version: 1, nodes: [{ component: 'button', children: '저장' }] };
    fs.writeFileSync(path.join(dir, 'plan.json'), JSON.stringify(plan));
    fs.mkdirSync(path.join(dir, 'outdir'));
    const r = run(['plan', '--fix', 'plan.json', '--out=outdir'], dir);
    expect(r.status, r.stdout + r.stderr).toBe(2);
    expect(r.stdout + r.stderr).toContain('outdir');
    expect(r.stdout + r.stderr).not.toContain('EISDIR');
    expect(JSON.parse(fs.readFileSync(path.join(dir, 'plan.json'), 'utf-8'))).toEqual(plan);
  });
});
