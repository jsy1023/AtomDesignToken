import { execFileSync, spawnSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';

/**
 * Guard against a stale built CLI.
 *
 * `bin.atomsystem` and `postinstall` both run dist/cli.js. dist/ is a
 * build artifact (gitignored, built by prepublishOnly), so on a clean
 * checkout it may not exist yet — build it first, then run the *built*
 * CLI to prove the shipped artifact exposes current commands (a stale
 * dist once shipped without `manifest`).
 *
 * Existence is not freshness: a dist built hours ago still passes a
 * help-text check while `init` prints guidance the source already
 * fixed (observed 2026-12-17: stale dist told new projects to install
 * Tailwind for atom-CSS-only components). Rebuild whenever any build
 * input is newer than dist/cli.js.
 */
const BUILT_CLI = path.resolve(process.cwd(), 'dist', 'cli.js');

function newestInputMtime(dir: string): number {
  let newest = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== 'node_modules') newest = Math.max(newest, newestInputMtime(full));
    } else if (/\.(ts|tsx|json|mjs)$/.test(entry.name)) {
      newest = Math.max(newest, fs.statSync(full).mtimeMs);
    }
  }
  return newest;
}

function builtCliIsStale(): boolean {
  if (!fs.existsSync(BUILT_CLI)) return true;
  const builtAt = fs.statSync(BUILT_CLI).mtimeMs;
  const root = process.cwd();
  const inputs = ['src', 'lib', 'components'].map((d) => newestInputMtime(path.join(root, d)));
  inputs.push(fs.statSync(path.join(root, 'package.json')).mtimeMs);
  return Math.max(...inputs) > builtAt;
}

beforeAll(() => {
  if (builtCliIsStale()) {
    execFileSync('npm', ['run', 'build:lib'], {
      cwd: process.cwd(),
      encoding: 'utf-8',
      timeout: 180_000,
      stdio: 'pipe',
    });
  }
}, 200_000);

const tempDirs: string[] = [];

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('built CLI (dist/cli.js) freshness', () => {
  it('exists and lists the manifest command in --help --all (grouped under check/dev in core --help)', () => {
    expect(
      fs.existsSync(BUILT_CLI),
      'dist/cli.js is missing even after `npm run build:lib`'
    ).toBe(true);

    const coreHelp = execFileSync(process.execPath, [BUILT_CLI, '--help'], {
      encoding: 'utf-8',
      timeout: 30_000,
    });
    // Core help stays short: advanced commands are grouped, not listed.
    expect(coreHelp).toMatch(/^\s*check \[--json\] Verify manifest/m);
    expect(coreHelp).toContain('help --all');

    const help = execFileSync(process.execPath, [BUILT_CLI, '--help', '--all'], {
      encoding: 'utf-8',
      timeout: 30_000,
    });
    expect(help).toContain('check manifest|instructions|tokens|bundle|release|feedback|slop');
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
