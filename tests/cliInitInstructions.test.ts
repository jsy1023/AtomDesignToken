import { spawnSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';

const REPO = path.resolve(__dirname, '..');

function runCli(cwd: string, args: string[]) {
  return spawnSync('npx', ['tsx', path.join(REPO, 'src/cli.ts'), ...args], {
    cwd,
    encoding: 'utf-8',
    timeout: 120_000,
  });
}

describe('atomsystem init installs AI instructions + example templates', () => {
  it('fresh project gets templates, generated instruction blocks, valid manifest', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-init-'));
    const r = runCli(dir, ['init', '--no-browser']);
    expect(r.status, r.stderr).toBe(0);

    for (const name of ['dashboard', 'mobile-list', 'mobile-detail-form', 'login', 'settings', 'list-detail']) {
      expect(fs.existsSync(path.join(dir, 'templates', `${name}.template.json`)), name).toBe(true);
    }
    for (const file of ['AGENTS.md', 'CLAUDE.md', '.cursorrules', 'GEMINI.md']) {
      const text = fs.readFileSync(path.join(dir, file), 'utf-8');
      expect(text, file).toContain('atomsystem:generated');
    }
    const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'atom.manifest.json'), 'utf-8'));
    expect(manifest.templates.map((t: { id: string }) => t.id).sort()).toEqual([
      'dashboard',
      'list-detail',
      'login',
      'mobile-detail-form',
      'mobile-list',
      'settings',
    ]);

    const check = runCli(dir, ['instructions', '--target=all', '--check']);
    expect(check.status, check.stderr).toBe(0);
    const manifestCheck = runCli(dir, ['manifest', '--check']);
    expect(manifestCheck.status, manifestCheck.stderr).toBe(0);
  }, 180_000);

  it('re-init preserves hand-written content and user templates', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-init-'));
    expect(runCli(dir, ['init', '--no-browser']).status).toBe(0);
    fs.appendFileSync(path.join(dir, 'AGENTS.md'), '\n## 내 규칙\n항상 한국어로 답해줘\n');
    const tpl = path.join(dir, 'templates', 'mobile-list.template.json');
    const edited = fs.readFileSync(tpl, 'utf-8').replace('mobile-list', 'mobile-list');
    fs.writeFileSync(tpl, edited);

    const r = runCli(dir, ['init', '--no-browser']);
    expect(r.status, r.stderr).toBe(0);
    expect(fs.readFileSync(path.join(dir, 'AGENTS.md'), 'utf-8')).toContain('항상 한국어로 답해줘');
    const check = runCli(dir, ['instructions', '--target=all', '--check']);
    expect(check.status, check.stderr).toBe(0);
    expect(fs.readFileSync(tpl, 'utf-8')).toBe(edited);
  }, 180_000);
});
