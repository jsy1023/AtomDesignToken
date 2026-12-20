// MCP workflow prompts (Sprint 4): reusable, tool-driven playbooks the
// host agent can pull via prompts/list + prompts/get. Prompt text is
// built from the live project context (counts/ids re-read on every get)
// so it never hardcodes registry sizes that drift as the system grows.

import type { McpPromptDefinition } from './protocol';
import { nearestName } from '../../packages/figma-plugin/src/nameSuggestion';

export interface McpPromptContext {
  componentCount: number;
  tokenCount: number;
  themePresetCount: number;
  activeThemeId: string | null;
  recipeIds: string[];
}

export interface McpPromptMessage {
  role: 'user';
  content: { type: 'text'; text: string };
}

export class McpPromptError extends Error {}

const arg = (name: string, description: string, required = false) => ({
  name,
  description,
  ...(required ? { required: true } : {}),
});

export const MCP_PROMPTS: McpPromptDefinition[] = [
  {
    name: 'build_screen_from_recipe',
    description:
      'Build a screen from a registered recipe: discover the recipe, validate a composition plan, generate code, install the components it needs.',
    arguments: [
      arg('recipeId', 'Recipe id to start from (see list_recipes); omit to pick by goal.'),
      arg('goal', 'What the screen must accomplish, in the user\'s words.'),
      arg('format', 'Code format to generate: react (default), html, or vue.'),
    ],
  },
  {
    name: 'audit_and_fix_hardcoding',
    description:
      'Audit the project for hardcoded colors/spacing, raw HTML tags, contrast and drift, then fix through tokens/components and re-verify.',
    arguments: [
      arg('targetDir', 'Subdirectory to audit, relative to the project root (default: whole project).'),
    ],
  },
  {
    name: 'switch_project_theme',
    description:
      'Switch the project theme preset safely: inspect presets, preview with dryRun, apply, then verify contrast and drift.',
    arguments: [
      arg('themeId', 'Theme preset id to apply; omit to choose by mood/brand description.'),
      arg('mood', 'Desired look or brand direction, e.g. "dark fintech, calm blue".'),
    ],
  },
];

function message(text: string): { description: string; messages: McpPromptMessage[] } {
  return { description: text.split('\n')[0], messages: [{ role: 'user', content: { type: 'text', text } }] };
}

