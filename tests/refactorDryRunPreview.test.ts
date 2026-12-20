import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const cli = path.join(process.cwd(), 'src', 'cli.ts');
const run = (args: string[], cwd: string) =>
  runCli([cli, ...args], { cwd, encoding: 'utf-8', timeout: 20000 });

// General inspection (2026-12-20): plain `refactor` is the dry-run preview
// for `refactor --fix`, but it ran with suggest/raw-html detection off
// while --fix turns both on. A page with an inline hex color and a raw
// <button> previewed as "Hardcoding Patterns Found: 0", then --fix
// rewrote the file anyway — the preview hid exactly what the fix would
// change. The dry run must detect the same patterns --fix acts on
// (report-only); plain --check keeps its fixed-table CI semantics.
describe('refactor dry run previews what --fix would change', () => {
  const setup = () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-refactor-dry-'));
    fs.mkdirSync(path.join(dir, 'app'));
    fs.mkdirSync(path.join(dir, 'tokens'));
    fs.copyFileSync(
      path.join(process.cwd(), 'tokens', 'tokens.json'),
      path.join(dir, 'tokens', 'tokens.json'),
    );
    const file = path.join(dir, 'app', 'page.tsx');
    const original =
      'export default function P(){return <div style={{color:"#2563eb"}}><button>hi</button></div>}\n';
    fs.writeFileSync(file, original);
    return { dir, file, original };
  };

  it('reports inline hex and raw HTML in the dry run without touching the file', () => {
    const { dir, file, original } = setup();
    const r = run(['refactor'], dir);
    expect(r.status).toBe(0);
    expect(r.stdout).toContain('#2563eb');
    expect(r.stdout).toContain('<button>');
    expect(r.stdout).not.toContain('Hardcoding Patterns Found: 0');
    expect(fs.readFileSync(file, 'utf-8')).toBe(original);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('dry run and --fix report the same pattern count', () => {
    const { dir } = setup();
    const count = (out: string) =>
      Number(out.match(/Hardcoding Patterns Found: (\d+)/)?.[1]);
    const dry = run(['refactor'], dir);
    const fix = run(['refactor', '--fix'], dir);
    expect(count(dry.stdout)).toBeGreaterThan(0);
    expect(count(fix.stdout)).toBe(count(dry.stdout));
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
