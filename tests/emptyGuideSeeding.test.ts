import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const cli = path.join(process.cwd(), 'src', 'cli.ts');
const run = (args: string[], cwd: string) => runCli([cli, ...args], { cwd, encoding: 'utf-8' });

const dirs: string[] = [];
const tmp = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-empty-guide-'));
  dirs.push(dir);
  return dir;
};
afterEach(() => {
  while (dirs.length) fs.rmSync(dirs.pop()!, { recursive: true, force: true });
});

// An empty guide file (touched by an editor/scaffold, or truncated) used to
// count as "existing hand-written guide": init/skill install skipped the
// preset and only upserted the generated registry block, so the project
// passed `instructions --check` while every agent missed the preset rules.
describe('empty guide files get the preset, not just the generated block', () => {
  it('init seeds the preset into empty/whitespace guides and keeps hand-written ones', () => {
    const dir = tmp();
    fs.writeFileSync(path.join(dir, 'AGENTS.md'), '');
    fs.writeFileSync(path.join(dir, 'CLAUDE.md'), '  \n\n');
    fs.writeFileSync(path.join(dir, 'GEMINI.md'), '# my own rules\n');
    const r = run(['init', '--no-browser', '--no-tailwind', '--preset=minimal'], dir);
    expect(r.status, r.stdout + r.stderr).toBe(0);
    for (const file of ['AGENTS.md', 'CLAUDE.md']) {
      const text = fs.readFileSync(path.join(dir, file), 'utf-8');
      expect(text, file).toContain('Universal AI Coding Guidelines');
      expect(text, file).toContain('atomsystem:generated');
    }
    const gemini = fs.readFileSync(path.join(dir, 'GEMINI.md'), 'utf-8');
    expect(gemini).toContain('# my own rules');
    expect(gemini).not.toContain('Universal AI Coding Guidelines');
    const check = run(['instructions', '--check'], dir);
    expect(check.status, check.stdout + check.stderr).toBe(0);
  });

  it('skill install seeds the preset into an empty guide without --force', () => {
    const dir = tmp();
    fs.writeFileSync(path.join(dir, 'GEMINI.md'), '');
    fs.writeFileSync(path.join(dir, 'AGENTS.md'), '# my own rules\n');
    const r = run(['skill', 'install'], dir);
    expect(r.status, r.stdout + r.stderr).toBe(0);
    expect(fs.readFileSync(path.join(dir, 'GEMINI.md'), 'utf-8')).toContain(
      'Universal AI Coding Guidelines',
    );
    expect(fs.readFileSync(path.join(dir, 'AGENTS.md'), 'utf-8')).toBe('# my own rules\n');
  });
});
