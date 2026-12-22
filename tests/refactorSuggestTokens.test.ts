import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const cli = path.join(process.cwd(), 'src', 'cli.ts');
const run = (args: string[], cwd: string) =>
  runCli([cli, ...args], { cwd, encoding: 'utf-8', timeout: 20000 });

// General inspection (2026-12-21): `refactor --check --suggest` in a
// project without tokens/tokens.json (or with a malformed one) silently
// skipped the arbitrary-hex pass and exited 0 with "Hardcoding Patterns
// Found: 0" over a page using #ff0000 — the wider gate the user opted
// into never ran. Same vacuous-pass class as the 0-files guard: a
// suggest run that cannot load semantic tokens must fail loudly
// (exit 2, nothing written), while plain --check keeps fixed-table
// semantics and still works without tokens.
describe('refactor --suggest requires loadable semantic tokens', () => {
  const setup = (tokens?: string) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-refactor-suggest-'));
    fs.mkdirSync(path.join(dir, 'src'));
    const file = path.join(dir, 'src', 'App.tsx');
    const original =
      'export const x = <div style={{ color: "#ff0000" }}>x</div>;\n';
    fs.writeFileSync(file, original);
    if (tokens !== undefined) {
      fs.mkdirSync(path.join(dir, 'tokens'));
      fs.writeFileSync(path.join(dir, 'tokens', 'tokens.json'), tokens);
    }
    return { dir, file, original };
  };

  it('rejects --check --suggest when tokens/tokens.json is missing', () => {
    const { dir } = setup();
    const r = run(['refactor', '--check', '--suggest'], dir);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('tokens/tokens.json');
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('rejects --fix with malformed tokens and writes nothing', () => {
    const { dir, file, original } = setup('not json');
    const r = run(['refactor', '--fix'], dir);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('tokens/tokens.json');
    expect(fs.readFileSync(file, 'utf-8')).toBe(original);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('rejects tokens.json with no semantic color tokens', () => {
    const { dir } = setup('{"theme":{"semantic":{}}}');
    const r = run(['refactor', '--check', '--suggest'], dir);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('semantic');
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('plain --check still runs the fixed table without tokens', () => {
    const { dir } = setup();
    const r = run(['refactor', '--check'], dir);
    expect(r.status).toBe(0);
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
