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
import { planToCode, type PlanCodeFormat } from './planCodegen';

export type { PlanCodeFormat };
import { RECIPES, recipeComponents, recipeTemplatePath, type Recipe } from './recipes';
import { stripUtf8Bom } from '../../packages/figma-plugin/src/strictJson';

export interface RecipeGalleryEntry {
  recipe: Recipe;
  /** Registered component ids the recipe installs, from the manifest. */
  components: string[];
  /** The validated composition plan, exactly as embedded in the manifest. */
  plan: CompositionPlan;
  planJson: string;
  /** React code generated from the plan by the same engine as plan --code. */
  code: string;
  /** The same plan generated in every supported format (React/HTML/Vue). */
  codes: Record<PlanCodeFormat, string>;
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
      code: planToCode(result.plan, manifest, 'react'),
      codes: {
        react: planToCode(result.plan, manifest, 'react'),
        html: planToCode(result.plan, manifest, 'html'),
        vue: planToCode(result.plan, manifest, 'vue'),
      },
      nodeCount: result.report.nodeCount,
      cliCommands: [
        `npx atomsystem recipe ${recipe.id} --apply`,
        `npx atomsystem plan --code ${templatePath}`,
        `npx atomsystem plan --check ${templatePath}`,
      ],
      mcpTools: [
        `get_recipe { "id": "${recipe.id}" }`,
        'validate_plan { "plan": <plan.json> }',
        'generate_code_from_plan { "plan": <plan.json>, "format": "react|html|vue" }',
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
  /** Generated code in the requested format; only when the plan validates. */
  code: string | null;
  format: PlanCodeFormat;
  /** The validated plan itself, so the playground preview re-renders live
   * from the exact plan that passed validation. Null when invalid. */
  plan: CompositionPlan | null;
}

/** Lightweight manifest for the browser playground: validation, plan fix
 * and codegen only read component ids/props/variants/types/statuses/slots,
 * token ids and the content hash. The full atom.manifest.json also carries
 * per-component token bindings, source hashes, template plan bodies and
 * file hashes (~135KB) that the client never needs, so the server strips
 * them before handing data to the client component. The original
 * contentHash is kept, so playground validation passes
 * trustedDerivedManifest and generated code carries the same manifest
 * hash the CLI would print. */
export function buildPlaygroundManifest(manifest: AtomManifest): AtomManifest {
  return {
    ...manifest,
    components: manifest.components.map((component) => ({
      ...component,
      sourceHash: null,
      tokenBindings: {},
      tokenRefs: [],
    })),
    templates: [],
    hashes: {},
  };
}

/** The /recipes playground: validate edited plan JSON against the manifest
 *  and generate code only from a valid plan (same rule as the MCP tool). */
export function runPlanPlayground(
  planText: string,
  manifest: AtomManifest,
  format: PlanCodeFormat = 'react',
): PlanPlaygroundResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(stripUtf8Bom(planText));
  } catch (error) {
    return {
      ok: false,
      parseError: error instanceof Error ? error.message : String(error),
      errors: [],
      nodeCount: 0,
      usedComponents: [],
      code: null,
      format,
      plan: null,
    };
  }
  const result = validateCompositionRequest(parsed, manifest, { trustedDerivedManifest: true });
  return {
    ok: Boolean(result.plan),
    parseError: null,
    errors: result.report.errors,
    nodeCount: result.report.nodeCount,
    usedComponents: result.report.usedComponents.map((c) => c.id),
    code: result.plan ? planToCode(result.plan, manifest, format) : null,
    format,
    plan: result.plan ?? null,
  };
}
