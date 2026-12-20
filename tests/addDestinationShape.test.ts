import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const cli = path.join(process.cwd(), 'src', 'cli.ts');
const run = (args: string[], cwd: string) => runCli([cli, ...args], { cwd, encoding: 'utf-8' });

const dirs: string[] = [];
const tmp = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-add-shape-'));
  dirs.push(dir);
  return dir;
};
afterEach(() => {
  while (dirs.length) fs.rmSync(dirs.pop()!, { recursive: true, force: true });
});

// A directory at components/ui/Button.tsx used to count as "already
// installed, kept your file" (exit 0, barrel export added, manifest
// refreshed) even though no Button exists, and a regular file at
// components/ui crashed add with a raw ENOTDIR stack. Destination shape
// must be checked before anything is written, like skill install.
describe('add destination shape', () => {
  it('refuses when the component destination is a directory, writing nothing', () => {
    const dir = tmp();
    fs.mkdirSync(path.join(dir, 'components', 'ui', 'Button.tsx'), { recursive: true });
    const r = run(['add', 'button'], dir);
    expect(r.status, r.stdout + r.stderr).toBe(2);
    expect(r.stdout + r.stderr).toContain('Button.tsx');
    expect(fs.existsSync(path.join(dir, 'components', 'ui', 'index.ts'))).toBe(false);
    expect(fs.existsSync(path.join(dir, 'atom.manifest.json'))).toBe(false);
  });

  it('refuses when components/ui is a regular file instead of crashing', () => {
    const dir = tmp();
    fs.mkdirSync(path.join(dir, 'components'));
    fs.writeFileSync(path.join(dir, 'components', 'ui'), 'not a directory\n');
    const r = run(['add', 'button'], dir);
    expect(r.status, r.stdout + r.stderr).toBe(2);
    expect(r.stdout + r.stderr).not.toContain('ENOTDIR');
    expect(fs.existsSync(path.join(dir, 'atom.manifest.json'))).toBe(false);
  });

  it('refuses a block whose destination is a directory before installing deps', () => {
    const dir = tmp();
    fs.mkdirSync(path.join(dir, 'components', 'blocks', 'CardListBlock.tsx'), { recursive: true });
    const r = run(['add', 'card-list'], dir);
    expect(r.status, r.stdout + r.stderr).toBe(2);
    expect(fs.existsSync(path.join(dir, 'components', 'ui'))).toBe(false);
    expect(fs.existsSync(path.join(dir, 'atom.manifest.json'))).toBe(false);
  });

  it('still installs normally into a clean project', () => {
    const dir = tmp();
    const r = run(['add', 'button'], dir);
    expect(r.status, r.stdout + r.stderr).toBe(0);
    expect(fs.statSync(path.join(dir, 'components', 'ui', 'Button.tsx')).isFile()).toBe(true);
  });
});
