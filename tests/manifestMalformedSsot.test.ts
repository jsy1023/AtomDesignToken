import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const cli = path.join(process.cwd(), 'src', 'cli.ts');
const run = (args: string[], cwd: string) =>
  runCli([cli, ...args], { cwd, encoding: 'utf-8', timeout: 20000 });

function projectWithTokens(content: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-manifest-malformed-'));
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'tokens', 'tokens.json'), content);
  return dir;
}

// Pattern audit (2026-12-21): tokens/build:tokens/sync/submit already
// refuse a malformed SSOT, but `manifest` fell back to the baseline
// registry and wrote atom.manifest.json with exit 0 — the manifest then
// claimed token ids/hash from defaults while the user's broken
// tokens/tokens.json was silently ignored, and `manifest --check` /
// `check` only said "drift, run manifest to refresh", which regenerated
// the same fallback manifest and turned the gate green.
describe('manifest refuses a malformed SSOT instead of writing a fallback manifest', () => {
  it('manifest write exits 2, names tokens/tokens.json, and writes nothing', () => {
    for (const shape of ['[1,2]', '{"theme":"x"}', '{bad json', 'null']) {
      const dir = projectWithTokens(shape);
      const result = run(['manifest'], dir);
      expect(result.status, shape).toBe(2);
      expect(result.stdout + result.stderr).toContain('tokens/tokens.json');
      expect(fs.existsSync(path.join(dir, 'atom.manifest.json'))).toBe(false);
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('manifest --check and check name the malformed SSOT, not just drift', () => {
    for (const args of [['manifest', '--check'], ['check'], ['check', 'manifest']]) {
      const dir = projectWithTokens('[1,2]');
      const result = run(args, dir);
      expect(result.status, args.join(' ')).not.toBe(0);
      expect(result.stdout + result.stderr).toContain('tokens/tokens.json');
      expect(result.stdout + result.stderr).toMatch(/malformed/i);
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('manifest still writes when tokens/tokens.json is absent', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-manifest-absent-'));
    const result = run(['manifest'], dir);
    expect(result.status).toBe(0);
    expect(fs.existsSync(path.join(dir, 'atom.manifest.json'))).toBe(true);
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