function clean(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

export function getMcpPrompt(
  name: string,
  args: Record<string, unknown>,
  ctx: McpPromptContext,
): { description: string; messages: McpPromptMessage[] } {
  // Same contract as tool arguments: an unknown/mistyped argument used to
  // be dropped silently, so a typo'd "recipeid" produced a generic prompt
  // instead of the requested recipe workflow.
  const definition = MCP_PROMPTS.find((p) => p.name === name);
  if (definition) {
    const known = (definition.arguments ?? []).map((a) => a.name);
    for (const key of Object.keys(args)) {
      if (!known.includes(key)) {
        const near = nearestName(key, known);
        throw new McpPromptError(
          `Unknown argument "${key}" for prompt "${name}".${near ? ` Did you mean "${near}"?` : ''} Known arguments: ${known.join(', ')}.`,
        );
      }
      if (args[key] !== undefined && typeof args[key] !== 'string') {
        throw new McpPromptError(`"${key}" must be a string for prompt "${name}".`);
      }
    }
  }
  switch (name) {
    case 'build_screen_from_recipe': {
      const recipeId = clean(args.recipeId);
      const goal = clean(args.goal);
      const format = clean(args.format) ?? 'react';
      if (!['react', 'html', 'vue'].includes(format)) {
        throw new McpPromptError(`"format" must be one of: react, html, vue (got "${format}").`);
      }
      return message(
        [
          `Build a screen with AtomSystem${goal ? ` for this goal: ${goal}` : ''}.`,
          '',
          `The registered system currently has ${ctx.componentCount} components and ${ctx.tokenCount} tokens. Recipes: ${ctx.recipeIds.join(', ')}.`,
          '',
          'Workflow — follow it in order, using the atomsystem MCP tools:',
          recipeId
            ? `1. Call get_recipe with id "${recipeId}" and use its template plan as the starting point.`
            : '1. Call list_recipes, pick the recipe closest to the goal, then call get_recipe for its template plan.',
          '2. Adapt the plan to the goal using ONLY registered component ids/props and token ids. Never invent components, never hardcode hex/px values, never write raw <button>/<input>/<select>/<textarea>/<table> — use the registered components.',
          '3. Call validate_plan. If it reports errors, call fix_plan for safe auto-fixes, then fix the rest by hand and re-validate until valid.',
          `4. Call generate_code_from_plan with format "${format}" and write the returned code into the project.`,
          '5. Call install_components with the used component ids (dryRun first to preview, then for real) so every imported component exists under components/ui.',
          '6. Finish with run_doctor and report: recipe used, components installed, and any remaining doctor warnings.',
        ].join('\n'),
      );
    }
    case 'audit_and_fix_hardcoding': {
      const targetDir = clean(args.targetDir);
      return message(
        [
          `Audit ${targetDir ? `"${targetDir}"` : 'this project'} for AtomSystem rule violations and fix them.`,
          '',
          'Workflow — follow it in order, using the atomsystem MCP tools:',
          `1. Call audit_project${targetDir ? ` with targetDir "${targetDir}"` : ''}. It reports hardcoded colors/spacing (with the nearest semantic token by CIE Lab Delta-E for arbitrary hex), raw HTML tags with their @/components/ui migration hint, WCAG AA contrast violations, unused tokens, and manifest drift.`,
          '2. For each hardcoded color, replace it with the suggested semantic token variable (var(--atom-*) / var(--accent-primary) etc.) — never with another literal. You may run `npx atomsystem refactor --suggest` for the same report in the CLI, or `--fix` to auto-replace close matches.',
          '3. For each raw HTML tag, migrate to the hinted registered component (install it first with install_components, dryRun to preview) and keep the existing props/labels/accessibility attributes.',
          '4. Contrast violations are a design decision: report the failing pairs and the token change you recommend, but do not silently recolor the brand.',
          '5. Re-run audit_project until hardcoding and raw-tag matches are zero, then call run_doctor (fix: true only for the mechanical repairs) and summarize what changed per file.',
        ].join('\n'),
      );
    }
    case 'switch_project_theme': {
      const themeId = clean(args.themeId);
      const mood = clean(args.mood);
      return message(
        [
          `Switch this project's AtomSystem theme${mood ? ` toward: ${mood}` : ''}.`,
          '',
          `There are ${ctx.themePresetCount} theme presets in tokens/tokens.json; the active one is ${ctx.activeThemeId ?? '(none recorded)'}.`,
          '',
          'Workflow — follow it in order, using the atomsystem MCP tools:',
          themeId
            ? `1. Confirm "${themeId}" is a real preset id via get_project_status (themePresets). If it is not, list the closest ids and ask before substituting.`
            : '1. Call get_project_status to see the available theme preset ids and the active theme; pick the preset that best matches the requested mood/brand and state why.',
          '2. Call apply_theme with dryRun: true first and show exactly which files would change (tokens, compiled CSS, manifest, AI instructions).',
          '3. Apply for real with apply_theme (dryRun omitted). It recompiles css/atom-ui.css and resyncs the manifest + AI instruction blocks, so no drift is left behind.',
          '4. Verify: call audit_project for WCAG AA contrast under the new theme and run_doctor for drift. Report the new active theme, any contrast pairs that now fail, and how to revert (apply_theme with the previous preset id).',
        ].join('\n'),
      );
    }
    default:
      throw new McpPromptError(
        `Unknown prompt "${name}". Available prompts: ${MCP_PROMPTS.map((p) => p.name).join(', ')}`,
      );
  }
}
