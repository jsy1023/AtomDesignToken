import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { analyzeProject } from '../src/projectAnalyzer';
import { runCli } from './helpers/runCli';

const cli = path.join(process.cwd(), 'src', 'cli.ts');
const run = (args: string[], cwd: string) =>
  runCli([cli, ...args], { cwd, encoding: 'utf-8', timeout: 20000 });

const dirs: string[] = [];
function projectWithSsot(): { dir: string; tokensPath: string; before: string } {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-analyze-empty-'));
  dirs.push(dir);
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  const tokensPath = path.join(dir, 'tokens', 'tokens.json');
  fs.copyFileSync(path.join(process.cwd(), 'tokens', 'tokens.json'), tokensPath);
  return { dir, tokensPath, before: fs.readFileSync(tokensPath, 'utf-8') };
}

afterEach(() => {
  for (const dir of dirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

// Pattern audit (2026-12-20): analyzeProject falls back to a hard-coded
// brand color (#3182f6) when it extracts no non-neutral color, and
// `analyze --import` passed that fallback as if it were detected. In a
// project with no scannable source files the import switched the active
// theme to an "Imported Project Theme" built from the default color and
// exited 0 — a write justified by zero evidence. (index.html used to be
// the unscannable example; it is scanned since 2026-12-31, so the
// fixture below uses a genuinely unscanned file.)
describe('analyze --import never imports an undetected brand color', () => {
  it('report says whether the brand color was actually detected', () => {
    const { dir } = projectWithSsot();
    const empty = analyzeProject(dir);
    expect(empty.scannedFiles).toBe(0);
    expect(empty.brandColorDetected).toBe(false);

    fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
    fs.writeFileSync(
      path.join(dir, 'src', 'App.tsx'),
      'export const App = () => <div style={{ color: "#4f46e5" }}>x</div>;\n',
    );
    const found = analyzeProject(dir);
    expect(found.brandColorDetected).toBe(true);
    expect(found.suggestedBrandColor).toBe('#4f46e5');
  });

  it('CLI analyze --import with 0 scanned files exits 2 and writes nothing', () => {
    const { dir, tokensPath, before } = projectWithSsot();
    fs.writeFileSync(path.join(dir, 'notes.txt'), 'brand color is #ff0000, trust me');
    const r = run(['analyze', '--import'], dir);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('0');
    expect(fs.readFileSync(tokensPath, 'utf-8')).toBe(before);
    expect(fs.existsSync(path.join(dir, 'atom.manifest.json'))).toBe(false);
    expect(fs.existsSync(path.join(dir, 'css'))).toBe(false);
  });

  it('CLI analyze --import with files but no brand color or candidates exits 2', () => {
    const { dir, tokensPath, before } = projectWithSsot();
    fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
    fs.writeFileSync(
      path.join(dir, 'src', 'util.ts'),
      'export const label = "plain";\nexport const ink = "#111111";\n',
    );
    const r = run(['analyze', '--import'], dir);
    expect(r.status).toBe(2);
    expect(fs.readFileSync(tokensPath, 'utf-8')).toBe(before);
    expect(fs.existsSync(path.join(dir, 'atom.manifest.json'))).toBe(false);
  });

  it('CLI analyze --import still imports a detected brand color', () => {
    const { dir, tokensPath } = projectWithSsot();
    fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
    fs.writeFileSync(
      path.join(dir, 'src', 'App.tsx'),
      'export const App = () => <div style={{ color: "#4f46e5" }}>x</div>;\n',
    );
    const r = run(['analyze', '--import'], dir);
    expect(r.status).toBe(0);
    expect(fs.readFileSync(tokensPath, 'utf-8')).toContain('imported-project-theme');
  });
});
