import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { parseCompositionPlanJson } from '../packages/figma-plugin/src/compositionPlan';
import { findDuplicateJsonKeys, parseJsonStrict } from '../packages/figma-plugin/src/strictJson';
import { findMalformedSsotFiles } from '../lib/services/studioRegistryServer';
import { isJsonRpcResponse, parseJsonRpcFrame } from '../src/mcp/protocol';
import { startLocalTokenStudio } from '../src/studioServer';
import type { AddressInfo } from 'net';
import { NextRequest } from 'next/server';
import { POST as postTokensRoute } from '../app/api/tokens/route';
import { mergeMcpConfig, writeMcpConfig } from '../src/mcp/handlers/config';
import { parseThemeJson, THEME_SLOT_KEYS } from '../lib/services/themeBuilder';
import { runDoctorChecks } from '../lib/services/doctor';
import { loadAtomManifest } from '../src/commands/manifestFile';
import { normalizeLineEndingsForHash } from '../lib/services/atomManifest';

// 2026-12-27 cycle: JSON.parse keeps only the last duplicate key, so a
// plan {"component":"button","component":"input"} validated and generated
// an Input, and a tokens.json with a duplicated $value compiled while
// silently ignoring the first value. Authored JSON inputs to the core
// flow must refuse duplicates instead of silently picking one.
describe('duplicate JSON keys are refused, not silently last-wins', () => {
  it('finds duplicates with paths, ignoring braces inside strings', () => {
    const text = '{"a":"} \\"a\\" {","b":[{"c":1,"c":2}],"a":3}';
    expect(findDuplicateJsonKeys(text)).toEqual([
      { path: 'b[0].c', key: 'c' },
      { path: 'a', key: 'a' },
    ]);
    expect(findDuplicateJsonKeys('{"a":{"a":1},"b":[1,{"a":2}]}')).toEqual([]);
    expect(() => parseJsonStrict('{"x":1,"x":2}')).toThrow(/"x"/);
    expect(parseJsonStrict('{"x":1}')).toEqual({ x: 1 });
  });

  it('plan parsing rejects a duplicated component key', () => {
    const parsed = parseCompositionPlanJson(
      '{"component":"button","component":"input","props":{"label":"hi"}}'
    );
    expect(parsed.request).toBeNull();
    expect(parsed.error?.code).toBe('duplicate-json-key');
    expect(parsed.error?.path).toBe('component');
  });

  it('a tokens.json with a duplicated key counts as malformed SSOT', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-dup-json-'));
    fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
    const doc = JSON.parse(
      fs.readFileSync(path.join(process.cwd(), 'tokens', 'tokens.json'), 'utf-8')
    );
    const raw = JSON.stringify(doc).replace(
      '"activeThemeId":"ocean-blue"',
      '"activeThemeId":"warm-orange","activeThemeId":"ocean-blue"'
    );
    expect(raw).toContain('warm-orange');
    fs.writeFileSync(path.join(dir, 'tokens', 'tokens.json'), raw);
    expect(findMalformedSsotFiles(dir)).toEqual(['tokens/tokens.json']);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('an MCP frame with a duplicated tool name is a parse error, not the last tool', () => {
    const frame = parseJsonRpcFrame(
      '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"search_tokens","name":"apply_theme","arguments":{"themeId":"dark-cyber"}}}'
    );
    expect(frame).not.toBeNull();
    expect(isJsonRpcResponse(frame!)).toBe(true);
    if (frame && isJsonRpcResponse(frame) && 'error' in frame) {
      expect(frame.error.code).toBe(-32700);
      expect(frame.error.message).toContain('params.name');
    }
    const ok = parseJsonRpcFrame('{"jsonrpc":"2.0","id":1,"method":"tools/list"}');
    expect(ok && !isJsonRpcResponse(ok) && ok.method).toBe('tools/list');
  });

  it('studio write bodies with duplicated keys are refused before any write', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-dup-studio-'));
    fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'css'), { recursive: true });
    fs.copyFileSync(path.join(process.cwd(), 'tokens', 'tokens.json'), path.join(dir, 'tokens', 'tokens.json'));
    fs.writeFileSync(path.join(dir, 'css', 'atom-ui.css'), ':root {}\n');
    const before = fs.readFileSync(path.join(dir, 'tokens', 'tokens.json'), 'utf-8');
    const server = startLocalTokenStudio({ port: 0, cwd: dir });
    try {
      await new Promise<void>((resolve) => server.once('listening', () => resolve()));
      const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
      const theme = await fetch(`${base}/api/studio/gateway/theme`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{"themeId":"ocean-blue","themeId":"dark-cyber"}',
      });
      expect(theme.status).toBe(400);
      expect(await theme.text()).toContain('themeId');
      const install = await fetch(`${base}/api/studio/install-components`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{"ids":["button"],"ids":["input"]}',
      });
      expect(install.status).toBe(400);
      expect(fs.existsSync(path.join(dir, 'components', 'ui', 'Input.tsx'))).toBe(false);
      expect(fs.readFileSync(path.join(dir, 'tokens', 'tokens.json'), 'utf-8')).toBe(before);
    } finally {
      server.closeAllConnections?.();
      await new Promise<void>((resolve) => server.close(() => resolve()));
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  // Remaining write/gate boundaries of the same class (2026-12-27 audit):
  // the Next token-save route, the .mcp.json merge writer, theme import,
  // doctor's SSOT check, and the manifest loader all still used raw
  // JSON.parse, so duplicates there were silently last-wins — including
  // a merge rewrite that dropped the first mcpServers block entirely.
  it('the Next token-save route refuses a duplicated key before writing', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-dup-next-'));
    const originalCwd = process.cwd();
    fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'css'), { recursive: true });
    fs.copyFileSync(path.join(originalCwd, 'tokens', 'tokens.json'), path.join(dir, 'tokens', 'tokens.json'));
    fs.writeFileSync(path.join(dir, 'css', 'atom-ui.css'), ':root {}\n');
    const before = fs.readFileSync(path.join(dir, 'tokens', 'tokens.json'), 'utf-8');
    const doc = JSON.parse(before);
    doc.updatedAt = '2099-01-01T00:00:00.000Z';
    process.chdir(dir);
    try {
      const req = new NextRequest('http://localhost:3000/api/tokens', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', host: 'localhost:3000' },
        body: `{"tokens":${JSON.stringify(doc)},"tokens":${JSON.stringify(doc)}}`,
      });
      const res = await postTokensRoute(req);
      expect(res.status).toBe(400);
      expect(fs.readFileSync(path.join(dir, 'tokens', 'tokens.json'), 'utf-8')).toBe(before);
    } finally {
      process.chdir(originalCwd);
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('merging .mcp.json refuses duplicated keys instead of dropping servers', () => {
    const dup = '{"mcpServers":{"mine":{"command":"x"}},"mcpServers":{}}';
    expect(() => mergeMcpConfig(dup)).toThrow(/mcpServers/);
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-dup-mcp-'));
    fs.writeFileSync(path.join(dir, '.mcp.json'), dup);
    expect(() => writeMcpConfig(dir)).toThrow(/mcpServers/);
    expect(fs.readFileSync(path.join(dir, '.mcp.json'), 'utf-8')).toBe(dup);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('theme import refuses a duplicated color slot', () => {
    const colors = Object.fromEntries(THEME_SLOT_KEYS.map((k) => [k, '#112233']));
    const theme = { name: 'dup', mode: 'light', colors };
    const text = JSON.stringify({ theme }).replace(
      '"primary":"#112233"',
      '"primary":"#ff0000","primary":"#112233"'
    );
    expect(parseThemeJson(text, [])).toEqual({ error: 'duplicate-json-key' });
    expect('theme' in parseThemeJson(JSON.stringify({ theme }), [])).toBe(true);
  });

  it('doctor fails a duplicated-key SSOT instead of passing it healthy', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-dup-doctor-'));
    fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'css'), { recursive: true });
    const doc = JSON.parse(
      fs.readFileSync(path.join(process.cwd(), 'tokens', 'tokens.json'), 'utf-8')
    );
    const raw = JSON.stringify(doc).replace(
      '"activeThemeId":"ocean-blue"',
      '"activeThemeId":"warm-orange","activeThemeId":"ocean-blue"'
    );
    fs.writeFileSync(path.join(dir, 'tokens', 'tokens.json'), raw);
    fs.writeFileSync(path.join(dir, 'css', 'atom-ui.css'), ':root {}\n');
    const checks = Object.fromEntries(runDoctorChecks(dir).map((c) => [c.id, c]));
    expect(checks['tokens-css'].status).toBe('fail');
    expect(checks['tokens-css'].detail).toContain('activeThemeId');
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('a manifest with duplicated keys does not load as the last registry', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-dup-manifest-'));
    const manifestPath = path.join(dir, 'atom.manifest.json');
    const manifest = fs.readFileSync(path.join(process.cwd(), 'atom.manifest.json'), 'utf-8');
    const dup = manifest.replace('"contentHash"', '"contentHash":"stale","contentHash"');
    expect(dup).not.toBe(manifest);
    fs.writeFileSync(manifestPath, dup);
    const loaded = loadAtomManifest(manifestPath);
    expect(loaded.manifest).toBeNull();
    expect(loaded.errors.join(' ')).toContain('contentHash');
    fs.rmSync(dir, { recursive: true, force: true });
  });
});

