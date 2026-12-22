// MCP id arguments normalized inconsistently: get_recipe and
// install_components trim and case-fold (" Landing-SaaS ", "BUTTON"
// resolve), but get_component_spec rejected "Button"/" dialog " (the
// dialog alias install_components accepts), apply_theme rejected
// " Ocean-Blue ", audit_project treated " src " as a missing directory,
// and search_tokens " primary " ranked a palette token first because
// the untrimmed needle never matched --atom-color-primary.
import { describe, expect, it } from 'vitest';
import { callMcpTool } from '../src/mcp/tools';

const REPO = process.cwd();

function payload(name: string, args: Record<string, unknown>): any {
  return callMcpTool(REPO, name, args).payload;
}

describe('MCP id argument normalization', () => {
  it('get_component_spec trims, case-folds, and resolves add aliases', () => {
    expect(payload('get_component_spec', { id: ' Button ' }).id).toBe('button');
    expect(payload('get_component_spec', { id: 'dialog' }).id).toBe('modal');
  });

  it('apply_theme trims and case-folds the preset id', () => {
    const result = payload('apply_theme', { themeId: ' Ocean-Blue ', dryRun: true });
    expect(result.themeId).toBe('ocean-blue');
  });

  it('search_tokens trims the query so exact-id ranking still applies', () => {
    const result = payload('search_tokens', { query: ' primary ', limit: 5 });
    expect(result.tokens[0].id).toBe('--atom-color-primary');
  });

  it('list_components trims the query', () => {
    const result = payload('list_components', { query: ' button ' });
    expect(result.components.map((c: any) => c.id)).toContain('button');
  });

  it('audit_project trims targetDir', () => {
    const result = payload('audit_project', { targetDir: ' lib ' });
    expect(result.targetDir).toBe('lib');
  });
});
