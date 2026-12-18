import { execFileSync, spawnSync, type SpawnSyncOptionsWithStringEncoding, type SpawnSyncReturns } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

// Cross-OS test runner (Sprint 1-4): never spawn node_modules/.bin/tsx|tsc
// or npx directly — on Windows those are .cmd shims and spawnSync without
// a shell fails with ENOENT/EINVAL. Run each tool's JS entry through
// process.execPath instead, which behaves identically on every OS.
const REPO = process.cwd();

export const TSX_ENTRY = path.join(REPO, 'node_modules', 'tsx', 'dist', 'cli.mjs');
export const TSC_ENTRY = path.join(REPO, 'node_modules', 'typescript', 'bin', 'tsc');
export const ESBUILD_ENTRY = path.join(REPO, 'node_modules', 'esbuild', 'bin', 'esbuild');

type Options = Partial<SpawnSyncOptionsWithStringEncoding>;

function spawnEntry(entry: string, args: string[], options: Options): SpawnSyncReturns<string> {
  return spawnSync(process.execPath, [entry, ...args], { encoding: 'utf-8', ...options });
}
function execEntry(entry: string, args: string[], options: Options): string {
  return execFileSync(process.execPath, [entry, ...args], { encoding: 'utf-8', ...options }) as string;
}

/** Run a TypeScript entry (e.g. ['src/cli.ts', '--help']) via tsx. */
export function runCli(args: string[], options: Options = {}): SpawnSyncReturns<string> {
  return spawnEntry(TSX_ENTRY, args, options);
}
/** execFileSync variant of runCli: returns stdout, throws on non-zero. */
export function execCli(args: string[], options: Options = {}): string {
  return execEntry(TSX_ENTRY, args, options);
}
export function runTsc(args: string[], options: Options = {}): SpawnSyncReturns<string> {
  return spawnEntry(TSC_ENTRY, args, options);
}
export function execTsc(args: string[], options: Options = {}): string {
  return execEntry(TSC_ENTRY, args, options);
}
export function runEsbuild(args: string[], options: Options = {}): SpawnSyncReturns<string> {
  // esbuild's postinstall replaces bin/esbuild (a JS shim in the tarball)
  // with the native binary on Unix and adds bin/esbuild.exe on Windows.
  // Feeding that binary to `node` dies with "SyntaxError: Invalid or
  // unexpected token" on the ELF header — exactly how CI failed while a
  // stale local install (shim still in place) kept passing. Spawn the
  // native binary directly; only the JS shim goes through node.
  const exeEntry = `${ESBUILD_ENTRY}.exe`;
  if (fs.existsSync(exeEntry)) {
    return spawnSync(exeEntry, args, { encoding: 'utf-8', ...options });
  }
  const head = Buffer.alloc(2);
  const fd = fs.openSync(ESBUILD_ENTRY, 'r');
  try {
    fs.readSync(fd, head, 0, 2, 0);
  } finally {
    fs.closeSync(fd);
  }
  if (head.toString('utf-8') === '#!') return spawnEntry(ESBUILD_ENTRY, args, options);
  return spawnSync(ESBUILD_ENTRY, args, { encoding: 'utf-8', ...options });
}
