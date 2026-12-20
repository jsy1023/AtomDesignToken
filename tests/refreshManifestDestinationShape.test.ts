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
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-refresh-shape-'));
  dirs.push(dir);
  return dir;
};
afterEach(() => {
  while (dirs.length) fs.rmSync(dirs.pop()!, { recursive: true, force: true });
});

const seedTokens = (dir: string) => {
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  fs.copyFileSync(path.join(REPO, 'tokens', 'tokens.json'), path.join(dir, 'tokens', 'tokens.json'));
};

// add/build:tokens check their own install destinations, but both finish
// with refreshManifest, which rewrites atom.manifest.json and every
// existing AI guide. A directory at any of those used to crash with a
// raw EISDIR stack only after the component/CSS was already written.
// Same contract as manifest/instructions/recipe: name the blocked
// path, exit 2, write nothing.
describe('add/build:tokens refreshManifest destination shape', () => {
  it('add refuses when atom.manifest.json is a directory, installing nothing', () => {
    const dir = tmp();
    fs.mkdirSync(path.join(dir, 'atom.manifest.json'));
    const r = run(['add', 'button'], dir);
    expect(r.status, r.stdout + r.stderr).toBe(2);
    expect(r.stderr).toContain('atom.manifest.json');
    expect(r.stdout + r.stderr).not.toContain('EISDIR');
    expect(fs.existsSync(path.join(dir, 'components'))).toBe(false);
  });

  it('add refuses when an existing guide is a directory, installing nothing', () => {
    const dir = tmp();
    fs.mkdirSync(path.join(dir, 'AGENTS.md'));
    const r = run(['add', 'button'], dir);
    expect(r.status, r.stdout + r.stderr).toBe(2);
    expect(r.stderr).toContain('AGENTS.md');
    expect(r.stdout + r.stderr).not.toContain('EISDIR');
    expect(fs.existsSync(path.join(dir, 'components'))).toBe(false);
    expect(fs.existsSync(path.join(dir, 'atom.manifest.json'))).toBe(false);
  });

  it('block add refuses when a later guide is a directory, installing no deps', () => {
    const dir = tmp();
    fs.mkdirSync(path.join(dir, 'CLAUDE.md'));
    const r = run(['add', 'card-list'], dir);
    expect(r.status, r.stdout + r.stderr).toBe(2);
    expect(r.stderr).toContain('CLAUDE.md');
    expect(r.stdout + r.stderr).not.toContain('EISDIR');
    expect(fs.existsSync(path.join(dir, 'components'))).toBe(false);
    expect(fs.existsSync(path.join(dir, 'atom.manifest.json'))).toBe(false);
  });

  it('build:tokens refuses when atom.manifest.json is a directory, writing no CSS', () => {
    const dir = tmp();
    seedTokens(dir);
    fs.mkdirSync(path.join(dir, 'atom.manifest.json'));
    const r = run(['build:tokens'], dir);
    expect(r.status, r.stdout + r.stderr).toBe(2);
    expect(r.stderr).toContain('atom.manifest.json');
    expect(r.stdout + r.stderr).not.toContain('EISDIR');
    expect(fs.existsSync(path.join(dir, 'css'))).toBe(false);
  });

  it('build:tokens refuses when an existing guide is a directory, writing no CSS or manifest', () => {
    const dir = tmp();
    seedTokens(dir);
    fs.mkdirSync(path.join(dir, 'GEMINI.md'));
    const r = run(['build:tokens'], dir);
    expect(r.status, r.stdout + r.stderr).toBe(2);
    expect(r.stderr).toContain('GEMINI.md');
    expect(r.stdout + r.stderr).not.toContain('EISDIR');
    expect(fs.existsSync(path.join(dir, 'css'))).toBe(false);
    expect(fs.existsSync(path.join(dir, 'atom.manifest.json'))).toBe(false);
  });

  it('build:tokens refuses when css/atom-ui.css is a directory, writing no partial tokens.css', () => {
    const dir = tmp();
    seedTokens(dir);
    fs.mkdirSync(path.join(dir, 'css', 'atom-ui.css'), { recursive: true });
    const r = run(['build:tokens'], dir);
    expect(r.status, r.stdout + r.stderr).toBe(2);
    expect(r.stderr).toContain('atom-ui.css');
    expect(r.stdout + r.stderr).not.toContain('EISDIR');
    expect(fs.existsSync(path.join(dir, 'css', 'tokens.css'))).toBe(false);
    expect(fs.existsSync(path.join(dir, 'atom.manifest.json'))).toBe(false);
  });

  it('build:tokens still compiles into a clean project', () => {
    const dir = tmp();
    seedTokens(dir);
    const r = run(['build:tokens'], dir);
    expect(r.status, r.stdout + r.stderr).toBe(0);
    expect(fs.statSync(path.join(dir, 'css', 'atom-ui.css')).isFile()).toBe(true);
    expect(fs.statSync(path.join(dir, 'atom.manifest.json')).isFile()).toBe(true);
  });
});
