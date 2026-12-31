// Read-only MCP tools: project status, components, tokens, recipes.
// Split from src/mcp/tools.ts (1219 Task 5); behavior unchanged.

import path from 'path';
import { collectResolvedTokenValues, readAtomManifest } from '../../../lib/services/atomManifest';
import { PKG_ROOT } from '../../commands/context';
import { buildComponentExample } from '../../../lib/services/componentExamples';
import { buildComponentTokenUsage } from '../../../lib/services/componentTokenUsage';
import { COMPONENT_DEPS, isAddInstallableComponent, resolveAddName, transitiveComponentDeps } from '../../../lib/services/componentDeps';
import { RECIPES, recipeComponents, recipeTemplatePath, resolveRecipe } from '../../../lib/services/recipes';
import { flattenStudioTokens, searchStudioTokens } from '../../../lib/services/studioTokenSearch';
import { nearestName } from '../../../packages/figma-plugin/src/nameSuggestion';
import { formatMissingComponentWarnings, planToCode, planToReactCode } from '../../../lib/services/planCodegen';
import { validateCompositionRequest } from '../../../packages/figma-plugin/src/compositionPlan';
import { McpToolError, manifestDrift, aiSync, projectCodeAlias, requireString, optionalString, themePresets , type ToolHandler } from './shared';

