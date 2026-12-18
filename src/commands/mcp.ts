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
  if (printConfig && writeConfig) {
    console.error('\n❌ Use only one of --print-config / --write-config.\n');
    process.exitCode = 2;
    return;
  }
  if (!fs.existsSync(cwd) || !fs.statSync(cwd).isDirectory()) {
    console.error(`\n❌ MCP project directory not found: ${cwd}\n  ↳ 사용법: npx atomsystem mcp [--cwd=<path>]\n`);
    process.exitCode = 2;
    return;
  }
  if (printConfig) {
    console.log(JSON.stringify(mcpConfigSnippet(cwdArg ? cwd : undefined), null, 2));
    return;
  }
  if (writeConfig) {
    try {
      const result = writeMcpConfig(cwd);
      console.log(`✅ MCP config ${result.created ? 'created' : 'merged'}: ${result.path}`);
      console.log('   AI 에이전트(Cursor/Claude Code/Antigravity)를 재시작하면 atomsystem 툴이 보입니다.');
    } catch (err) {
      console.error(`\n❌ .mcp.json을 쓰지 못했습니다: ${err instanceof Error ? err.message : String(err)}\n`);
      process.exitCode = 2;
    }
    return;
  }
  startMcpServer(cwd);
}
