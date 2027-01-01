import fs from 'fs';
import path from 'path';

/**
 * Whether a `.mcp.json` `atomsystem` entry actually launches this
 * project's MCP server. Doctor used to pass any entry whose args merely
 * contained the word `mcp` (`echo mcp`, another package's `mcp`
 * subcommand, or an entry pinned with `--cwd=` to a different project),
 * so the agent silently saw no atomsystem tools — or another project's
 * SSOT — while doctor reported the wiring healthy.
 */
export interface McpEntryVerdict {
  ok: boolean;
  /** Why the entry does not launch this project's server, when not ok. */
  reason?: string;
}

function baseName(command: string): string {
  const leaf = command.split(/[\\/]/).pop() ?? command;
  return leaf.replace(/\.(cmd|exe|bat)$/i, '').toLowerCase();
}

function isAtomsystemSpec(token: string): boolean {
  // `atomsystem`, `atomsystem@0.25.3`, `atomsystem@latest`
  return token === 'atomsystem' || token.startsWith('atomsystem@');
}

/**
 * A local build launched by path (`node ../atomdesignsystem/dist/cli.js
 * mcp`, a fork checkout, a monorepo package) has no `atomsystem` path
 * segment, so the segment check judged it "not this project's server"
 * and doctor --fix / mcp --write-config replaced the entry — env and
 * all — with the published npx snippet. The script's own package name
 * is the evidence: accept when the nearest package.json above the
 * script is the atomsystem package. A script that does not exist, or
 * whose nearest package is something else, stays a repair case.
 */
function scriptBelongsToAtomsystemPackage(script: string, cwd: string): boolean {
  const resolved = path.resolve(cwd, script);
  try {
    if (!fs.statSync(resolved).isFile()) return false;
  } catch {
    return false;
  }
  let dir = path.dirname(resolved);
  for (let depth = 0; depth < 6; depth += 1) {
    const pkgPath = path.join(dir, 'package.json');
    if (fs.existsSync(pkgPath)) {
      try {
        const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8').replace(/^\uFEFF/, ''));
        return pkg?.name === 'atomsystem';
      } catch {
        return false;
      }
    }
    const parent = path.dirname(dir);
    if (parent === dir) return false;
    dir = parent;
  }
  return false;
}

function sameDir(a: string, b: string): boolean {
  const resolve = (p: string) => {
    try {
      return fs.realpathSync(p);
    } catch {
      return path.resolve(p);
    }
  };
  return resolve(a) === resolve(b);
}

export function evaluateAtomsystemMcpEntry(entry: unknown, cwd: string): McpEntryVerdict {
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
    return { ok: false, reason: 'atomsystem 항목이 객체가 아님' };
  }
  const { command, args } = entry as { command?: unknown; args?: unknown };
  if (typeof command !== 'string' || command.trim() === '') {
    return { ok: false, reason: 'atomsystem 항목에 command가 없음' };
  }
  if (args !== undefined && (!Array.isArray(args) || args.some((a) => typeof a !== 'string'))) {
    return { ok: false, reason: 'atomsystem 항목 args가 문자열 배열이 아님' };
  }
  const argv = (args as string[] | undefined) ?? [];
  const bin = baseName(command.trim());

  // Locate the `mcp` subcommand token for each launch shape.
  let rest: string[] | null = null;
  if (bin === 'atomsystem') {
    if (argv[0] === 'mcp') rest = argv.slice(1);
  } else if (bin === 'npx' || bin === 'bunx') {
    const tokens = argv.filter((a) => !['-y', '--yes', '-q', '--quiet'].includes(a));
    if (tokens[0] && isAtomsystemSpec(tokens[0]) && tokens[1] === 'mcp') rest = tokens.slice(2);
  } else if (bin === 'pnpm' || bin === 'yarn') {
    if ((argv[0] === 'dlx' || argv[0] === 'exec') && argv[1] && isAtomsystemSpec(argv[1]) && argv[2] === 'mcp') {
      rest = argv.slice(3);
    }
  } else if (bin === 'node') {
    const script = argv[0] ?? '';
    if (
      argv[1] === 'mcp'
      && (script.split(/[\\/]/).includes('atomsystem') || scriptBelongsToAtomsystemPackage(script, cwd))
    ) rest = argv.slice(2);
  }
  if (rest === null) {
    return { ok: false, reason: `atomsystem mcp 실행이 아님 (${command} ${argv.join(' ')})`.trim() };
  }
  // `--print-config` / `--write-config` print or merge and exit; the
  // agent would never get a server from such an entry.
  const exiting = rest.find((a) => a === '--print-config' || a === '--write-config');
  if (exiting) {
    return { ok: false, reason: `${exiting}는 서버를 띄우지 않고 종료함` };
  }
  const cwdArg = rest.find((a) => a.startsWith('--cwd='));
  if (cwdArg) {
    const pinned = cwdArg.slice('--cwd='.length);
    if (!pinned || !sameDir(path.resolve(cwd, pinned), cwd)) {
      return { ok: false, reason: `--cwd=${pinned}로 다른 프로젝트를 가리킴` };
    }
  }
  return { ok: true };
}
