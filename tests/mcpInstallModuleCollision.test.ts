import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { McpServer } from '../src/mcp/server';

// Module-collision pattern, MCP residual: CLI add, recipe apply, init,
// and the studio install route refuse a same-basename module file
// (button.ts) that would shadow the installed Button.tsx in
// extensionless imports, but the MCP install_components tool did not
// pre-check it. installUiComponent then refused the copy while the
// tool still reported the component as installed, so an AI agent
// imported a Button that was never written.
const REPO = process.cwd();

function fixture(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atomsystem-mcp-collision-'));
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  fs.copyFileSync(path.join(REPO, 'tokens/tokens.json'), path.join(dir, 'tokens/tokens.json'));
  fs.cpSync(path.join(REPO, 'templates'), path.join(dir, 'templates'), { recursive: true });
  fs.copyFileSync(path.join(REPO, 'atom.manifest.json'), path.join(dir, 'atom.manifest.json'));
  return dir;
}

function callInstall(cwd: string, args: Record<string, unknown>): any {
  const lines: string[] = [];
  const server = new McpServer({ cwd, write: (line) => lines.push(line), log: () => {} });
  server.feed(`${JSON.stringify({
    jsonrpc: '2.0', id: 1, method: 'tools/call',
    params: { name: 'install_components', arguments: args },
  })}\n`);
  server.flush();
  return JSON.parse(lines[0]).result;
}

describe('MCP install_components module collision', () => {
  it('refuses when button.ts would shadow the installed Button.tsx', () => {
    const dir = fixture();
    try {
      fs.mkdirSync(path.join(dir, 'components/ui'), { recursive: true });
      fs.writeFileSync(path.join(dir, 'components/ui/button.ts'), 'export const notButton = 1;\n');
      const result = callInstall(dir, { ids: ['button'] });
      expect(result.isError).toBe(true);
      expect(JSON.stringify(result)).toContain('button.ts');
      expect(JSON.stringify(result)).toContain('Button.tsx');
      expect(fs.existsSync(path.join(dir, 'components/ui/Button.tsx'))).toBe(false);
      expect(fs.existsSync(path.join(dir, 'components/ui/index.ts'))).toBe(false);
      expect(fs.readFileSync(path.join(dir, 'components/ui/button.ts'), 'utf-8'))
        .toBe('export const notButton = 1;\n');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('refuses a dry run whose plan would be shadowed', () => {
    const dir = fixture();
    try {
      fs.mkdirSync(path.join(dir, 'components/ui'), { recursive: true });
      fs.writeFileSync(path.join(dir, 'components/ui/Overlay.tsx'), 'export function Overlay() { return null; }\n');
      const result = callInstall(dir, { ids: ['modal'], dryRun: true });
      expect(result.isError).toBe(true);
      expect(JSON.stringify(result)).toContain('Overlay.tsx');
      expect(fs.existsSync(path.join(dir, 'components/ui/overlay.ts'))).toBe(false);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('still installs into a clean project', () => {
    const dir = fixture();
    try {
      const result = callInstall(dir, { ids: ['button'] });
      expect(result.isError).toBeFalsy();
      expect(result.structuredContent.installed).toContain('button');
      expect(fs.existsSync(path.join(dir, 'components/ui/Button.tsx'))).toBe(true);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
