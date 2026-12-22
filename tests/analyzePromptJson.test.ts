import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const cli = path.join(process.cwd(), 'src', 'cli.ts');
const run = (args: string[], cwd: string) =>
  runCli([cli, ...args], { cwd, encoding: 'utf-8', timeout: 20000 });

const dirs: string[] = [];
function project(color?: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-analyze-prompt-json-'));
  dirs.push(dir);
  if (color) {
    fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
    fs.writeFileSync(
      path.join(dir, 'src', 'App.tsx'),
      `export const App = () => <div style={{ color: "${color}" }}>x</div>;\n`,
    );
  }
  return dir;
}

afterEach(() => {
  for (const dir of dirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

// Pattern audit (2026-12-22): every other text payload gained a --json
// wrapper (schema --prompt, plan --code, release --migration), but
// `analyze --prompt --json` was rejected as conflicting flags, so an
// agent appending --json uniformly got exit 2 instead of the prompt.
// --json now wraps it as {ok, prompt, report}; plain output is unchanged.
describe('analyze --prompt --json wraps the prompt', () => {
  it('prints {ok, prompt, report} with prompt matching plain output', () => {
    const dir = project('#4f46e5');
    const plain = run(['analyze', '--prompt'], dir);
    expect(plain.status).toBe(0);
    const r = run(['analyze', '--prompt', '--json'], dir);
    expect(r.status).toBe(0);
    const out = JSON.parse(r.stdout);
    expect(out.ok).toBe(true);
    expect(out.prompt.trimEnd()).toBe(plain.stdout.trimEnd());
    expect(out.prompt).toContain('추천 브랜드 컬러: #4f46e5');
    expect(out.report.scannedFiles).toBe(1);
    expect(out.report.brandColorDetected).toBe(true);
    // Prompt mode is read-only: nothing is imported or written.
    expect(fs.existsSync(path.join(dir, 'tokens'))).toBe(false);
  });

  it('empty project still wraps, naming the undetected brand color', () => {
    const dir = project();
    const r = run(['analyze', '--prompt', '--json'], dir);
    expect(r.status).toBe(0);
    const out = JSON.parse(r.stdout);
    expect(out.ok).toBe(true);
    expect(out.prompt).toContain('감지되지 않음');
    expect(out.report.scannedFiles).toBe(0);
    expect(out.report.brandColorDetected).toBe(false);
  });
});
