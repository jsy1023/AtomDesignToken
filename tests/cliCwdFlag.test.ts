import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const cli = path.join(process.cwd(), 'src', 'cli.ts');
const run = (args: string[], cwd: string) =>
  runCli([cli, ...args], { cwd, encoding: 'utf-8', timeout: 30000 });

const dirs: string[] = [];
function workspace(): { root: string; proj: string } {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-cli-cwd-'));
  dirs.push(root);
  const proj = path.join(root, 'proj');
  fs.mkdirSync(proj);
  return { root, proj };
}

afterEach(() => {
  for (const dir of dirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

// Pattern audit (2026-12-22): doctor/ci/mcp accept --cwd=<path> so an
// agent or CI job at a monorepo root can target a subproject, but the
// project commands an agent runs first (init/add/recipe/check/theme/...)
// rejected it as an unknown flag, forcing a shell cd the uniform
// invocation cannot assume. --cwd now applies centrally: the command
// runs as if started in that directory, relative paths included.
describe('--cwd targets a project directory from elsewhere', () => {
  it('init --cwd writes into the target, not the caller directory', () => {
    const { root, proj } = workspace();
    const r = run(['init', '--cwd=proj', '--preset=minimal', '--no-tailwind', '--yes', '--json'], root);
    expect(r.status).toBe(0);
    expect(JSON.parse(r.stdout).ok).toBe(true);
    expect(fs.existsSync(path.join(proj, 'atom.manifest.json'))).toBe(true);
    expect(fs.existsSync(path.join(root, 'atom.manifest.json'))).toBe(false);
  });

  it('check --cwd gates the target project', () => {
    const { root, proj } = workspace();
    expect(run(['init', '--preset=minimal', '--no-tailwind', '--yes', '--json'], proj).status).toBe(0);
    const r = run(['check', '--cwd=proj', '--json'], root);
    expect(r.status).toBe(0);
    expect(JSON.parse(r.stdout).ok).toBe(true);
  });

  it('relative file arguments resolve inside --cwd', () => {
    const { root, proj } = workspace();
    expect(run(['init', '--preset=minimal', '--no-tailwind', '--yes', '--json'], proj).status).toBe(0);
    fs.writeFileSync(path.join(proj, 'plan.json'), JSON.stringify({ component: 'button' }));
    const r = run(['plan', '--check', 'plan.json', '--cwd=proj', '--json'], root);
    expect(r.status).toBe(0);
    expect(JSON.parse(r.stdout).ok).toBe(true);
  });

  it('a missing --cwd directory fails before anything runs, as JSON', () => {
    const { root } = workspace();
    const r = run(['init', '--cwd=nope', '--yes', '--json'], root);
    expect(r.status).toBe(2);
    const out = JSON.parse(r.stdout);
    expect(out.ok).toBe(false);
    expect(out.error).toContain('project directory not found');
    expect(fs.readdirSync(root)).toEqual(['proj']);
  });

  it('flag order does not drop the subcommand or theme id', () => {
    const { root, proj } = workspace();
    expect(run(['init', '--preset=minimal', '--no-tailwind', '--yes', '--json'], proj).status).toBe(0);
    const gate = run(['check', '--cwd=proj', 'tokens', '--json'], root);
    expect(gate.status).toBe(0);
    expect(JSON.parse(gate.stdout)).toHaveProperty('totalTokens');
    const list = run(['theme', '--cwd=proj', '--list', '--json'], root);
    expect(list.status).toBe(0);
    const id = JSON.parse(list.stdout).themes[0].id;
    const applied = run(['theme', '--cwd=proj', id, '--json'], root);
    expect(applied.status).toBe(0);
    expect(JSON.parse(applied.stdout).theme.id).toBe(id);
  });

  it('non-project commands still reject --cwd instead of ignoring it', () => {
    const { root } = workspace();
    const r = run(['list', '--cwd=proj', '--json'], root);
    expect(r.status).toBe(2);
    expect(JSON.parse(r.stdout).ok).toBe(false);
  });
});
