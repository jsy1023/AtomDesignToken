// Task 3 (1220 brief): audit_project must surface Anti-AI-Slop findings
// (slopFindings) so MCP agents see gradient/glow/nested-card violations
// without running the CLI check separately.
import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { McpServer } from '../src/mcp/server';

const REPO = process.cwd();
let fixture: string;

function callTool(cwd: string, name: string, args: Record<string, unknown> = {}): any {
  const lines: string[] = [];
  const server = new McpServer({ cwd, write: (line) => lines.push(line), log: () => {} });
  server.feed(`${JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } })}\n`);
  server.flush();
  return JSON.parse(lines[0]).result;
}

beforeAll(() => {
  fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'atomsystem-mcp-slop-'));
  fs.mkdirSync(path.join(fixture, 'tokens'), { recursive: true });
  fs.copyFileSync(path.join(REPO, 'tokens/tokens.json'), path.join(fixture, 'tokens/tokens.json'));
  fs.cpSync(path.join(REPO, 'templates'), path.join(fixture, 'templates'), { recursive: true });
  fs.copyFileSync(path.join(REPO, 'atom.manifest.json'), path.join(fixture, 'atom.manifest.json'));
  fs.mkdirSync(path.join(fixture, 'src'), { recursive: true });
  fs.writeFileSync(
    path.join(fixture, 'src/Hero.tsx'),
    'export const Hero = () => <section className="bg-gradient-to-r shadow-xl"><h1>Revolutionize it</h1></section>;\n',
  );
  fs.mkdirSync(path.join(fixture, 'src/components/ui'), { recursive: true });
  fs.writeFileSync(path.join(fixture, 'src/components/ui/button.tsx'), 'export const B = () => <div className="shadow-xl" />;\n');
});
afterAll(() => fs.rmSync(fixture, { recursive: true, force: true }));

describe('audit_project slop findings', () => {
  it('reports slopFindings with counts, exempting installed components/ui', () => {
    const audit = callTool(fixture, 'audit_project', { targetDir: 'src' }).structuredContent;
    expect(audit.slop).toBeDefined();
    expect(audit.slop.scannedFiles).toBe(1);
    expect(audit.slop.errors).toBeGreaterThan(0);
    expect(audit.slop.warnings).toBeGreaterThan(0);
    const rules = audit.slopFindings.map((f: any) => f.rule);
    expect(rules).toContain('gradient');
    expect(rules).toContain('decorative-shadow');
    expect(rules).toContain('cliche-copy');
    expect(audit.slopFindings.every((f: any) => f.path.startsWith('src/Hero.tsx'))).toBe(true);
    expect(audit.slopFindings.every((f: any) => f.suggestion.length > 0)).toBe(true);
  });

  it('missing targetDir is an error, not a clean audit', () => {
    const result = callTool(fixture, 'audit_project', { targetDir: 'nope' });
    expect(result.isError).toBe(true);
    expect(JSON.stringify(result)).toContain('nope');
  });

  it('targetDir with no scannable files carries an explicit warning', () => {
    fs.mkdirSync(path.join(fixture, 'empty'), { recursive: true });
    const audit = callTool(fixture, 'audit_project', { targetDir: 'empty' }).structuredContent;
    expect(audit.slop.scannedFiles).toBe(0);
    expect(audit.slop.warning).toContain('no scannable');
  });
});
