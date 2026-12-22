import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const cli = path.join(process.cwd(), 'src', 'cli.ts');
const run = (args: string[], cwd = process.cwd()) =>
  runCli([cli, ...args], { cwd, encoding: 'utf-8', timeout: 20000 });

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'atom-conflict-'));

// Pattern audit (2026-12-19): unknown/empty/enum/numeric flag values are
// rejected before anything runs, but mutually exclusive mode flags were
// not. Handlers pick one by if-chain order and silently drop the rest:
// `plan --check --fix <file>` rewrote the plan file (check is read-only),
// `refactor --check --fix` ran in FIX mode and bypassed the CI gate,
// `instructions --write --check` only checked and never wrote, and
// `init --tailwind --no-tailwind` recorded no-tailwind regardless of
// order. Repeated value flags were the same shape: `--port=4000
// --port=5000` silently used the first.
describe('CLI conflicting mode flags are rejected before anything runs', () => {
  it('plan rejects two modes and does not rewrite the plan file', () => {
    const dir = tmp();
    fs.copyFileSync(path.join(process.cwd(), 'atom.manifest.json'), path.join(dir, 'atom.manifest.json'));
    const file = path.join(dir, 'plan.json');
    const original = '{"name":"x","nodes":[]}';
    fs.writeFileSync(file, original);
    for (const modes of [['--check', '--fix'], ['--code', '--figma'], ['--diff', '--check']]) {
      const r = run(['plan', ...modes, file], dir);
      expect(r.status, modes.join(' ')).toBe(2);
      expect(r.stderr).toContain(modes[0]);
      expect(r.stderr).toContain(modes[1]);
      expect(fs.readFileSync(file, 'utf-8')).toBe(original);
    }
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('refactor rejects --check with --fix instead of fixing', () => {
    const dir = tmp();
    fs.mkdirSync(path.join(dir, 'app'));
    const file = path.join(dir, 'app', 'x.css');
    fs.writeFileSync(file, '.a { color: #ffffff; }\n');
    const r = run(['refactor', '--check', '--fix', 'app'], dir);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('--check');
    expect(r.stderr).toContain('--fix');
    expect(fs.readFileSync(file, 'utf-8')).toContain('#ffffff');
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('instructions rejects --write with --check before touching files', () => {
    const dir = tmp();
    fs.copyFileSync(path.join(process.cwd(), 'atom.manifest.json'), path.join(dir, 'atom.manifest.json'));
    const r = run(['instructions', '--write', '--check'], dir);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('--write');
    expect(r.stderr).toContain('--check');
    expect(fs.readdirSync(dir)).toEqual(['atom.manifest.json']);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('init rejects --tailwind with --no-tailwind before writing any file', () => {
    const dir = tmp();
    const r = run(['init', '--tailwind', '--no-tailwind', '--yes', '--no-browser'], dir);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('--tailwind');
    expect(r.stderr).toContain('--no-tailwind');
    expect(fs.readdirSync(dir)).toEqual([]);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('tokens, theme, analyze, release, recipe reject conflicting modes', () => {
    const dir = tmp();
    const cases: string[][] = [
      ['tokens', '--audit', '--contrast'],
      ['tokens', '--cleanup', '--rename=a=b'],
      ['theme', '--list', '--set=ocean'],
      ['theme', '--cli', '--list'],
      ['analyze', '--prompt', '--import'],
      ['release', '--check', '--migration=0.1.0..0.2.0'],
      ['mcp', '--print-config', '--write-config'],
      // `check instructions` implies --check, so --write conflicts there too.
      ['check', 'instructions', '--write'],
    ];
    for (const args of cases) {
      const r = run(args, dir);
      expect(r.status, args.join(' ')).toBe(2);
      expect(r.stderr, args.join(' ')).toMatch(/only one|하나만/);
    }
    expect(fs.readdirSync(dir)).toEqual([]);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('repeated value flags are rejected instead of first-wins', () => {
    const dir = tmp();
    const cases: string[][] = [
      ['studio', '--port=4000', '--port=5000', '--no-browser'],
      ['instructions', '--target=agents', '--target=claude', '--check'],
      ['init', '--preset=none', '--preset=minimal', '--yes', '--no-browser'],
      ['init', '--preset', 'none', '--preset=minimal', '--yes', '--no-browser'],
    ];
    for (const args of cases) {
      const r = run(args, dir);
      expect(r.status, args.join(' ')).toBe(2);
      expect(r.stderr, args.join(' ')).toMatch(/--port|--target|--preset/);
    }
    expect(fs.readdirSync(dir)).toEqual([]);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('compatible flag combinations still work', () => {
    const dir = tmp();
    // --fix implies --suggest; --import/--write are aliases of one mode.
    fs.mkdirSync(path.join(dir, 'app'));
    fs.writeFileSync(path.join(dir, 'app', 'page.tsx'), 'export const c = 1;\n');
    // --suggest needs loadable semantic tokens (refactorSuggestTokens).
    fs.mkdirSync(path.join(dir, 'tokens'));
    fs.copyFileSync(
      path.join(process.cwd(), 'tokens', 'tokens.json'),
      path.join(dir, 'tokens', 'tokens.json'),
    );
    const refactor = run(['refactor', '--check', '--suggest', 'app'], dir);
    expect(refactor.status).toBe(0);
    const recipe = run(['recipe', '--json'], dir);
    expect(recipe.status).toBe(0);
    const mcp = run(['mcp', '--print-config'], dir);
    expect(mcp.status).toBe(0);
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
