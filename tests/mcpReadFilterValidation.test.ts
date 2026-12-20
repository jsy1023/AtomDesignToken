// MCP read-tool filter values were matched exactly and silently: the
// advertised list_components example category "form" returned 0 components
// (registered categories are "Form"/"Forms"), and a typo'd category, token
// tier, or token family also returned an empty success, so an agent could
// not tell "nothing exists" from "the filter was wrong". Fractional
// limit/threshold were silently truncated/floored too.
import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { callMcpTool } from '../src/mcp/tools';

const REPO = process.cwd();
const dirs: string[] = [];

function copyFixture(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atomsystem-mcp-filters-'));
  dirs.push(dir);
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  fs.copyFileSync(path.join(REPO, 'tokens/tokens.json'), path.join(dir, 'tokens/tokens.json'));
  fs.cpSync(path.join(REPO, 'templates'), path.join(dir, 'templates'), { recursive: true });
  fs.copyFileSync(path.join(REPO, 'atom.manifest.json'), path.join(dir, 'atom.manifest.json'));
  return dir;
}

afterEach(() => {
  for (const dir of dirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

describe('MCP read filter validation', () => {
  it('list_components accepts the documented lowercase category', () => {
    const dir = copyFixture();
    const lower = callMcpTool(dir, 'list_components', { category: 'form' }).payload as {
      total: number;
      components: { id: string; category: string }[];
    };
    const exact = callMcpTool(dir, 'list_components', { category: 'Form' }).payload as {
      total: number;
    };
    expect(lower.total).toBeGreaterThan(0);
    expect(lower.total).toBe(exact.total);
    expect(lower.components.every((c) => c.category === 'Form')).toBe(true);
  });

  it('list_components rejects an unknown category instead of returning empty success', () => {
    const dir = copyFixture();
    expect(() => callMcpTool(dir, 'list_components', { category: 'from' })).toThrow(
      /Unknown category "from".*Did you mean "Form"\?.*Known categories:/,
    );
    expect(() => callMcpTool(dir, 'list_components', { category: '  ' })).toThrow(
      /"category" must be a non-empty string/,
    );
  });

  it('search_tokens rejects an unknown tier instead of returning empty success', () => {
    const dir = copyFixture();
    expect(() => callMcpTool(dir, 'search_tokens', { tier: 'Theme' })).toThrow(/"tier"/);
    expect(() => callMcpTool(dir, 'search_tokens', { tier: 'bogus' })).toThrow(
      /palette, theme, components/,
    );
    const ok = callMcpTool(dir, 'search_tokens', { tier: 'theme', limit: 5 }).payload as {
      total: number;
      tokens: { tier: string }[];
    };
    expect(ok.total).toBeGreaterThan(0);
    expect(ok.tokens.every((t) => t.tier === 'theme')).toBe(true);
  });

  it('search_tokens matches token family case-insensitively and rejects unknown families', () => {
    const dir = copyFixture();
    const lower = callMcpTool(dir, 'search_tokens', { category: 'blue' }).payload as {
      total: number;
    };
    const upper = callMcpTool(dir, 'search_tokens', { category: 'Blue' }).payload as {
      total: number;
    };
    expect(lower.total).toBeGreaterThan(0);
    expect(upper.total).toBe(lower.total);
    expect(() => callMcpTool(dir, 'search_tokens', { category: 'bogus' })).toThrow(
      /Unknown token family "bogus".*Known families:/,
    );
  });

  it('fractional limit/threshold are rejected instead of silently truncated', () => {
    const dir = copyFixture();
    expect(() => callMcpTool(dir, 'search_tokens', { limit: 1.5 })).toThrow(
      /"limit" must be an integer/,
    );
    expect(() => callMcpTool(dir, 'get_feedback_report', { threshold: 1.5 })).toThrow(
      /"threshold" must be an integer/,
    );
  });
});
