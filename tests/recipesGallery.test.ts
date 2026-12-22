import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { AtomManifest } from '@/lib/services/atomManifest';
import { RECIPES } from '@/lib/services/recipes';
import {
  buildPlaygroundManifest,
  buildRecipeGallery,
  runPlanPlayground,
} from '@/lib/services/recipeGallery';
import { PLAN_PREVIEW_COMPONENT_IDS } from '@/components/recipes/PlanPreview';

const root = process.cwd();
const manifest = JSON.parse(
  readFileSync(join(root, 'atom.manifest.json'), 'utf8'),
) as AtomManifest;
const messages = ['ko', 'en', 'ja'].map((l) =>
  JSON.parse(readFileSync(join(root, `messages/${l}.json`), 'utf8')),
);

function keys(obj: unknown, prefix = ''): string[] {
  if (!obj || typeof obj !== 'object') return [prefix];
  return Object.entries(obj as Record<string, unknown>).flatMap(([k, v]) =>
    keys(v, prefix ? `${prefix}.${k}` : k),
  );
}

describe('Phase 2 /recipes gallery + plan playground', () => {
  it('builds every recipe from manifest template plans that still validate', () => {
    const entries = buildRecipeGallery(manifest);
    expect(entries.map((e) => e.recipe.id)).toEqual(RECIPES.map((r) => r.id));
    expect(entries).toHaveLength(RECIPES.length);
    for (const entry of entries) {
      const template = manifest.templates.find((t) => t.id === entry.recipe.templateId);
      expect(template, entry.recipe.id).toBeTruthy();
      expect(entry.components).toEqual(template!.componentRefs);
      expect(entry.nodeCount).toBeGreaterThan(0);
      expect(JSON.parse(entry.planJson).id).toBe(entry.recipe.templateId);
      expect(entry.code).toContain("from '@/components/ui/");
      expect(entry.cliCommands[0]).toBe(`npx atomsystem recipe ${entry.recipe.id} --apply`);
      expect(entry.mcpTools[0]).toContain('get_recipe');
    }
  });

  it('has a public /recipes page rendering the gallery with the site header', () => {
    const pagePath = join(root, 'app/[locale]/recipes/page.tsx');
    expect(existsSync(pagePath)).toBe(true);
    const page = readFileSync(pagePath, 'utf8');
    expect(page).toContain('RecipeGallery');
    expect(page).toContain('Header');
    expect(page).not.toContain('LocalOnlyGuard');
  });

  it('gallery offers preview/plan/code/CLI-MCP tabs and a validating playground', () => {
    const gallery = readFileSync(join(root, 'components/recipes/RecipeGallery.tsx'), 'utf8');
    for (const marker of [
      'recipe-gallery-search',
      'data-recipe-card',
      'recipe-preview',
      'recipe-plan-json',
      'recipe-generated-code',
      'plan-playground-input',
      'runPlanPlayground',
      'fixCompositionPlan',
    ]) {
      expect(gallery, marker).toContain(marker);
    }
    const preview = readFileSync(join(root, 'components/recipes/PlanPreview.tsx'), 'utf8');
    expect(preview).toContain("from '@/components/ui'");
    // Sprint 3: format switchers + copy in both surfaces, live preview,
    // and no full-manifest import in the client component.
    for (const marker of [
      'recipe-code-format',
      'recipe-code-copy',
      'plan-playground-format',
      'plan-playground-copy',
      'plan-playground-preview',
    ]) {
      expect(gallery, marker).toContain(marker);
    }
    expect(gallery).not.toMatch(/from\s+['"][^'"]*atom\.manifest\.json['"]/);
    expect(gallery).not.toMatch(/shadow-(xs|sm|md|lg|xl|2xl|inner)/);
    expect(preview).not.toMatch(/shadow-(xs|sm|md|lg|xl|2xl|inner)/);
  });

  it('PlanPreview renders every registered component with its real component', () => {
    expect([...PLAN_PREVIEW_COMPONENT_IDS].sort()).toEqual(
      manifest.components.map((c) => c.id).sort(),
    );
    const preview = readFileSync(join(root, 'components/recipes/PlanPreview.tsx'), 'utf8');
    for (const id of PLAN_PREVIEW_COMPONENT_IDS) {
      expect(preview, id).toContain(`case '${id}':`);
    }
  });

  it('generates React, HTML and Vue code for every recipe', () => {
    for (const entry of buildRecipeGallery(manifest)) {
      expect(entry.codes.react).toBe(entry.code);
      expect(entry.codes.react).toContain("from '@/components/ui/");
      expect(entry.codes.html).toContain('--format=html');
      expect(entry.codes.html).toContain('atom-');
      expect(entry.codes.vue).toContain('--format=vue');
      expect(entry.codes.vue).toContain('<template>');
    }
  });

  it('playground manifest is lightweight and still validates + generates', () => {
    const light = buildPlaygroundManifest(manifest);
    expect(JSON.stringify(light).length).toBeLessThan(JSON.stringify(manifest).length / 2);
    expect(light.templates).toEqual([]);
    expect(light.hashes).toEqual({});
    for (const component of light.components) {
      expect(component.tokenBindings).toEqual({});
      expect(component.sourceHash).toBeNull();
    }
    // Original hash is preserved so generated code matches the CLI.
    expect(light.contentHash).toBe(manifest.contentHash);
    const [login] = buildRecipeGallery(manifest);
    for (const format of ['react', 'html', 'vue'] as const) {
      const result = runPlanPlayground(login.planJson, light, format);
      expect(result.ok, format).toBe(true);
      expect(result.format).toBe(format);
      expect(result.plan?.root).toBeTruthy();
      expect(result.code).toContain(manifest.contentHash.slice(0, 12));
    }
    const invalid = runPlanPlayground('{"root":{"component":"nope"}}', light);
    expect(invalid.ok).toBe(false);
    expect(invalid.plan).toBeNull();
    expect(invalid.code).toBeNull();
  });

  it('playground generates code only from a valid plan', () => {
    const [login] = buildRecipeGallery(manifest);
    const ok = runPlanPlayground(login.planJson, manifest);
    expect(ok.ok).toBe(true);
    expect(ok.code).toContain('Button');
    expect(ok.usedComponents).toContain('button');

    const broken = JSON.parse(login.planJson);
    broken.root.children[0].children.push({ component: 'not-a-component' });
    const invalid = runPlanPlayground(JSON.stringify(broken), manifest);
    expect(invalid.ok).toBe(false);
    expect(invalid.code).toBeNull();
    expect(invalid.errors.length).toBeGreaterThan(0);

    const syntax = runPlanPlayground('{nope', manifest);
    expect(syntax.ok).toBe(false);
    expect(syntax.parseError).toBeTruthy();
    expect(syntax.code).toBeNull();
  });

  it('keeps recipes i18n keys identical across ko/en/ja, one item per recipe', () => {
    const [ko, en, ja] = messages.map((m) => keys(m.recipes).sort());
    expect(en).toEqual(ko);
    expect(ja).toEqual(ko);
    for (const message of messages) {
      expect(Object.keys(message.recipes.items).sort()).toEqual(
        RECIPES.map((r) => r.id).sort(),
      );
    }
  });
});
