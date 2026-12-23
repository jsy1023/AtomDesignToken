import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { McpServer } from '../src/mcp/server';
import { componentDestinations } from '../src/commands/add';

// A shadcn-style project keeps its Button at components/ui/button.tsx.
// installUiComponent keeps that file (no case-duplicate), but the MCP
// install_components plan/status looked only for the packaged
// Button.tsx: dryRun promised an install, the real run reported
// "installed" + files:[components/ui/Button.tsx] while the user's
// button.tsx was kept untouched — an AI agent then imports a path that
// does not exist on Linux, or believes the packaged code landed.
// The blocked-destination check had the same blind spot: a directory
// at button.tsx counted as "kept" behind a success response.
const REPO = process.cwd();

function fixture(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atomsystem-mcp-case-'));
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

describe('MCP install_components with a case-variant component file', () => {
  it('plans, keeps, and reports the existing button.tsx instead of claiming Button.tsx installed', () => {
    const dir = fixture();
    try {
      fs.mkdirSync(path.join(dir, 'components/ui'), { recursive: true });
      fs.writeFileSync(path.join(dir, 'components/ui/button.tsx'), '// user button\n');

      const dry = callInstall(dir, { ids: ['button'], dryRun: true });
      expect(dry.structuredContent.plan).toEqual([
        { id: 'button', file: 'components/ui/button.tsx', before: 'exists', action: 'keep' },
      ]);
      expect(dry.structuredContent.wouldWrite).toEqual([]);

      const result = callInstall(dir, { ids: ['button'] });
      expect(result.isError).toBeFalsy();
      expect(result.structuredContent.kept).toContain('button');
      expect(result.structuredContent.installed).not.toContain('button');
      expect(result.structuredContent.files).toContain('components/ui/button.tsx');
      expect(fs.readFileSync(path.join(dir, 'components/ui/button.tsx'), 'utf-8')).toBe('// user button\n');
      expect(fs.existsSync(path.join(dir, 'components/ui/Button.tsx'))).toBe(false);

      const forced = callInstall(dir, { ids: ['button'], force: true });
      expect(forced.structuredContent.overwritten).toContain('button');
      expect(forced.structuredContent.files).toContain('components/ui/button.tsx');
      expect(fs.readFileSync(path.join(dir, 'components/ui/button.tsx'), 'utf-8')).not.toBe('// user button\n');
      expect(fs.existsSync(path.join(dir, 'components/ui/Button.tsx'))).toBe(false);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('refuses a directory at the case-variant destination before writing', () => {
    const dir = fixture();
    try {
      fs.mkdirSync(path.join(dir, 'components/ui/button.tsx'), { recursive: true });
      expect(componentDestinations(['button'], dir)).toContain(
        path.join('components', 'ui', 'button.tsx'),
      );
      const result = callInstall(dir, { ids: ['button'] });
      expect(result.isError).toBe(true);
      expect(JSON.stringify(result)).toContain('button.tsx exists but is not a regular file');
      expect(fs.existsSync(path.join(dir, 'components/ui/index.ts'))).toBe(false);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
