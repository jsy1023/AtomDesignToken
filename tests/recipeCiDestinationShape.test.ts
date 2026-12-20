import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const cli = path.join(process.cwd(), 'src', 'cli.ts');
const run = (cwd: string, args: string[]) => runCli([cli, ...args], { cwd, encoding: 'utf-8' });

const dirs: string[] = [];
const tmp = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-recipe-ci-shape-'));
  dirs.push(dir);
  return dir;
};
const initialized = () => {
  const dir = tmp();
  const r = run(dir, ['init', '--yes', '--no-browser', '--no-tailwind', '--components=button']);
  expect(r.status, r.stdout + r.stderr).toBe(0);
  return dir;
};
afterEach(() => {
  while (dirs.length) fs.rmSync(dirs.pop()!, { recursive: true, force: true });
});

// recipe --apply and ci init were the remaining install paths without
// the destination-shape check add/init/skill install already have: a
// directory at templates/login.template.json counted as "kept your
// file" while recipe --apply exited 0 claiming success (after already
// installing components), and ci init died with a raw ENOTDIR/EISDIR
// stack when .github was a file or the workflow path a directory.
describe('recipe/ci destination shape', () => {
  it('recipe --apply refuses when the template destination is a directory, installing nothing', () => {
    const dir = initialized();
    fs.rmSync(path.join(dir, 'templates', 'login.template.json'), { force: true });
    fs.mkdirSync(path.join(dir, 'templates', 'login.template.json'), { recursive: true });
    const r = run(dir, ['recipe', 'login', '--apply']);
    expect(r.status, r.stdout + r.stderr).toBe(2);
    expect(r.stdout + r.stderr).toContain('login.template.json');
    expect(fs.existsSync(path.join(dir, 'components', 'ui', 'Input.tsx'))).toBe(false);
  });

  it('recipe --apply refuses when a component destination is a directory, writing no template', () => {
    const dir = initialized();
    fs.rmSync(path.join(dir, 'templates', 'login.template.json'), { force: true });
    fs.mkdirSync(path.join(dir, 'components', 'ui', 'Input.tsx'), { recursive: true });
    const r = run(dir, ['recipe', 'login', '--apply']);
    expect(r.status, r.stdout + r.stderr).toBe(2);
    expect(r.stdout + r.stderr).toContain('Input.tsx');
    expect(fs.existsSync(path.join(dir, 'templates', 'login.template.json'))).toBe(false);
  });

  it('ci init refuses when .github is a regular file instead of crashing', () => {
    const dir = tmp();
    fs.writeFileSync(path.join(dir, '.github'), 'not a directory\n');
    const r = run(dir, ['ci', 'init']);
    expect(r.status, r.stdout + r.stderr).toBe(2);
    expect(r.stdout + r.stderr).toContain('.github');
    expect(r.stdout + r.stderr).not.toContain('ENOTDIR');
  });

  it('ci init refuses when the workflow destination is a directory', () => {
    const dir = tmp();
    fs.mkdirSync(path.join(dir, '.github', 'workflows', 'atomsystem-guard.yml'), { recursive: true });
    const r = run(dir, ['ci', 'init']);
    expect(r.status, r.stdout + r.stderr).toBe(2);
    expect(r.stdout + r.stderr).toContain('atomsystem-guard.yml');
    expect(r.stdout + r.stderr).not.toContain('EISDIR');
  });
});