// 2026-12-27 cycle: Windows editors and PowerShell 5.1 write UTF-8 with a
// BOM by default. A BOM'd plan or tokens.json is valid authored JSON, but
// JSON.parse rejected it, so check/plan failed with "malformed" on a file
// the designer did nothing wrong to (same class as the CRLF instructions
// false-stale). One leading BOM is stripped at every authored-JSON read;
// duplicate keys behind it are still refused.
describe('UTF-8 BOM authored JSON is read, not rejected as malformed', () => {
  const BOM = '﻿';

  it('parseJsonStrict and duplicate scanning ignore one leading BOM', () => {
    expect(parseJsonStrict(`${BOM}{"x":1}`)).toEqual({ x: 1 });
    expect(findDuplicateJsonKeys(`${BOM}{"x":1,"x":2}`)).toEqual([{ path: 'x', key: 'x' }]);
    expect(() => parseJsonStrict(`${BOM}{"x":1,"x":2}`)).toThrow(/"x"/);
    expect(() => parseJsonStrict(`${BOM}${BOM}{"x":1}`)).toThrow();
  });

  it('plan parsing accepts a BOM plan and still refuses duplicates', () => {
    const ok = parseCompositionPlanJson(`${BOM}{"component":"button","props":{"children":"확인"}}`);
    expect(ok.error).toBeNull();
    const dup = parseCompositionPlanJson(
      `${BOM}{"component":"button","component":"input","props":{"children":"확인"}}`
    );
    expect(dup.error?.code).toBe('duplicate-json-key');
  });

  it('a BOM tokens.json is not malformed SSOT and a BOM manifest loads', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-bom-json-'));
    fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
    const tokens = fs.readFileSync(path.join(process.cwd(), 'tokens', 'tokens.json'), 'utf-8');
    fs.writeFileSync(path.join(dir, 'tokens', 'tokens.json'), BOM + tokens);
    expect(findMalformedSsotFiles(dir)).toEqual([]);
    const manifestPath = path.join(dir, 'atom.manifest.json');
    const manifest = fs.readFileSync(path.join(process.cwd(), 'atom.manifest.json'), 'utf-8');
    fs.writeFileSync(manifestPath, BOM + manifest);
    expect(loadAtomManifest(manifestPath).manifest).not.toBeNull();
    fs.rmSync(dir, { recursive: true, force: true });
  });
});

