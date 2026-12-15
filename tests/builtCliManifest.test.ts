import { execFileSync, spawnSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';

/**
 * Guard against a stale committed dist/.
 *
 * `bin.atomsystem` and `postinstall` both run dist/cli.js, and dist/ is
 * tracked in git, so a source change that is never rebuilt ships a CLI
 * missing new commands (this happened with `manifest`). These tests run
 * the *built* CLI as-is — they intentionally do not rebuild, so a stale
 * committed dist fails here instead of reaching users.
 */
const BUILT_CLI = path.resolve(process.cwd(), 'dist', 'cli.js');

const tempDirs: string[] = [];

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('built CLI (dist/cli.js) freshness', () => {
  it('exists and lists the manifest command in --help', () => {
    expect(
      fs.existsSync(BUILT_CLI),
      'dist/cli.js is missing — run `npm run build:lib` and commit dist/'
    ).toBe(true);

    const help = execFileSync(process.execPath, [BUILT_CLI, '--help'], {
      encoding: 'utf-8',
      timeout: 30_000,
    });
    expect(help).toMatch(/^\s*manifest\s+Generate atom\.manifest\.json/m);
  });

  it('dispatches `manifest --check` instead of falling through to help', () => {
    const proj = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-built-cli-'));
    tempDirs.push(proj);
    fs.writeFileSync(
      path.join(proj, 'package.json'),
      JSON.stringify({ name: 'general-project', version: '1.0.0' }),
      'utf-8'
    );

    // No atom.manifest.json yet: a real manifest command reports drift and
    // exits 1; a stale CLI without the command prints help and exits 0.
    const result = spawnSync(process.execPath, [BUILT_CLI, 'manifest', '--check'], {
      cwd: proj,
      encoding: 'utf-8',
      timeout: 30_000,
    });
    expect(result.stdout + result.stderr).toContain('atom.manifest.json drift detected');
    expect(result.status).toBe(1);
  });
});
