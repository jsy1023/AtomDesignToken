import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const cli = path.join(process.cwd(), 'src', 'cli.ts');
const run = (args: string[], cwd: string) => runCli([cli, ...args], { cwd, encoding: 'utf-8' });

const dirs: string[] = [];
const tmp = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-skill-'));
  dirs.push(dir);
  return dir;
};
afterEach(() => {
  while (dirs.length) fs.rmSync(dirs.pop()!, { recursive: true, force: true });
});

describe('skill install', () => {
  it('installs every guide the docs promise, including GEMINI.md and atom.uxPattern.md', () => {
    const dir = tmp();
    const r = run(['skill', 'install'], dir);
    expect(r.status).toBe(0);
    for (const rel of [
      'AGENTS.md',
      'CLAUDE.md',
      '.cursorrules',
      'GEMINI.md',
      'atom.uxPattern.md',
      path.join('.agents', 'skills', 'atomsystem', 'SKILL.md'),
    ]) {
      expect(fs.existsSync(path.join(dir, rel)), rel).toBe(true);
    }
  });

  it('keeps an existing hand-written guide without --force', () => {
    const dir = tmp();
    fs.writeFileSync(path.join(dir, 'AGENTS.md'), '# my own rules\n');
    const r = run(['skill', 'install'], dir);
    expect(r.status).toBe(0);
    expect(fs.readFileSync(path.join(dir, 'AGENTS.md'), 'utf-8')).toBe('# my own rules\n');
  });

  // --force used to replace the guides with the static preset, wiping the
  // generated registry block init had upserted, so the very next
  // `instructions --check` (and doctor) reported drift the user just caused
  // by running a documented sync command.
  it('--force in an initialized project restores the generated instruction block', () => {
    const dir = tmp();
    const init = run(['init', '--no-browser', '--no-tailwind', '--preset=minimal'], dir);
    expect(init.status).toBe(0);
    const r = run(['skill', 'install', '--force'], dir);
    expect(r.status).toBe(0);
    const check = run(['instructions', '--check'], dir);
    expect(check.status, check.stdout + check.stderr).toBe(0);
  });

  // A directory sitting at a guide path used to count as "already exists,
  // kept your file" and the run still claimed success, so no agent could
  // ever read the guide it supposedly installed.
  it('rejects a directory at a guide path instead of claiming success', () => {
    const dir = tmp();
    fs.mkdirSync(path.join(dir, 'AGENTS.md'));
    const r = run(['skill', 'install'], dir);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('AGENTS.md');
    expect(r.stdout).not.toContain('installed successfully');
    // Nothing is written when a destination is blocked.
    expect(fs.existsSync(path.join(dir, 'CLAUDE.md'))).toBe(false);
  });

  // `.agents` as a regular file used to crash with a raw ENOTDIR stack
  // after the guides were already written (partial install).
  it('rejects a file blocking the skill directory before writing anything', () => {
    const dir = tmp();
    fs.writeFileSync(path.join(dir, '.agents'), 'not a directory');
    const r = run(['skill', 'install'], dir);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('.agents');
    expect(r.stderr).not.toContain('ENOTDIR');
    expect(fs.existsSync(path.join(dir, 'AGENTS.md'))).toBe(false);
  });

  it('reports a malformed manifest instead of claiming full success', () => {
    const dir = tmp();
    fs.writeFileSync(path.join(dir, 'atom.manifest.json'), '{broken');
    const r = run(['skill', 'install'], dir);
    expect(r.status).not.toBe(0);
    expect(r.stderr).toContain('atom.manifest.json');
    // The guides themselves are still installed.
    expect(fs.existsSync(path.join(dir, 'AGENTS.md'))).toBe(true);
  });
});