describe('BOM does not change the tracked-file hash', () => {
  it('normalizeLineEndingsForHash strips one BOM and CRLF together', () => {
    const lf = Buffer.from('{"a":1}\n');
    expect(normalizeLineEndingsForHash(Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), lf]))).toEqual(lf);
    expect(
      normalizeLineEndingsForHash(Buffer.from('\ufeff{"a":1}\r\n', 'utf-8'))
    ).toEqual(lf);
  });
});

// 2026-12-27 cycle: PowerShell 5.1 redirection (`> plan.json`, Out-File)
// writes UTF-16LE with a BOM by default, not UTF-8. A plan or tokens.json
// saved that way is valid authored JSON, but reading it as UTF-8 produced
// replacement characters and a cryptic "malformed/invalid-json" refusal in
// the core flow. Authored JSON bytes are decoded by BOM (UTF-16LE/BE and
// UTF-8); duplicate keys behind the encoding are still refused.
describe('UTF-16 authored JSON is read, not rejected as malformed', () => {
  const utf16le = (text: string) => Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(text, 'utf16le')]);
  const utf16be = (text: string) => {
    const le = Buffer.from(text, 'utf16le');
    const be = Buffer.alloc(le.length);
    for (let i = 0; i + 1 < le.length; i += 2) { be[i] = le[i + 1]; be[i + 1] = le[i]; }
    return Buffer.concat([Buffer.from([0xfe, 0xff]), be]);
  };

  it('parseJsonStrict decodes UTF-16LE/BE bytes and still refuses duplicates', () => {
    expect(parseJsonStrict(utf16le('{"x":"확인"}'))).toEqual({ x: '확인' });
    expect(parseJsonStrict(utf16be('{"x":1}'))).toEqual({ x: 1 });
    expect(() => parseJsonStrict(utf16le('{"x":1,"x":2}'))).toThrow(/"x"/);
  });

  it('plan parsing accepts UTF-16 plan bytes', () => {
    const ok = parseCompositionPlanJson(utf16le('{"component":"button","props":{"children":"확인"}}'));
    expect(ok.error).toBeNull();
  });

  it('a UTF-16 tokens.json is not malformed SSOT and a UTF-16 manifest loads', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-utf16-json-'));
    fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
    const tokens = fs.readFileSync(path.join(process.cwd(), 'tokens', 'tokens.json'), 'utf-8');
    fs.writeFileSync(path.join(dir, 'tokens', 'tokens.json'), utf16le(tokens));
    expect(findMalformedSsotFiles(dir)).toEqual([]);
    const manifestPath = path.join(dir, 'atom.manifest.json');
    const manifest = fs.readFileSync(path.join(process.cwd(), 'atom.manifest.json'), 'utf-8');
    fs.writeFileSync(manifestPath, utf16le(manifest));
    expect(loadAtomManifest(manifestPath).manifest).not.toBeNull();
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('UTF-16 does not change the tracked-file hash', () => {
    const lf = Buffer.from('{"a":1}\n');
    expect(normalizeLineEndingsForHash(utf16le('{"a":1}\r\n'))).toEqual(lf);
    expect(normalizeLineEndingsForHash(utf16be('{"a":1}\n'))).toEqual(lf);
  });
});
