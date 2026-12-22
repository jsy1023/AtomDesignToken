// MCP read tools presented the baseline registry as the project's truth
// when tokens/tokens.json was malformed: custom components/tokens silently
// vanished from list_components/search_tokens, plans validated against
// defaults, and get_project_status never named the broken file. Writes
// already refuse (executionHandlers); registry-derived reads must refuse
// too, while status/audit report the malformed file so agents can fix it.
import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { callMcpTool, readMcpResource } from '../src/mcp/tools';
import { getMcpPrompt } from '../src/mcp/prompts';

function brokenProject(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-mcp-malformed-'));
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'tokens', 'tokens.json'), '{"custom": "my-theme",,,BROKEN');
  fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'src', 'page.tsx'), 'export const Page = () => null;\n');
  return dir;
}

describe('MCP reads refuse a malformed SSOT instead of serving defaults', () => {
  it('registry-derived tools throw naming tokens/tokens.json', () => {
    const dir = brokenProject();
    try {
      for (const [name, args] of [
        ['list_components', {}],
        ['get_component_spec', { id: 'button' }],
        ['search_tokens', { query: 'primary' }],
        ['list_recipes', {}],
        ['get_recipe', { id: 'landing-saas' }],
        ['validate_plan', { plan: { nodes: [] } }],
        ['fix_plan', { plan: { nodes: [] } }],
        ['generate_code_from_plan', { plan: { nodes: [] } }],
      ] as const) {
        expect(() => callMcpTool(dir, name, { ...args }), name).toThrow(/tokens\/tokens\.json/);
      }
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('get_project_status and audit_project report the malformed file', () => {
    const dir = brokenProject();
    try {
      const status = callMcpTool(dir, 'get_project_status').payload as any;
      expect(status.malformedSsotFiles).toEqual(['tokens/tokens.json']);
      const audit = callMcpTool(dir, 'audit_project', { targetDir: 'src' }).payload as any;
      expect(audit.malformedSsotFiles).toEqual(['tokens/tokens.json']);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('manifest/guidelines resources refuse; tokens resource stays raw', () => {
    const dir = brokenProject();
    try {
      expect(() => readMcpResource(dir, 'atomsystem://manifest')).toThrow(/tokens\/tokens\.json/);
      expect(() => readMcpResource(dir, 'atomsystem://guidelines')).toThrow(/tokens\/tokens\.json/);
      expect(readMcpResource(dir, 'atomsystem://tokens').text).toContain('BROKEN');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('workflow prompts refuse instead of seeding baseline counts', () => {
    expect(() =>
      getMcpPrompt('build_homepage', {}, {
        componentCount: 1,
        tokenCount: 1,
        themePresetCount: 0,
        activeThemeId: null,
        recipeIds: [],
        malformedSsotFiles: ['tokens/tokens.json'],
      }),
    ).toThrow(/tokens\/tokens\.json/);
  });

  it('a valid SSOT is unaffected', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-mcp-valid-'));
    try {
      fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
      fs.copyFileSync(
        path.join(process.cwd(), 'tokens', 'tokens.json'),
        path.join(dir, 'tokens', 'tokens.json'),
      );
      const status = callMcpTool(dir, 'get_project_status').payload as any;
      expect(status.malformedSsotFiles).toEqual([]);
      const list = callMcpTool(dir, 'list_components', { query: 'button' }).payload as any;
      expect(list.components.map((c: any) => c.id)).toContain('button');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
