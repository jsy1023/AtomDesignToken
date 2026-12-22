import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const REPO = path.resolve(__dirname, '..');
const run = (argv: string[], cwd = REPO) =>
  runCli([path.join(REPO, 'src/cli.ts'), ...argv], { cwd, encoding: 'utf-8', timeout: 60_000 });

// Pattern audit (2026-12-22): every other text payload gained a --json
// wrapper (schema --prompt, release --migration, tokens --cleanup /
// --export-figma), but `plan --code --json` was rejected by central
// validation, so an agent appending --json uniformly got exit 2 instead
// of the generated code. --json now wraps it as
// {ok, format, code, warnings}; plain output stays pipeable code.
describe('plan --code --json wraps the generated code', () => {
  it('valid plan -> {ok, format, code, warnings}, code matches plain output', () => {
    const plan = path.join(REPO, 'templates/dashboard.template.json');
    const plain = run(['plan', '--code', plan]);
    expect(plain.status).toBe(0);
    const r = run(['plan', '--code', plan, '--json']);
    expect(r.status).toBe(0);
    const parsed = JSON.parse(r.stdout);
    expect(parsed.ok).toBe(true);
    expect(parsed.format).toBe('react');
    expect(parsed.code.trimEnd()).toBe(plain.stdout.trimEnd());
    expect(Array.isArray(parsed.warnings)).toBe(true);
  }, 60_000);

  it('--format=html --json reports the html format and markup', () => {
    const plan = path.join(REPO, 'templates/dashboard.template.json');
    const r = run(['plan', '--code', plan, '--format=html', '--json']);
    expect(r.status).toBe(0);
    const parsed = JSON.parse(r.stdout);
    expect(parsed.ok).toBe(true);
    expect(parsed.format).toBe('html');
    expect(parsed.code).toContain('data-atom-component');
  }, 60_000);

  it('invalid plan --json -> structured validation report, exit 1', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-plan-code-json-'));
    try {
      fs.copyFileSync(path.join(REPO, 'atom.manifest.json'), path.join(dir, 'atom.manifest.json'));
      const file = path.join(dir, 'bad.json');
      fs.writeFileSync(file, '{"name":"x","nodes":[{"component":"nope-xyz"}]}');
      const r = run(['plan', '--code', file, '--json'], dir);
      expect(r.status).toBe(1);
      const parsed = JSON.parse(r.stdout);
      expect(parsed.ok).toBe(false);
      expect(parsed.errors.length).toBeGreaterThan(0);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }, 60_000);
});
