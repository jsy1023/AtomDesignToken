import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { readAtomManifest } from '../lib/services/atomManifest';
import {
  RECIPES,
  formatRecipeDetailLines,
  formatRecipeListLines,
  recipeComponents,
  resolveRecipe,
} from '../lib/services/recipes';

const root = path.resolve(__dirname, '..');
const manifest = readAtomManifest(root)!;

describe('purpose-first recipes', () => {
  it('every recipe points at a registered template with registered components only', () => {
    const registered = new Set(manifest.components.map((c) => c.id));
    const templateIds = new Set(manifest.templates.map((t) => t.id));
    for (const recipe of RECIPES) {
      expect(templateIds.has(recipe.templateId), recipe.id).toBe(true);
      const components = recipeComponents(recipe, manifest);
      expect(components.length, recipe.id).toBeGreaterThan(0);
      for (const id of components) expect(registered.has(id), `${recipe.id}:${id}`).toBe(true);
    }
  });

  it('resolves purpose words and aliases, not only ids', () => {
    expect(resolveRecipe('login')?.id).toBe('login');
    expect(resolveRecipe('로그인')?.id).toBe('login');
    expect(resolveRecipe('관리자')?.id).toBe('admin-list');
    expect(resolveRecipe('list-detail')?.id).toBe('admin-list');
    expect(resolveRecipe('모바일 상세')?.id).toBe('mobile-detail');
    expect(resolveRecipe('nope')).toBeNull();
  });

  it('list and detail show purpose, components, template and next commands', () => {
    const list = formatRecipeListLines().join('\n');
    for (const recipe of RECIPES) expect(list).toContain(recipe.id);
    const detail = formatRecipeDetailLines(resolveRecipe('login')!, manifest).join('\n');
    expect(detail).toContain('templates/login.template.json');
    expect(detail).toContain('recipe login --apply');
    expect(detail).toContain('plan --code');
    expect(detail).toContain('button');
  });

  it('cli exposes recipe in help, flags and dispatch', () => {
    const cli = [fs.readFileSync(path.join(root, 'src/cli.ts'), 'utf-8'), ...fs.readdirSync(path.join(root, 'src/commands')).map((f) => fs.readFileSync(path.join(root, 'src/commands', f), 'utf-8'))].join('\n');
    expect(cli).toContain("recipe [id] [--apply]");
    expect(cli).toContain("case 'recipe':");
    expect(cli).toContain("recipe: { bool: ['--apply'");
  });
});
