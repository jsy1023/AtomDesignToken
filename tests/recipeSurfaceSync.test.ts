import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { RECIPES } from '../lib/services/recipes';
import { ADVANCED_HELP } from '../src/commands/help';
import { MCP_TOOLS } from '../src/mcp/handlers/definitions';

// Task 4 grew recipes 6 -> 10, but the surfaces that enumerate them
// (CLI help, MCP list_recipes description, README) still listed only
// the original six, so AI agents and users never learned ai-chat,
// onboarding-wizard, pricing, or search-results exist. The ko/ja
// READMEs also lacked the recipe command row entirely, and help
// claimed bundle --budget takes bytes while the handler reads KB.
describe('recipe enumeration surfaces stay in sync with the registry', () => {
  it('CLI help lists every registered recipe id', () => {
    for (const recipe of RECIPES) {
      expect(ADVANCED_HELP, `help missing recipe: ${recipe.id}`).toContain(recipe.id);
    }
  });

  it('MCP list_recipes description lists every registered recipe id', () => {
    const tool = MCP_TOOLS.find((t) => t.name === 'list_recipes');
    expect(tool).toBeDefined();
    for (const recipe of RECIPES) {
      expect(tool!.description, `MCP description missing recipe: ${recipe.id}`).toContain(recipe.id);
    }
  });

  it('every README documents the recipe command and README.md lists every recipe', () => {
    for (const file of ['README.md', 'README.ko.md', 'README.ja.md']) {
      const text = fs.readFileSync(path.join(process.cwd(), file), 'utf-8');
      expect(text, `${file} missing recipe command`).toContain('atomsystem recipe');
    }
    const en = fs.readFileSync(path.join(process.cwd(), 'README.md'), 'utf-8');
    for (const recipe of RECIPES) {
      expect(en, `README.md missing recipe: ${recipe.id}`).toContain(recipe.id);
    }
  });

  it('help states the bundle budget unit the handler actually reads (gzip KB)', () => {
    expect(ADVANCED_HELP).toContain('--budget=<gzipKB>');
    expect(ADVANCED_HELP).not.toContain('--budget=<bytes>');
  });
});
