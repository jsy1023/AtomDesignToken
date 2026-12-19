import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { MCP_TOOLS } from '../src/mcp/tools';

// 1219 Task 5: src/mcp/tools.ts is a facade; domain handlers, definitions,
// config, and shared guards live in src/mcp/handlers/*, each <=500 lines.
describe('mcp tools module split (1219 Task 5)', () => {
  const root = process.cwd();
  const lineCount = (rel: string) =>
    fs.readFileSync(path.join(root, rel), 'utf8').split('\n').length;

  it('keeps the facade and every handler module at or under 500 lines', () => {
    for (const rel of [
      'src/mcp/tools.ts',
      'src/mcp/handlers/shared.ts',
      'src/mcp/handlers/readHandlers.ts',
      'src/mcp/handlers/planHandlers.ts',
      'src/mcp/handlers/executionHandlers.ts',
      'src/mcp/handlers/definitions.ts',
      'src/mcp/handlers/config.ts',
    ]) {
      expect(lineCount(rel), rel).toBeLessThanOrEqual(500);
    }
  });

  it('advertises exactly the dispatched tools, in order', () => {
    const facade = fs.readFileSync(path.join(root, 'src/mcp/tools.ts'), 'utf8');
    expect(facade).toContain('...readHandlers');
    expect(facade).toContain('...planHandlers');
    expect(facade).toContain('...executionHandlers');
    expect(MCP_TOOLS.map((t) => t.name)).toEqual([
      'get_project_status',
      'list_components',
      'get_component_spec',
      'search_tokens',
      'list_recipes',
      'get_recipe',
      'validate_plan',
      'fix_plan',
      'generate_code_from_plan',
      'audit_project',
      'apply_theme',
      'install_components',
      'run_doctor',
      'record_judgment',
      'get_feedback_report',
    ]);
  });
});
