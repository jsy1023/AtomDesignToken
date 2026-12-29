// MCP apply_theme dropped overwrittenSemantic: applyGatewayTheme returns
// the semantic edits the active preset was covering (reverted to the
// preset value by the apply), and the CLI theme command reports them,
// but the MCP result showed a plain success. An AI agent switching a
// theme for a designer never learned the designer's semantic edit was
// reverted, and dryRun gave no preview of it either.
import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { McpServer } from '../src/mcp/server';

const REPO = process.cwd();

function divergedFixture(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atomsystem-mcp-theme-'));
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  const doc = JSON.parse(fs.readFileSync(path.join(REPO, 'tokens/tokens.json'), 'utf-8'));
  doc.theme.semantic.primary.$value = '#7c3aed';
  fs.writeFileSync(path.join(dir, 'tokens/tokens.json'), JSON.stringify(doc, null, 2));
  fs.cpSync(path.join(REPO, 'templates'), path.join(dir, 'templates'), { recursive: true });
  fs.copyFileSync(path.join(REPO, 'atom.manifest.json'), path.join(dir, 'atom.manifest.json'));
  return dir;
}

function callTool(cwd: string, name: string, args: Record<string, unknown> = {}): any {
  const lines: string[] = [];
  const server = new McpServer({ cwd, write: (line) => lines.push(line), log: () => {} });
  server.feed(
    `${JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } })}\n`,
  );
  server.flush();
  const [frame] = lines.map((line) => JSON.parse(line));
  expect(frame.error).toBeUndefined();
  return frame.result;
}

describe('MCP apply_theme overwritten semantic report', () => {
  it('dryRun previews semantic edits the apply would revert', () => {
    const dir = divergedFixture();
    try {
      const result = callTool(dir, 'apply_theme', { themeId: 'warm-orange', dryRun: true });
      expect(result.isError).not.toBe(true);
      expect(result.structuredContent.overwrittenSemantic).toEqual([
        expect.objectContaining({
          semanticPath: 'theme.semantic.primary',
          semanticValue: '#7c3aed',
        }),
      ]);
      // dryRun writes nothing: the edit is still in the SSOT.
      const doc = JSON.parse(fs.readFileSync(path.join(dir, 'tokens/tokens.json'), 'utf-8'));
      expect(doc.theme.semantic.primary.$value).toBe('#7c3aed');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('real apply reports the semantic edits it reverted', () => {
    const dir = divergedFixture();
    try {
      const result = callTool(dir, 'apply_theme', { themeId: 'warm-orange' });
      expect(result.isError).not.toBe(true);
      expect(result.structuredContent.overwrittenSemantic).toEqual([
        expect.objectContaining({
          semanticPath: 'theme.semantic.primary',
          semanticValue: '#7c3aed',
        }),
      ]);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
