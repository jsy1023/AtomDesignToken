import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const REPO = process.cwd();
const CLI = path.join(REPO, 'src', 'cli.ts');
const dirs: string[] = [];
const tmp = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-instructions-malformed-'));
  dirs.push(dir);
  return dir;
};
afterEach(() => {
  while (dirs.length) fs.rmSync(dirs.pop()!, { recursive: true, force: true });
});

const run = (dir: string, args: string[]) =>
  runCli([CLI, ...args], { cwd: dir, encoding: 'utf-8', timeout: 20000 });

// Pattern audit (2026-12-21): `manifest` now refuses a malformed SSOT,
// but `instructions` rendered the AI guide block from the stale
// atom.manifest.json alone — --write, --check and `check instructions`
// all exited 0 while tokens/tokens.json was broken, so the guide kept
// claiming the old token ids and the gate stayed green.
describe('instructions refuses a malformed SSOT instead of using a stale manifest', () => {
  const seedBrokenProject = () => {
    const dir = tmp();
    fs.copyFileSync(path.join(REPO, 'atom.manifest.json'), path.join(dir, 'atom.manifest.json'));
    fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'tokens', 'tokens.json'), '[1,2]');
    fs.writeFileSync(path.join(dir, 'AGENTS.md'), '# mine\n');
    return dir;
  };

  it('instructions --write exits 2, names tokens/tokens.json, and writes nothing', () => {
    const dir = seedBrokenProject();
    const result = run(dir, ['instructions', '--write']);
    expect(result.status).toBe(2);
    expect(result.stdout + result.stderr).toContain('tokens/tokens.json');
    expect(result.stdout + result.stderr).toMatch(/malformed/i);
    expect(fs.readFileSync(path.join(dir, 'AGENTS.md'), 'utf-8')).toBe('# mine\n');
  });

  it('instructions --check, check instructions, and bare print do not pass', () => {
    for (const args of [['instructions', '--check'], ['check', 'instructions'], ['instructions']]) {
      const dir = seedBrokenProject();
      // Seed a synced guide first via an explicit external manifest copy,
      // so --check would pass if the SSOT were ignored.
      fs.copyFileSync(path.join(dir, 'atom.manifest.json'), path.join(dir, 'external.manifest.json'));
      const seeded = run(dir, ['instructions', '--write', '--manifest=external.manifest.json']);
      expect(seeded.status, args.join(' ')).toBe(0);
      const result = run(dir, args);
      expect(result.status, args.join(' ')).toBe(2);
      expect(result.stdout + result.stderr).toContain('tokens/tokens.json');
    }
  });

  it('an explicit external --manifest still renders (SSOT of cwd is not its source)', () => {
    const dir = seedBrokenProject();
    fs.copyFileSync(path.join(dir, 'atom.manifest.json'), path.join(dir, 'external.manifest.json'));
    const result = run(dir, ['instructions', '--write', '--manifest=external.manifest.json']);
    expect(result.status).toBe(0);
    expect(fs.readFileSync(path.join(dir, 'AGENTS.md'), 'utf-8')).toContain('atomsystem:generated');
  });

  it('instructions --write still works when tokens/tokens.json is absent', () => {
    const dir = tmp();
    fs.copyFileSync(path.join(REPO, 'atom.manifest.json'), path.join(dir, 'atom.manifest.json'));
    fs.writeFileSync(path.join(dir, 'AGENTS.md'), '# mine\n');
    const result = run(dir, ['instructions', '--write']);
    expect(result.status).toBe(0);
    expect(fs.readFileSync(path.join(dir, 'AGENTS.md'), 'utf-8')).toContain('atomsystem:generated');
  });
});
