// Data for the public /recipes page: every purpose-first recipe joined with
// its manifest template plan, the React code generated from that plan, and
// the CLI/MCP commands that reproduce it locally. The plan comes from
// atom.manifest.json (the same SSOT the MCP server reads), so the page can
// never show a screen the registry no longer validates.

import {
  validateCompositionRequest,
  type CompositionPlan,
} from '../../packages/figma-plugin/src/compositionPlan';
import type { AtomManifest } from './atomManifest';
import { planToReactCode } from './planCodegen';
import { RECIPES, recipeComponents, recipeTemplatePath, type Recipe } from './recipes';

export interface RecipeGalleryEntry {
  recipe: Recipe;
  /** Registered component ids the recipe installs, from the manifest. */
  components: string[];
  /** The validated composition plan, exactly as embedded in the manifest. */
  plan: CompositionPlan;
  planJson: string;
  /** React code generated from the plan by the same engine as plan --code. */
  code: string;
  nodeCount: number;
  cliCommands: string[];
  mcpTools: string[];
}

export function buildRecipeGallery(manifest: AtomManifest): RecipeGalleryEntry[] {
  return RECIPES.map((recipe) => {
    const template = manifest.templates.find((t) => t.id === recipe.templateId);
    if (!template?.plan) {
      throw new Error(
        `recipe ${recipe.id} points at template ${recipe.templateId}, which is missing from atom.manifest.json`,
      );
    }
    const result = validateCompositionRequest(template.plan, manifest);
    if (!result.plan) {
      const detail = result.report.errors.map((e) => `${e.path}: ${e.message}`).join('; ');
      throw new Error(`recipe ${recipe.id} plan no longer validates: ${detail}`);
    }
    const templatePath = recipeTemplatePath(recipe);
    return {
      recipe,
      components: recipeComponents(recipe, manifest),
      plan: result.plan,
      planJson: JSON.stringify(template.plan, null, 2),
      code: planToReactCode(result.plan, manifest),
      nodeCount: result.report.nodeCount,
      cliCommands: [
        `npx atomsystem recipe ${recipe.id} --apply`,
        `npx atomsystem plan --code ${templatePath}`,
        `npx atomsystem plan --check ${templatePath}`,
      ],
      mcpTools: [
        `get_recipe { "id": "${recipe.id}" }`,
        'validate_plan { "plan": <plan.json> }',
        'generate_code_from_plan { "plan": <plan.json>, "format": "react" }',
      ],
    };
  });
}

export interface PlanPlaygroundResult {
  ok: boolean;
  /** JSON syntax error, when the edited text is not JSON at all. */
  parseError: string | null;
  errors: { path: string; code: string; message: string; suggestion?: string }[];
  nodeCount: number;
  usedComponents: string[];
  /** Generated React code; only present when the plan validates. */
  code: string | null;
}

/** The /recipes playground: validate edited plan JSON against the manifest
 *  and generate code only from a valid plan (same rule as the MCP tool). */
export function runPlanPlayground(planText: string, manifest: AtomManifest): PlanPlaygroundResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(planText);
  } catch (error) {
    return {
      ok: false,
      parseError: error instanceof Error ? error.message : String(error),
      errors: [],
      nodeCount: 0,
      usedComponents: [],
      code: null,
    };
  }
  const result = validateCompositionRequest(parsed, manifest);
  return {
    ok: Boolean(result.plan),
    parseError: null,
    errors: result.report.errors,
    nodeCount: result.report.nodeCount,
    usedComponents: result.report.usedComponents.map((c) => c.id),
    code: result.plan ? planToReactCode(result.plan, manifest) : null,
  };
}
