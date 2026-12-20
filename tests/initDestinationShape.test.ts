import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const cli = path.join(process.cwd(), 'src', 'cli.ts');
const run = (cwd: string) =>
  runCli([cli, 'init', '--yes', '--no-browser', '--no-tailwind', '--components=button'], { cwd, encoding: 'utf-8' });

const dirs: string[] = [];
const tmp = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-init-shape-'));
  dirs.push(dir);
  return dir;
};
afterEach(() => {
  while (dirs.length) fs.rmSync(dirs.pop()!, { recursive: true, force: true });
});

// init wrote guides/specs/tokens/css/templates/components/manifest with
// no destination-shape check: a directory at css/atom-ui.css or at a
// selected component counted as "already exists, kept your file" and
// init exited 0 claiming success, while a directory at AGENTS.md or a
// file at tokens/ crashed with a raw stack after partial writes.
// Like add and skill install, every destination is checked first.
describe('init destination shape', () => {
  it('refuses when css/atom-ui.css is a directory, writing nothing', () => {
    const dir = tmp();
    fs.mkdirSync(path.join(dir, 'css', 'atom-ui.css'), { recursive: true });
    const r = run(dir);
    expect(r.status, r.stdout + r.stderr).toBe(2);
    expect(r.stdout + r.stderr).toContain('atom-ui.css');
    expect(fs.existsSync(path.join(dir, 'AGENTS.md'))).toBe(false);
    expect(fs.existsSync(path.join(dir, 'atom.manifest.json'))).toBe(false);
  });

  it('refuses when a selected component destination is a directory', () => {
    const dir = tmp();
    fs.mkdirSync(path.join(dir, 'components', 'ui', 'Button.tsx'), { recursive: true });
    const r = run(dir);
    expect(r.status, r.stdout + r.stderr).toBe(2);
    expect(r.stdout + r.stderr).toContain('Button.tsx');
    expect(fs.existsSync(path.join(dir, 'AGENTS.md'))).toBe(false);
  });

  it('refuses when tokens is a regular file instead of crashing mid-init', () => {
    const dir = tmp();
    fs.writeFileSync(path.join(dir, 'tokens'), 'not a directory\n');
    const r = run(dir);
    expect(r.status, r.stdout + r.stderr).toBe(2);
    expect(r.stdout + r.stderr).not.toContain('ENOTDIR');
    expect(fs.existsSync(path.join(dir, 'AGENTS.md'))).toBe(false);
  });

  it('refuses when atom.manifest.json is a directory', () => {
    const dir = tmp();
    fs.mkdirSync(path.join(dir, 'atom.manifest.json'));
    const r = run(dir);
    expect(r.status, r.stdout + r.stderr).toBe(2);
    expect(fs.existsSync(path.join(dir, 'AGENTS.md'))).toBe(false);
  });

  it('still initializes normally into a clean project', () => {
    const dir = tmp();
    const r = run(dir);
    expect(r.status, r.stdout + r.stderr).toBe(0);
    expect(fs.statSync(path.join(dir, 'css', 'atom-ui.css')).isFile()).toBe(true);
    expect(fs.statSync(path.join(dir, 'components', 'ui', 'Button.tsx')).isFile()).toBe(true);
  });
});
