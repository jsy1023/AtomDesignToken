import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const cli = path.join(process.cwd(), 'src', 'cli.ts');
const run = (args: string[], cwd: string) =>
  runCli([cli, ...args], { cwd, encoding: 'utf-8', timeout: 20000 });

const dirs: string[] = [];
function project(color?: string): { dir: string; tokensPath: string; before: string } {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-analyze-import-json-'));
  dirs.push(dir);
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  const tokensPath = path.join(dir, 'tokens', 'tokens.json');
  fs.copyFileSync(path.join(process.cwd(), 'tokens', 'tokens.json'), tokensPath);
  if (color) {
    fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
    fs.writeFileSync(
      path.join(dir, 'src', 'App.tsx'),
      `export const App = () => <div style={{ color: "${color}" }}>x</div>;\n`,
    );
  }
  return { dir, tokensPath, before: fs.readFileSync(tokensPath, 'utf-8') };
}

afterEach(() => {
  for (const dir of dirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

// Pattern audit (2026-12-22): other write commands gained a --json report,
// but `analyze --import --json` was rejected as conflicting flags, so an
// agent importing an existing project had to parse the human log to learn
// which files were written (or why the import was blocked).
describe('analyze --import --json machine-readable report', () => {
  it('imports and prints one JSON object on stdout', () => {
    const { dir, tokensPath } = project('#4f46e5');
    const r = run(['analyze', '--import', '--json'], dir);
    expect(r.status).toBe(0);
    const out = JSON.parse(r.stdout);
    expect(out.ok).toBe(true);
    expect(out.imported).toBe(true);
    expect(out.filesWritten.length).toBeGreaterThan(0);
    expect(out.errors).toEqual([]);
    expect(out.report.scannedFiles).toBe(1);
    expect(out.report.brandColorDetected).toBe(true);
    expect(out.report.suggestedBrandColor).toBe('#4f46e5');
    expect(fs.readFileSync(tokensPath, 'utf-8')).toContain('imported-project-theme');
  });

  it('--write alias also accepts --json', () => {
    const { dir, tokensPath } = project('#0ea5e9');
    const r = run(['analyze', '--write', '--json'], dir);
    expect(r.status).toBe(0);
    const out = JSON.parse(r.stdout);
    expect(out.ok).toBe(true);
    expect(out.imported).toBe(true);
    expect(fs.readFileSync(tokensPath, 'utf-8')).toContain('imported-project-theme');
  });

  it('blocked import exits 2 with a JSON error and writes nothing', () => {
    const { dir, tokensPath, before } = project();
    const r = run(['analyze', '--import', '--json'], dir);
    expect(r.status).toBe(2);
    const out = JSON.parse(r.stdout);
    expect(out.ok).toBe(false);
    expect(out.imported).toBe(false);
    expect(out.filesWritten).toEqual([]);
    expect(out.error).toContain('0');
    expect(out.report.scannedFiles).toBe(0);
    expect(fs.readFileSync(tokensPath, 'utf-8')).toBe(before);
  });

  it('--prompt still conflicts with --import (but wraps with --json)', () => {
    const { dir, tokensPath, before } = project('#4f46e5');
    expect(run(['analyze', '--prompt', '--import'], dir).status).toBe(2);
    expect(fs.readFileSync(tokensPath, 'utf-8')).toBe(before);
  });

  it('plain --json still prints the bare report and writes nothing', () => {
    const { dir, tokensPath, before } = project('#4f46e5');
    const r = run(['analyze', '--json'], dir);
    expect(r.status).toBe(0);
    const out = JSON.parse(r.stdout);
    expect(out.scannedFiles).toBe(1);
    expect(out.ok).toBeUndefined();
    expect(out.imported).toBeUndefined();
    expect(fs.readFileSync(tokensPath, 'utf-8')).toBe(before);
  });
});
