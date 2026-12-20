import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const REPO = process.cwd();
const CLI = path.join(REPO, 'src', 'cli.ts');
const dirs: string[] = [];
const tmp = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-manifest-shape-'));
  dirs.push(dir);
  return dir;
};
afterEach(() => {
  while (dirs.length) fs.rmSync(dirs.pop()!, { recursive: true, force: true });
});

const run = (dir: string, args: string[]) => runCli([CLI, ...args], { cwd: dir });
const seedManifest = (dir: string) =>
  fs.copyFileSync(path.join(REPO, 'atom.manifest.json'), path.join(dir, 'atom.manifest.json'));

// init/add/recipe/ci/doctor already refuse shape-wrong destinations up
// front, but `manifest` and `instructions --write/--check` still died
// with a raw EISDIR stack — and --target=all wrote earlier guides
// before crashing on a later one. Same contract: name the blocked
// path, exit 2, write nothing.
describe('manifest/instructions destination shape', () => {
  it('manifest refuses when atom.manifest.json is a directory', () => {
    const dir = tmp();
    fs.mkdirSync(path.join(dir, 'atom.manifest.json'));
    const result = run(dir, ['manifest']);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain('atom.manifest.json');
    expect(result.stderr).not.toContain('EISDIR');
    expect(fs.statSync(path.join(dir, 'atom.manifest.json')).isDirectory()).toBe(true);
  });

  it('manifest --check names a directory manifest instead of claiming drift only', () => {
    const dir = tmp();
    fs.mkdirSync(path.join(dir, 'atom.manifest.json'));
    const result = run(dir, ['manifest', '--check']);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain('atom.manifest.json');
    expect(result.stderr).toContain('not a regular file');
    expect(result.stderr).not.toContain('EISDIR');
  });

  it('instructions --write --target=all writes nothing when a later guide is a directory', () => {
    const dir = tmp();
    seedManifest(dir);
    fs.mkdirSync(path.join(dir, 'CLAUDE.md'));
    const result = run(dir, ['instructions', '--target=all', '--write']);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain('CLAUDE.md');
    expect(result.stderr).not.toContain('EISDIR');
    expect(fs.existsSync(path.join(dir, 'AGENTS.md'))).toBe(false);
    expect(fs.existsSync(path.join(dir, '.cursorrules'))).toBe(false);
  });

  it('instructions --check reports a directory guide instead of crashing', () => {
    const dir = tmp();
    seedManifest(dir);
    fs.mkdirSync(path.join(dir, 'AGENTS.md'));
    const result = run(dir, ['instructions', '--check']);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain('AGENTS.md');
    expect(result.stderr).not.toContain('EISDIR');
  });

  it('instructions --write still updates a regular guide file', () => {
    const dir = tmp();
    seedManifest(dir);
    fs.writeFileSync(path.join(dir, 'AGENTS.md'), '# mine\n');
    const result = run(dir, ['instructions', '--write']);
    expect(result.status).toBe(0);
    expect(fs.readFileSync(path.join(dir, 'AGENTS.md'), 'utf-8')).toContain('# mine');
  });
});