export const readHandlers: Record<string, ToolHandler> = {
  get_project_status(project) {
    const drift = manifestDrift(project);
    const ai = aiSync(project);
    return {
      cwd: project.cwd,
      manifestVersion: project.manifest.version,
      schemaVersion: project.manifest.schemaVersion,
      contentHash: project.manifest.contentHash,
      storedContentHash: project.storedManifest?.contentHash ?? null,
      registeredComponentsCount: project.manifest.components.length,
      installedComponents: project.manifest.components.filter((c) => c.installed).map((c) => c.id),
      registeredTokensCount: project.manifest.tokens.ids.length,
      templates: project.manifest.templates.map((t) => t.id),
      malformedSsotFiles: project.malformedSsotFiles,
      ssotReferenceIssues: project.ssotReferenceIssues,
      semanticPresetDivergence: project.semanticPresetDivergence,
      specErrors: project.specErrors,
      manifestDrift: drift,
      aiInstructionsInSync: ai.inSync,
      aiInstructions: ai.files,
      studioDefaultUrl: `http://localhost:${project.manifest.studio.port}`,
      activeThemeId: themePresets(project).activeThemeId,
      themePresets: themePresets(project).presets,
    };
  },

  list_components(project, args) {
    // Registered categories are capitalized ("Form", "Forms", ...) while the
    // advertised example is lowercase "form": an exact match returned an
    // empty success for the documented value and for any typo alike.
    let category: string | undefined;
    if (args.category !== undefined) {
      const raw = typeof args.category === 'string' ? args.category.trim() : '';
      if (!raw) throw new McpToolError('"category" must be a non-empty string for "list_components".');
      const known = [...new Set(project.manifest.components.map((c) => c.category))].sort();
      category = known.find((c) => c.toLowerCase() === raw.toLowerCase());
      if (!category) {
        const near = nearestName(raw, known);
        throw new McpToolError(
          `Unknown category "${raw}" for "list_components".${near ? ` Did you mean "${near}"?` : ''} Known categories: ${known.join(', ')}.`,
        );
      }
    }
    const query = optionalString(args, 'query')?.toLowerCase();
    const installedOnly = args.installedOnly === true;
    const components = project.manifest.components
      .filter((c) => !category || c.category === category)
      .filter((c) => !installedOnly || c.installed)
      .filter(
        (c) =>
          !query ||
          c.id.toLowerCase().includes(query) ||
          c.name.toLowerCase().includes(query) ||
          c.category.toLowerCase().includes(query),
      )
      .map((c) => ({
        id: c.id,
        name: c.name,
        category: c.category,
        installed: c.installed,
        sourcePath: c.sourcePath,
        props: c.props,
        // Recorded source contract for local/custom components: plan
        // validation enforces required/type/options/non-scalar, so the
        // discovery list agents assemble from must carry it, not prop
        // names alone. Absent on package components, as in the manifest.
        ...(c.origin ? { origin: c.origin } : {}),
        ...(c.requiredProps ? { requiredProps: c.requiredProps } : {}),
        ...(c.propTypes ? { propTypes: c.propTypes } : {}),
        ...(c.propOptions ? { propOptions: c.propOptions } : {}),
        ...(c.nonScalarProps ? { nonScalarProps: c.nonScalarProps } : {}),
        variants: c.variants,
        types: c.types,
        statuses: c.statuses,
        slots: c.slots,
        // Custom SSOT components are not add-installable; null instead
        // of a command that fails with "Unknown item".
        installCommand: isAddInstallableComponent(c.id) ? `npx atomsystem add ${c.id}` : null,
      }));
    return { total: components.length, components };
  },

  get_component_spec(project, args) {
    const id = requireString(args, 'id');
    // Same normalization install_components applies: case-fold and resolve
    // add aliases (dialog -> modal), so an id one tool accepts is not
    // "unknown" to the other. Custom SSOT ids fall back to a case-folded
    // manifest match.
    const resolved = resolveAddName(id)?.name ?? id.toLowerCase();
    const component = project.manifest.components.find(
      (c) => c.id === resolved || c.id.toLowerCase() === id.toLowerCase(),
    );
    if (!component) {
      throw new McpToolError(
        `Unknown component "${id}". Registered ids: ${project.manifest.components.map((c) => c.id).join(', ')}`,
      );
    }
    const usage = buildComponentTokenUsage(
      project.manifest,
      collectResolvedTokenValues(project.cwd),
    ).find((u) => u.id === component.id);
    // Only the requested component's example: building every example
    // let one component whose example cannot validate break the spec
    // lookup for all ids.
    const example = buildComponentExample(project.manifest, component);
    // exampleCode is copy-paste React with '@/components/ui/*' imports:
    // same missing-component + alias warnings as generate_code_from_plan.
    const alias = projectCodeAlias(project.cwd);
    return {
      ...component,
      boundTokens: usage?.tokens ?? [],
      dependencies: COMPONENT_DEPS[component.id] ?? [],
      transitiveDependencies: transitiveComponentDeps([component.id]).installOrder.filter((d) => d !== component.id),
      examplePlan: example?.plan ?? null,
      exampleCode: example
        ? planToReactCode(example.plan, project.manifest, { aliasStatus: alias.aliasStatus })
        : null,
      warnings: example
        ? [...formatMissingComponentWarnings(example.plan, project.manifest, 'en'), ...alias.warnings]
        : [],
      installCommand: isAddInstallableComponent(component.id) ? `npx atomsystem add ${component.id}` : null,
    };
  },

  search_tokens(project, args) {
    const query = optionalString(args, 'query');
    const limit = typeof args.limit === 'number' ? args.limit : 100;
    // Same silent-empty trap for the token family filter ("Blue" vs the
    // registered lowercase "blue", or any typo): resolve case-insensitively
    // against the families actually present and reject unknown values.
    let family: string | undefined;
    if (args.category !== undefined) {
      const raw = typeof args.category === 'string' ? args.category.trim() : '';
      if (!raw) throw new McpToolError('"category" must be a non-empty string for "search_tokens".');
      const known = [
        ...new Set(
          flattenStudioTokens(project.tokens, project.manifest)
            .map((t) => t.family)
            .filter((f): f is string => !!f),
        ),
      ].sort();
      family = known.find((f) => f.toLowerCase() === raw.toLowerCase());
      if (!family) {
        const near = nearestName(raw, known);
        throw new McpToolError(
          `Unknown token family "${raw}" for "search_tokens".${near ? ` Did you mean "${near}"?` : ''} Known families: ${known.join(', ')}.`,
        );
      }
    }
    // Fetch wide, then rank exact id/path hits first: a plain alphabetical
    // slice buried --atom-color-primary past the first 100 "primary" hits.
    const wide = searchStudioTokens(project.tokens, project.manifest, {
      q: query,
      tier: optionalString(args, 'tier'),
      family,
      limit: 500,
    });
    const needle = query?.toLowerCase();
    const rank = (t: (typeof wide.tokens)[number]): number => {
      if (!needle) return 0;
      const id = t.id?.toLowerCase();
      if (id === needle || t.path.toLowerCase() === needle) return 0;
      // Semantic theme tokens are the ones agents should reference; the
      // components tier repeats the same names per component.
      if (id?.endsWith(`-${needle}`) && t.tier === 'theme') return 1;
      if (id?.endsWith(`-${needle}`)) return 2;
      if (id?.includes(needle)) return 3;
      return 4;
    };
    const result = {
      ...wide,
      tokens: [...wide.tokens]
        .sort((a, b) => rank(a) - rank(b) || a.path.length - b.path.length)
        .slice(0, limit),
    };
    const resolved = collectResolvedTokenValues(project.cwd);
    return {
      total: result.total,
      tokens: result.tokens.map((t) => ({
        id: t.id,
        cssVar: t.id ? `var(${t.id})` : null,
        path: t.path,
        tier: t.tier,
        type: t.type,
        role: t.description ?? t.name ?? t.family,
        value: t.value,
        resolvedValue: t.id ? (resolved.get(t.id) ?? t.value) : t.value,
        used: t.used,
        usedByComponents: t.usedByComponents,
      })),
      facets: result.facets,
    };
  },

  list_recipes(project) {
    return {
      recipes: RECIPES.map((recipe) => ({
        id: recipe.id,
        title: recipe.title,
        goal: recipe.goal,
        when: recipe.when,
        templateId: recipe.templateId,
        requiredComponents: recipeComponents(recipe, project.manifest, readAtomManifest(PKG_ROOT)),
        installCommand: `npx atomsystem recipe ${recipe.id} --apply`,
      })),
    };
  },

  get_recipe(project, args) {
    const id = requireString(args, 'id');
    const recipe = resolveRecipe(id);
    if (!recipe) {
      throw new McpToolError(
        `Unknown recipe "${id}". Known recipes: ${RECIPES.map((r) => r.id).join(', ')}`,
      );
    }
    const template = project.manifest.templates.find((t) => t.id === recipe.templateId)
      ?? readAtomManifest(PKG_ROOT)?.templates.find((t) => t.id === recipe.templateId) ?? null;
    let generatedCode: string | null = null;
    let warnings: string[] = [];
    if (template) {
      const { plan, report } = validateCompositionRequest(template.plan, project.manifest);
      if (plan && report.ok) {
        // Same missing-component + alias warnings as
        // generate_code_from_plan: generatedCode is copy-paste React.
        const alias = projectCodeAlias(project.cwd);
        generatedCode = planToCode(plan, project.manifest, 'react', { aliasStatus: alias.aliasStatus });
        warnings = [...formatMissingComponentWarnings(plan, project.manifest, 'en'), ...alias.warnings];
      }
    }
    return {
      id: recipe.id,
      title: recipe.title,
      goal: recipe.goal,
      when: recipe.when,
      templateId: recipe.templateId,
      templatePath: recipeTemplatePath(recipe),
      requiredComponents: recipeComponents(recipe, project.manifest, readAtomManifest(PKG_ROOT)),
      template: template?.plan ?? null,
      generatedCode,
      warnings,
      installCommand: `npx atomsystem recipe ${recipe.id} --apply`,
    };
  },

};
