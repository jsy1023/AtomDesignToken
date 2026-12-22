import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

/**
 * Pattern audit (2026-12-22): init/add/submit/register/sync accept --json,
 * but `skill install` — the other mutating setup command an agent runs —
 * rejected it as an unknown flag (exit 2). Callers had to parse the human
 * log to learn which guides were written vs kept as hand-written.
 */
const tempDirs: string[] = [];
const cli = path.resolve(process.cwd(), 'src', 'cli.ts');

function tempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-skill-json-'));
  tempDirs.push(dir);
  return dir;
}

function run(dir: string, argv: string[]) {
  return runCli([cli, ...argv], { cwd: dir, encoding: 'utf-8', timeout: 60_000 });
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('skill install --json machine-readable report', () => {
  it('emits one JSON object: written guides; human log on stderr', () => {
    const dir = tempDir();
    const r = run(dir, ['skill', 'install', '--json']);
    expect(r.status).toBe(0);
    const parsed = JSON.parse(r.stdout);
    expect(parsed.ok).toBe(true);
    expect(parsed.filesWritten).toContain('AGENTS.md');
    expect(parsed.filesWritten).toContain('.agents/skills/atomsystem/SKILL.md');
    expect(parsed.filesWritten).toContain('atom.uxPattern.md');
    expect(parsed.filesKept).toEqual([]);
    expect(parsed.instructionsSynced).toEqual([]);
    expect(fs.existsSync(path.join(dir, '.agents', 'skills', 'atomsystem', 'SKILL.md'))).toBe(true);
    expect(r.stderr).toContain('Agent Skill installed successfully');
  }, 60_000);

  it('re-install reports kept hand-written guides instead of claiming a write', () => {
    const dir = tempDir();
    expect(run(dir, ['skill', 'install']).status).toBe(0);
    fs.writeFileSync(path.join(dir, 'AGENTS.md'), '# mine\n');
    const r = run(dir, ['skill', 'install', '--json']);
    expect(r.status).toBe(0);
    const parsed = JSON.parse(r.stdout);
    expect(parsed.ok).toBe(true);
    expect(parsed.filesKept).toContain('AGENTS.md');
    expect(parsed.filesWritten).not.toContain('AGENTS.md');
    expect(fs.readFileSync(path.join(dir, 'AGENTS.md'), 'utf-8')).toBe('# mine\n');
  }, 60_000);

  it('blocked destination: JSON error listing blockers, exit 2, nothing written', () => {
    const dir = tempDir();
    fs.mkdirSync(path.join(dir, 'AGENTS.md'));
    const r = run(dir, ['skill', 'install', '--json']);
    expect(r.status).toBe(2);
    const parsed = JSON.parse(r.stdout);
    expect(parsed.ok).toBe(false);
    expect(parsed.blocked.join('\n')).toContain('AGENTS.md');
    expect(fs.existsSync(path.join(dir, 'CLAUDE.md'))).toBe(false);
  }, 60_000);
});
