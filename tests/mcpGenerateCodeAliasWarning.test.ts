import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planHandlers } from '../src/mcp/handlers/planHandlers';
import { readHandlers } from '../src/mcp/handlers/readHandlers';

// init creates no tsconfig, so a fresh project's generated
// '@/components/ui/*' imports do not resolve. The CLI plan --code warns
// about the missing @/* alias (stderr + code header); the MCP
// generate_code_from_plan tool must warn the same way, or an agent
// following the MCP workflow installs the missing components, writes the
// code, and only learns from a bare TS2307 that every import is broken.
function projectIn(cwd: string) {
  const manifest = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'atom.manifest.json'), 'utf-8'),
  ) as AtomManifest;
  return { cwd, manifest, tokens: {} } as never;
}

const PLAN = { id: 'x', root: { component: 'button', props: { children: '예약' } } };

function generate(cwd: string, format?: string) {
  return planHandlers.generate_code_from_plan(projectIn(cwd), {
    plan: PLAN,
    ...(format ? { format } : {}),
  }) as { valid: boolean; code: string; warnings?: string[] };
}

describe('MCP generate_code_from_plan @/* alias warning', () => {
  it('warns in warnings and the code header when tsconfig has no @/* alias', () => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-mcp-alias-'));
    const result = generate(cwd);
    expect(result.valid).toBe(true);
    expect(result.code).toContain("from '@/components/ui/Button'");
    expect(result.code).toContain('tsconfig path alias');
    expect(result.warnings?.join('\n')).toContain('@/components/ui/*');
    expect(result.warnings?.join('\n')).toContain('"@/*": ["./*"]');
  });

  it('warns when @/* points at src/ instead of the project root', () => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-mcp-alias-'));
    fs.writeFileSync(
      path.join(cwd, 'tsconfig.json'),
      JSON.stringify({ compilerOptions: { baseUrl: '.', paths: { '@/*': ['./src/*'] } } }),
    );
    const result = generate(cwd);
    expect(result.code).toContain('tsconfig path alias');
    expect(result.warnings?.join('\n')).toContain('@/components/ui/*');
  });

  it('does not warn when @/* maps to the project root', () => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-mcp-alias-'));
    fs.writeFileSync(
      path.join(cwd, 'tsconfig.json'),
      JSON.stringify({ compilerOptions: { baseUrl: '.', paths: { '@/*': ['./*'] } } }),
    );
    const result = generate(cwd);
    expect(result.code).not.toContain('tsconfig path alias');
    expect(result.warnings ?? []).toEqual([]);
  });

  it('does not warn for html output, which has no @/ imports', () => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-mcp-alias-'));
    const result = generate(cwd, 'html');
    expect(result.code).not.toContain('tsconfig path alias');
    expect(result.warnings ?? []).toEqual([]);
  });
});

// The other project-aware MCP surfaces that hand out generated React code
// with '@/components/ui/*' imports must warn the same way: get_recipe's
// generatedCode and get_component_spec's exampleCode are copy-paste code
// for the agent, and neither carried the alias warning.
describe('MCP read tools @/* alias warning', () => {
  it('get_recipe warns in warnings and the generatedCode header', () => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-mcp-alias-'));
    const result = readHandlers.get_recipe(projectIn(cwd), { id: 'login' }) as {
      generatedCode: string | null;
      warnings?: string[];
    };
    expect(result.generatedCode).toContain("from '@/components/ui/");
    expect(result.generatedCode).toContain('tsconfig path alias');
    expect(result.warnings?.join('\n')).toContain('@/components/ui/*');
    expect(result.warnings?.join('\n')).toContain('"@/*": ["./*"]');
  });

  it('get_component_spec warns in warnings and the exampleCode header', () => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-mcp-alias-'));
    const result = readHandlers.get_component_spec(projectIn(cwd), { id: 'button' }) as {
      exampleCode: string | null;
      warnings?: string[];
    };
    expect(result.exampleCode).toContain("from '@/components/ui/Button'");
    expect(result.exampleCode).toContain('tsconfig path alias');
    expect(result.warnings?.join('\n')).toContain('@/components/ui/*');
  });

  it('does not warn when @/* maps to the project root', () => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-mcp-alias-'));
    fs.writeFileSync(
      path.join(cwd, 'tsconfig.json'),
      JSON.stringify({ compilerOptions: { baseUrl: '.', paths: { '@/*': ['./*'] } } }),
    );
    const recipe = readHandlers.get_recipe(projectIn(cwd), { id: 'login' }) as {
      generatedCode: string | null;
      warnings?: string[];
    };
    expect(recipe.generatedCode).not.toContain('tsconfig path alias');
    expect((recipe.warnings ?? []).join('\n')).not.toContain('@/components/ui/*');
    const spec = readHandlers.get_component_spec(projectIn(cwd), { id: 'button' }) as {
      exampleCode: string | null;
      warnings?: string[];
    };
    expect(spec.exampleCode).not.toContain('tsconfig path alias');
    expect((spec.warnings ?? []).join('\n')).not.toContain('@/components/ui/*');
  });
});
