import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { applyDoctorFixes, runDoctorChecks, type DoctorFixers } from '../lib/services/doctor';
import { mergeMcpConfig } from '../src/mcp/handlers/config';

function project(files: Record<string, string>): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-doctor-malformed-'));
  for (const [rel, content] of Object.entries(files)) {
    const abs = path.join(dir, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content);
  }
  return dir;
}

function checks(dir: string) {
  return Object.fromEntries(runDoctorChecks(dir).map((c) => [c.id, c]));
}

const fixers: DoctorFixers = {
  pkgRoot: path.resolve(__dirname, '..'),
  linkCss: () => ({ updatedFiles: [], alreadyLinkedFiles: [], foundCssFiles: [] }),
  writeMcpConfig: () => ({ path: '', created: false }),
  installComponent: () => undefined,
};

describe('doctor with shape-wrong project files', () => {
  it('fails tokens-css and contrast when tokens.json parses but is not a token document', () => {
    for (const body of ['[]', 'null', '{"tokens":"x"}', '"hello"']) {
      const dir = project({
        'tokens/tokens.json': body,
        'css/atom-ui.css': ':root {}\n',
        'app/globals.css': '@import "../css/atom-ui.css";\n',
      });
      const result = checks(dir);
      expect(result['tokens-css'].status, body).toBe('fail');
      // Overwriting a user SSOT is destructive; --fix must not claim it.
      expect(result['tokens-css'].fixable, body).toBe(false);
      expect(result['contrast'].status, body).toBe('fail');
    }
  });

  it('does not crash on a null tsconfig and does not claim --fix can repair it', () => {
    const dir = project({ 'tsconfig.json': 'null' });
    const result = checks(dir);
    expect(result['tsconfig-alias'].status).toBe('fail');
    expect(result['tsconfig-alias'].fixable).toBe(false);
  });

  it('refuses to spread a non-object compilerOptions.paths into tsconfig on --fix', () => {
    const dir = project({
      'tsconfig.json': JSON.stringify({ compilerOptions: { paths: 'oops', strict: true } }),
    });
    const before = checks(dir);
    expect(before['tsconfig-alias'].status).toBe('fail');
    expect(before['tsconfig-alias'].fixable).toBe(false);
    applyDoctorFixes(dir, runDoctorChecks(dir), fixers);
    const after = JSON.parse(fs.readFileSync(path.join(dir, 'tsconfig.json'), 'utf-8'));
    expect(after.compilerOptions.paths).toBe('oops');
    expect(after.compilerOptions.strict).toBe(true);
  });

  it('does not crash on a null .mcp.json and reports it as unfixable', () => {
    const dir = project({ '.mcp.json': 'null' });
    const result = checks(dir);
    expect(result['mcp-config'].status).toBe('fail');
    expect(result['mcp-config'].fixable).toBe(false);
  });

  it('reports a non-object mcpServers as unfixable instead of letting --fix discard it', () => {
    const dir = project({ '.mcp.json': JSON.stringify({ mcpServers: ['mine'] }) });
    const result = checks(dir);
    expect(result['mcp-config'].status).toBe('fail');
    expect(result['mcp-config'].fixable).toBe(false);
  });

  it('mergeMcpConfig refuses a non-object mcpServers instead of discarding it', () => {
    expect(() => mergeMcpConfig('{"mcpServers":["mine"]}')).toThrow(/mcpServers/);
    expect(() => mergeMcpConfig('{"mcpServers":null}')).toThrow(/mcpServers/);
    const merged = JSON.parse(mergeMcpConfig('{"mcpServers":{"mine":{"command":"x"}}}'));
    expect(merged.mcpServers.mine.command).toBe('x');
    expect(merged.mcpServers.atomsystem).toBeTruthy();
  });
});
