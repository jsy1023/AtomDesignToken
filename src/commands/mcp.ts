import fs from 'fs';
import path from 'path';
import { startMcpServer } from '../mcp/server';
import { mcpConfigSnippet, writeMcpConfig } from '../mcp/tools';
import { args } from './context';

/**
 * Built-in MCP server for AI coding agents. Default: stdio JSON-RPC
 * server over the live SSOT. --print-config / --write-config emit or
 * merge the .mcp.json entry instead of serving.
 */
export function handleMcp() {
  const cwdArg = args.find((a) => a.startsWith('--cwd='));
  const cwd = cwdArg ? path.resolve(cwdArg.slice('--cwd='.length)) : process.cwd();
  const printConfig = args.includes('--print-config');
  const writeConfig = args.includes('--write-config');
  const json = args.includes('--json');
  // --json reports the --write-config result as one object on stdout
  // (human log on stderr), like every other write command. The stdio
  // server itself never takes it: stdout is the JSON-RPC channel.
  const fail = (message: string) => {
    if (json) console.log(JSON.stringify({ ok: false, error: message }));
    console.error(`\n❌ ${message}\n`);
    process.exitCode = 2;
  };
  if (printConfig && writeConfig) {
    fail('Use only one of --print-config / --write-config.');
    return;
  }
  if (json && !printConfig && !writeConfig) {
    fail('--json only works with --write-config (or --print-config, which already prints JSON); the MCP stdio server keeps stdout for JSON-RPC.');
    return;
  }
  if (!fs.existsSync(cwd) || !fs.statSync(cwd).isDirectory()) {
    fail(`MCP project directory not found: ${cwd}\n  ↳ 사용법: npx atomsystem mcp [--cwd=<path>]`);
    return;
  }
  if (printConfig) {
    console.log(JSON.stringify(mcpConfigSnippet(cwdArg ? cwd : undefined), null, 2));
    return;
  }
  if (writeConfig) {
    try {
      // An explicit --cwd pins the written entry to that project, the
      // same pin --print-config emits; without it the entry relied on
      // the editor launching from the project root.
      const result = writeMcpConfig(cwd, { pinCwd: Boolean(cwdArg) });
      const log = json ? console.error : console.log;
      log(`✅ MCP config ${result.created ? 'created' : result.keptExisting ? 'kept existing atomsystem entry' : 'merged'}: ${result.path}`);
      log('   AI 에이전트(Cursor/Claude Code/Antigravity)를 재시작하면 atomsystem 툴이 보입니다.');
      if (json) console.log(JSON.stringify({ ok: true, path: result.path, created: result.created, keptExisting: result.keptExisting }));
    } catch (err) {
      fail(`.mcp.json을 쓰지 못했습니다: ${err instanceof Error ? err.message : String(err)}`);
    }
    return;
  }
  startMcpServer(cwd);
}
