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
    if (script.split(/[\\/]/).includes('atomsystem') && argv[1] === 'mcp') rest = argv.slice(2);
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
