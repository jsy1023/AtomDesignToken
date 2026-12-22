import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const REPO = process.cwd();
const cli = path.join(REPO, 'src', 'cli.ts');

const dirs: string[] = [];
const tmp = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-postinstall-shape-'));
  dirs.push(dir);
  fs.writeFileSync(path.join(dir, 'package.json'), '{"name":"consumer"}\n');
  fs.mkdirSync(path.join(dir, 'app'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'app', 'globals.css'), 'body {}\n');
  return dir;
};
afterEach(() => {
  while (dirs.length) fs.rmSync(dirs.pop()!, { recursive: true, force: true });
});

const runPostinstall = (dir: string) =>
  runCli([cli, 'postinstall'], {
    cwd: dir,
    encoding: 'utf-8',
    env: { ...process.env, INIT_CWD: dir },
  });

// Destination-shape pattern, postinstall residual: handlePostinstall
// copied tokens first inside one try/catch, so a regular file at
// tokens/ threw on mkdir, the catch swallowed it, and the independent
// css/atom-ui.css provisioning + global-CSS linking never ran — silent
// exit 0 with nothing installed. A directory at tokens/tokens.json
// counted as "already exists" while the message still claimed both
// files were provisioned. Postinstall must never fail npm install, but
// each destination is independent: provision what can be provisioned,
// name what was skipped and why, and never claim a skipped file.
describe('postinstall destination shape', () => {
  it('a file at tokens/ does not block css provisioning or linking', () => {
    const dir = tmp();
    fs.writeFileSync(path.join(dir, 'tokens'), 'not a directory');
    const r = runPostinstall(dir);
    expect(r.status, r.stdout + r.stderr).toBe(0);
    expect(fs.existsSync(path.join(dir, 'css', 'atom-ui.css'))).toBe(true);
    expect(fs.readFileSync(path.join(dir, 'app', 'globals.css'), 'utf-8')).toContain('atom-ui.css');
    expect(r.stdout + r.stderr).toContain('tokens exists but is not a directory');
    expect(r.stdout + r.stderr).not.toContain('Provisioned local tokens/tokens.json');
  });

  it('a file at css/ does not block tokens provisioning', () => {
    const dir = tmp();
    fs.writeFileSync(path.join(dir, 'css'), 'not a directory');
    const r = runPostinstall(dir);
    expect(r.status, r.stdout + r.stderr).toBe(0);
    expect(fs.existsSync(path.join(dir, 'tokens', 'tokens.json'))).toBe(true);
    expect(r.stdout + r.stderr).toContain('css exists but is not a directory');
    expect(r.stdout + r.stderr).not.toContain('Provisioned local css/atom-ui.css');
  });

  it('a directory at tokens/tokens.json is named as skipped, not provisioned', () => {
    const dir = tmp();
    fs.mkdirSync(path.join(dir, 'tokens', 'tokens.json'), { recursive: true });
    const r = runPostinstall(dir);
    expect(r.status, r.stdout + r.stderr).toBe(0);
    expect(fs.existsSync(path.join(dir, 'css', 'atom-ui.css'))).toBe(true);
    expect(r.stdout + r.stderr).toContain('tokens/tokens.json exists but is not a regular file');
    expect(r.stdout + r.stderr).not.toContain('Provisioned local tokens/tokens.json');
  });

  it('a clean consumer still gets both files provisioned and linked', () => {
    const dir = tmp();
    const r = runPostinstall(dir);
    expect(r.status, r.stdout + r.stderr).toBe(0);
    expect(fs.existsSync(path.join(dir, 'tokens', 'tokens.json'))).toBe(true);
    expect(fs.existsSync(path.join(dir, 'css', 'atom-ui.css'))).toBe(true);
    expect(fs.readFileSync(path.join(dir, 'app', 'globals.css'), 'utf-8')).toContain('atom-ui.css');
    expect(r.stdout + r.stderr).toContain('Provisioned local tokens/tokens.json');
    expect(r.stdout + r.stderr).toContain('Provisioned local css/atom-ui.css');
  });
});
