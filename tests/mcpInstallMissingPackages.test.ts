import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { McpServer } from '../src/mcp/server';

// CLI add/init/recipe and the studio install route all report
// missingPackages when a copied component imports a package the
// project has not declared. MCP install_components did not: an AI
// agent assembling a prototype installs alert (lucide-react import)
// into a project without lucide-react, gets a clean "installed"
// result, and the designer's next build fails with
// "Cannot find module 'lucide-react'" and no hint from the tool.
const REPO = process.cwd();

function fixture(pkg?: object): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atomsystem-mcp-missing-'));
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  fs.copyFileSync(path.join(REPO, 'tokens/tokens.json'), path.join(dir, 'tokens/tokens.json'));
  fs.cpSync(path.join(REPO, 'templates'), path.join(dir, 'templates'), { recursive: true });
  fs.copyFileSync(path.join(REPO, 'atom.manifest.json'), path.join(dir, 'atom.manifest.json'));
  if (pkg) fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify(pkg));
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

describe('MCP install_components missing external packages', () => {
  it('reports lucide-react when alert is installed without it declared', () => {
    const dir = fixture({ name: 'demo', dependencies: { react: '^19.0.0' } });
    try {
      const dry = callInstall(dir, { ids: ['alert'], dryRun: true });
      expect(dry.structuredContent.missingPackages).toContain('lucide-react');

      const result = callInstall(dir, { ids: ['alert'] });
      expect(result.isError).toBeFalsy();
      expect(result.structuredContent.installed).toContain('alert');
      expect(result.structuredContent.missingPackages).toContain('lucide-react');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('reports no missing packages when lucide-react is declared', () => {
    const dir = fixture({ name: 'demo', dependencies: { react: '^19.0.0', 'lucide-react': '^0.400.0' } });
    try {
      const result = callInstall(dir, { ids: ['alert'] });
      expect(result.isError).toBeFalsy();
      expect(result.structuredContent.missingPackages ?? []).toEqual([]);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
