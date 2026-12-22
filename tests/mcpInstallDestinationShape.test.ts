import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { McpServer } from '../src/mcp/server';

// Destination-shape pattern, MCP residual: CLI add and the studio
// install-components endpoint check every destination before writing,
// but the MCP install_components tool did not. A directory at
// components/ui/Button.tsx counted as "exists/kept" behind a success
// response, and a directory at atom.manifest.json (or a component file
// with force) died with a raw EISDIR after earlier components were
// already installed, leaving a partial install behind the error.
const REPO = process.cwd();

function fixture(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atomsystem-mcp-dest-'));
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

describe('MCP install_components destination shape', () => {
  it('refuses a directory at a component destination instead of claiming kept', () => {
    const dir = fixture();
    try {
      fs.mkdirSync(path.join(dir, 'components/ui/Button.tsx'), { recursive: true });
      const result = callInstall(dir, { ids: ['button'] });
      expect(result.isError).toBe(true);
      expect(JSON.stringify(result)).toContain('Button.tsx exists but is not a regular file');
      expect(fs.existsSync(path.join(dir, 'components/ui/index.ts'))).toBe(false);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('refuses a directory at atom.manifest.json before installing anything', () => {
    const dir = fixture();
    try {
      fs.rmSync(path.join(dir, 'atom.manifest.json'));
      fs.mkdirSync(path.join(dir, 'atom.manifest.json'));
      const result = callInstall(dir, { ids: ['button'] });
      expect(result.isError).toBe(true);
      expect(JSON.stringify(result)).toContain('atom.manifest.json exists but is not a regular file');
      expect(fs.existsSync(path.join(dir, 'components'))).toBe(false);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('refuses a regular file at components/ui before installing anything', () => {
    const dir = fixture();
    try {
      fs.mkdirSync(path.join(dir, 'components'), { recursive: true });
      fs.writeFileSync(path.join(dir, 'components/ui'), 'not a directory');
      const result = callInstall(dir, { ids: ['modal'] });
      expect(result.isError).toBe(true);
      expect(JSON.stringify(result)).toContain('is not a directory');
      expect(fs.readFileSync(path.join(dir, 'components/ui'), 'utf-8')).toBe('not a directory');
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
