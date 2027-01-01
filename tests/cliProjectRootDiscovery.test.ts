import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const cli = path.join(process.cwd(), 'src', 'cli.ts');
const run = (args: string[], cwd: string) =>
  runCli([cli, ...args], { cwd, encoding: 'utf-8', timeout: 30000 });

const dirs: string[] = [];
function workspace(): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-cli-root-'));
  dirs.push(root);
  return root;
}
function initProject(dir: string): void {
  fs.mkdirSync(dir, { recursive: true });
  expect(run(['init', '--preset=minimal', '--no-tailwind', '--yes', '--json'], dir).status).toBe(0);
}

afterEach(() => {
  for (const dir of dirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

// Dogfood friction (2027-01-01): from a subdirectory of an initialized
// project, `add avatar` reported success but installed into
// src/pages/components/ui with its own fragment manifest, while the
// project root never gained the component and root `check` still passed.
// theme/recipe refused outright from the same directory. Path-free
// project commands now resolve the nearest ancestor project root, the
// way git/npm do; explicit --cwd still wins, and a directory with no
// ancestor project keeps the previous install-here behavior.
describe('project commands run from a subdirectory', () => {
  it('add installs into the ancestor project root, not a fragment', () => {
    const proj = path.join(workspace(), 'proj');
    initProject(proj);
    const deep = path.join(proj, 'src', 'pages');
    fs.mkdirSync(deep, { recursive: true });

    const r = run(['add', 'avatar', '--json'], deep);
    expect(r.status).toBe(0);
    expect(fs.existsSync(path.join(proj, 'components', 'ui', 'Avatar.tsx'))).toBe(true);
    expect(fs.existsSync(path.join(deep, 'components'))).toBe(false);
    expect(fs.existsSync(path.join(deep, 'atom.manifest.json'))).toBe(false);
    expect(r.stderr).toContain(proj);
  });

  it('check and theme see the ancestor project instead of refusing', () => {
    const proj = path.join(workspace(), 'proj');
    initProject(proj);
    const deep = path.join(proj, 'src', 'pages');
    fs.mkdirSync(deep, { recursive: true });

    const gate = run(['check', '--json'], deep);
    expect(gate.status).toBe(0);
    expect(JSON.parse(gate.stdout).ok).toBe(true);

    const list = run(['theme', '--list', '--json'], deep);
    expect(list.status).toBe(0);
    const id = JSON.parse(list.stdout).themes[0].id;
    const applied = run(['theme', id, '--json'], deep);
    expect(applied.status).toBe(0);
    expect(JSON.parse(applied.stdout).theme.id).toBe(id);
    expect(fs.existsSync(path.join(deep, 'tokens'))).toBe(false);
  });

  it('plan validates against the root manifest, file paths stay caller-relative', () => {
    const proj = path.join(workspace(), 'proj');
    initProject(proj);
    const deep = path.join(proj, 'src', 'pages');
    fs.mkdirSync(deep, { recursive: true });
    fs.writeFileSync(path.join(deep, 'plan.json'), JSON.stringify({ component: 'button' }));

    const gate = run(['plan', '--check', 'plan.json', '--json'], deep);
    expect(gate.status).toBe(0);
    expect(JSON.parse(gate.stdout).ok).toBe(true);

    const code = run(['plan', '--fix', 'plan.json', '--out=fixed.json', '--json'], deep);
    expect(code.status).toBe(0);
    expect(fs.existsSync(path.join(deep, 'fixed.json'))).toBe(true);
    expect(fs.existsSync(path.join(proj, 'fixed.json'))).toBe(false);

    const figma = run(['tokens', '--export-figma', '--out=fig.json', '--json'], deep);
    expect(figma.status).toBe(0);
    expect(fs.existsSync(path.join(deep, 'fig.json'))).toBe(true);
    expect(fs.existsSync(path.join(proj, 'fig.json'))).toBe(false);
  });

  it('the nearest nested project wins over the outer one', () => {
    const proj = path.join(workspace(), 'proj');
    initProject(proj);
    const inner = path.join(proj, 'inner');
    initProject(inner);
    const deep = path.join(inner, 'src');
    fs.mkdirSync(deep, { recursive: true });

    expect(run(['add', 'avatar', '--json'], deep).status).toBe(0);
    expect(fs.existsSync(path.join(inner, 'components', 'ui', 'Avatar.tsx'))).toBe(true);
    expect(fs.existsSync(path.join(proj, 'components', 'ui', 'Avatar.tsx'))).toBe(false);
  });

  it('explicit --cwd=. keeps the command in the subdirectory', () => {
    const proj = path.join(workspace(), 'proj');
    initProject(proj);
    const deep = path.join(proj, 'src', 'pages');
    fs.mkdirSync(deep, { recursive: true });

    expect(run(['add', 'avatar', '--cwd=.', '--json'], deep).status).toBe(0);
    expect(fs.existsSync(path.join(deep, 'components', 'ui', 'Avatar.tsx'))).toBe(true);
    expect(fs.existsSync(path.join(proj, 'components', 'ui', 'Avatar.tsx'))).toBe(false);
  });

  it('dev-grouped project commands resolve the root too', () => {
    const proj = path.join(workspace(), 'proj');
    initProject(proj);
    const deep = path.join(proj, 'src', 'pages');
    fs.mkdirSync(deep, { recursive: true });

    const sync = run(['dev', 'sync', '--json'], deep);
    expect(sync.status).toBe(0);
    expect(fs.existsSync(path.join(deep, 'atom.manifest.json'))).toBe(false);
    expect(fs.existsSync(path.join(deep, 'tokens'))).toBe(false);
    expect(sync.stderr).toContain(proj);

    const theme = run(['dev', 'theme', '--list', '--json'], deep);
    expect(theme.status).toBe(0);
    expect(JSON.parse(theme.stdout).themes.length).toBeGreaterThan(0);
  });

  it('a directory with no ancestor project still installs in place', () => {
    const dir = workspace();
    expect(run(['add', 'avatar', '--json'], dir).status).toBe(0);
    expect(fs.existsSync(path.join(dir, 'components', 'ui', 'Avatar.tsx'))).toBe(true);
  });
});
