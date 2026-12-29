import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';
import { callMcpTool, readMcpResource } from '../src/mcp/tools';
import { getMcpPrompt } from '../src/mcp/prompts';

const REPO = path.resolve(__dirname, '..');
const cli = path.join(REPO, 'src', 'cli.ts');

// A semantic edit the active preset overrides: check/build:tokens/doctor
// already refuse, but the MCP surfaces an AI agent assembles through
// still blessed it — search_tokens returned the overridden #7c3aed as
// resolvedValue for --atom-color-primary (the rendered CSS uses the
// ocean-blue preset blue.600), get_project_status/audit reported no
// issue, and the tokens --contrast CI gate passed. The agent would
// build and report a prototype in a brand color that never renders.
function divergedProject(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-mcp-divergence-'));
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  const ssot = JSON.parse(fs.readFileSync(path.join(REPO, 'tokens', 'tokens.json'), 'utf-8'));
  ssot.theme.semantic.primary.$value = '#7c3aed';
  fs.writeFileSync(path.join(dir, 'tokens', 'tokens.json'), JSON.stringify(ssot));
  fs.copyFileSync(path.join(REPO, 'atom.manifest.json'), path.join(dir, 'atom.manifest.json'));
  fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'src', 'page.tsx'), 'export const Page = () => null;\n');
  return dir;
}

describe('semantic/preset divergence refuses MCP assembly surfaces', () => {
  it('registry-derived tools/resources/prompts refuse; status/audit report', () => {
    const dir = divergedProject();
    try {
      for (const [name, args] of [
        ['search_tokens', { query: 'primary' }],
        ['validate_plan', { plan: { nodes: [] } }],
        ['generate_code_from_plan', { plan: { nodes: [] } }],
      ] as const) {
        expect(() => callMcpTool(dir, name, { ...args }), name).toThrow(/theme\.semantic\.primary/);
      }
      expect(() => readMcpResource(dir, 'atomsystem://manifest')).toThrow(/theme\.semantic\.primary/);
      // The raw SSOT stays readable so the agent can inspect/fix it.
      expect(readMcpResource(dir, 'atomsystem://tokens').text).toContain('#7c3aed');

      const status = callMcpTool(dir, 'get_project_status').payload as any;
      expect(JSON.stringify(status.semanticPresetDivergence)).toContain('theme.semantic.primary');
      const audit = callMcpTool(dir, 'audit_project', { targetDir: 'src' }).payload as any;
      expect(JSON.stringify(audit.semanticPresetDivergence)).toContain('theme.semantic.primary');

      expect(() =>
        getMcpPrompt('build_homepage', {}, {
          componentCount: 52,
          tokenCount: 180,
          themePresetCount: 82,
          activeThemeId: 'ocean-blue',
          recipeIds: [],
          semanticPresetDivergence: status.semanticPresetDivergence,
        }),
      ).toThrow(/theme\.semantic\.primary/);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('tokens --contrast CI gate fails instead of passing the diverged SSOT', () => {
    const dir = divergedProject();
    try {
      const r = runCli([cli, 'tokens', '--contrast'], { cwd: dir, encoding: 'utf-8', timeout: 30000 });
      expect(r.status).toBe(1);
      expect(`${r.stdout}\n${r.stderr}`).toContain('theme.semantic.primary');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('a valid SSOT is unaffected', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-mcp-valid-'));
    try {
      fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
      fs.copyFileSync(path.join(REPO, 'tokens', 'tokens.json'), path.join(dir, 'tokens', 'tokens.json'));
      const status = callMcpTool(dir, 'get_project_status').payload as any;
      expect(status.semanticPresetDivergence).toEqual([]);
      const search = callMcpTool(dir, 'search_tokens', { query: '--atom-color-primary', limit: 3 }).payload as any;
      expect(search.tokens.some((t: any) => t.id === '--atom-color-primary')).toBe(true);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
