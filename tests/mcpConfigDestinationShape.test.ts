import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { appendJudgment } from '../lib/services/judgmentFeedback';
import { writeMcpConfig } from '../src/mcp/handlers/config';

// Destination-shape pattern, last writers: writeMcpConfig read .mcp.json
// directly, so a directory there crashed `mcp --write-config` with a raw
// EISDIR message; appendJudgment mkdir'd .atomsystem without checking, so
// a regular file there crashed record_judgment with a raw ENOTDIR/EEXIST
// stack instead of naming the blocked path.
describe('mcp config / judgment log destination shape', () => {
  const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'atom-dest-shape-'));

  it('writeMcpConfig refuses a directory at .mcp.json, naming it', () => {
    const dir = tmp();
    fs.mkdirSync(path.join(dir, '.mcp.json'));
    expect(() => writeMcpConfig(dir)).toThrow(/\.mcp\.json exists but is not a regular file/);
    expect(fs.readdirSync(path.join(dir, '.mcp.json'))).toEqual([]);
  });

  it('writeMcpConfig still creates and merges a regular .mcp.json', () => {
    const dir = tmp();
    expect(writeMcpConfig(dir).created).toBe(true);
    const merged = JSON.parse(fs.readFileSync(path.join(dir, '.mcp.json'), 'utf-8'));
    expect(merged.mcpServers.atomsystem.command).toBe('npx');
    expect(writeMcpConfig(dir).created).toBe(false);
  });

  it('appendJudgment refuses a regular file at .atomsystem, naming it', () => {
    const dir = tmp();
    fs.writeFileSync(path.join(dir, '.atomsystem'), 'not a directory');
    expect(() => appendJudgment(dir, { subject: 's', decision: 'approve' }))
      .toThrow(/\.atomsystem exists but is not a directory/);
    expect(fs.readFileSync(path.join(dir, '.atomsystem'), 'utf-8')).toBe('not a directory');
  });

  it('appendJudgment refuses a directory at the log path, naming it', () => {
    const dir = tmp();
    fs.mkdirSync(path.join(dir, '.atomsystem', 'judgments.json'), { recursive: true });
    expect(() => appendJudgment(dir, { subject: 's', decision: 'approve' }))
      .toThrow(/judgments\.json exists but is not a regular file/);
  });

  it('appendJudgment still records into a fresh project', () => {
    const dir = tmp();
    const result = appendJudgment(dir, { subject: 's', decision: 'approve' });
    expect(result.total).toBe(1);
    expect(fs.existsSync(path.join(dir, '.atomsystem', 'judgments.json'))).toBe(true);
  });
});
