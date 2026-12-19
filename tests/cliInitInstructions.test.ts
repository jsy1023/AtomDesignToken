import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { runCli as spawnTsx } from './helpers/runCli';

const REPO = path.resolve(__dirname, '..');

function runCli(cwd: string, args: string[]) {
  return spawnTsx([path.join(REPO, 'src/cli.ts'), ...args], {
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

    for (const name of ['dashboard', 'mobile-list', 'mobile-detail-form', 'login', 'settings', 'list-detail', 'ai-chat', 'onboarding-wizard', 'pricing', 'search-results']) {
      expect(fs.existsSync(path.join(dir, 'templates', `${name}.template.json`)), name).toBe(true);
    }
    for (const file of ['AGENTS.md', 'CLAUDE.md', '.cursorrules', 'GEMINI.md']) {
      const text = fs.readFileSync(path.join(dir, file), 'utf-8');
      expect(text, file).toContain('atomsystem:generated');
    }
    const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'atom.manifest.json'), 'utf-8'));
    expect(manifest.templates.map((t: { id: string }) => t.id).sort()).toEqual([
      'ai-chat',
      'dashboard',
      'list-detail',
      'login',
      'mobile-detail-form',
      'mobile-list',
      'onboarding-wizard',
      'pricing',
      'search-results',
      'settings',
    ]);

    const check = runCli(dir, ['instructions', '--target=all', '--check']);
    expect(check.status, check.stderr).toBe(0);
    const manifestCheck = runCli(dir, ['manifest', '--check']);
    expect(manifestCheck.status, manifestCheck.stderr).toBe(0);
  }, 180_000);

  it('documented init -> add -> check flow passes without manual instructions refresh', () => {
    // Dogfood 2026-12-16: `add` rewrote the manifest (new hash) but left
    // the generated AI instruction block stale, so the init next-step
    // `atomsystem check` failed right after following step 2.
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-init-'));
    expect(runCli(dir, ['init', '--no-browser']).status).toBe(0);
    fs.appendFileSync(path.join(dir, 'AGENTS.md'), '\n## 내 규칙\n항상 한국어로 답해줘\n');
    expect(runCli(dir, ['add', 'button']).status).toBe(0);
    const check = runCli(dir, ['check']);
    expect(check.status, check.stderr + check.stdout).toBe(0);
    expect(fs.readFileSync(path.join(dir, 'AGENTS.md'), 'utf-8')).toContain('항상 한국어로 답해줘');
  }, 180_000);

  it('check without --target catches stale CLAUDE/.cursorrules/GEMINI, not just AGENTS', () => {
    // Dogfood 2026-12-17: init seeds four instruction files, but `check`
    // and bare `instructions --check` verified only AGENTS.md, so a stale
    // CLAUDE.md passed while check claimed instructions were in sync.
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-init-'));
    const init = runCli(dir, ['init', '--no-browser']);
    expect(init.status, init.stderr).toBe(0);
    // Init output lists each instruction file once, not regenerated+generated.
    expect(init.stdout.match(/AI Instructions \(AGENTS\.md\)/g)).toHaveLength(1);

    const claude = path.join(dir, 'CLAUDE.md');
    fs.writeFileSync(claude, fs.readFileSync(claude, 'utf-8').replaceAll('Button', 'ZZZButton'));

    const bare = runCli(dir, ['instructions', '--check']);
    expect(bare.status, bare.stdout + bare.stderr).toBe(1);
    expect(bare.stderr).toContain('CLAUDE.md');

    const check = runCli(dir, ['check']);
    expect(check.status, check.stdout + check.stderr).toBe(1);
    expect(check.stderr).toContain('CLAUDE.md');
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
