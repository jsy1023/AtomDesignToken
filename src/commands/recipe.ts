import fs from 'fs';
import path from 'path';
import { readAtomManifest } from '../../lib/services/atomManifest';
import { nearestName } from '../../packages/figma-plugin/src/nameSuggestion';
import { RECIPES, formatRecipeDetailLines, formatRecipeListLines, recipeComponents, recipeTemplatePath, resolveRecipe } from '../../lib/services/recipes';
import { COMPONENT_MAP } from '../../lib/services/componentDeps';
import { caseVariantFile, componentDestinations, componentModuleCollisions, componentSources, installUiComponent, warnMissingExternalPackages } from './add';
import { PKG_ROOT, REFRESH_MANIFEST_DESTINATIONS, args, blockedDestinations, copyFileSafe, destinationsOutsideProject, installWriteOutsideProject, failOnRegistryErrors, registryErrorWarning, refuseMalformedSsot, refuseUnresolvedSsot, refreshManifest } from './context';

/** Purpose-first entry: recipe list/detail/apply over existing templates. */
export function handleRecipe() {
  const input = args.slice(1).find((a) => !a.startsWith('-'));
  const asJson = args.includes('--json');
  const apply = args.includes('--apply');
  const force = args.includes('--force') || args.includes('--overwrite');
  const cwd = process.cwd();
  // `recipe <id> --apply --json`: stdout carries exactly one JSON
  // object ({ok, recipe, components:[{id,status}], template, ...},
  // errors as {ok:false,error,...}); the human install log moves to
  // stderr, same contract as add/init --json. List/detail --json
  // already emit JSON and are unchanged.
  const applyJson = apply && asJson;
  const emitError = (error: string, extra: Record<string, unknown> = {}) => {
    if (asJson) console.log(JSON.stringify({ ok: false, error, ...extra }, null, 2));
  };
  // Detail/list work before init too: fall back to the packaged manifest.
  const packagedManifest = readAtomManifest(PKG_ROOT);
  const manifest = readAtomManifest(cwd) ?? packagedManifest;
  if (!manifest) {
    console.error('\n❌ manifest를 읽을 수 없습니다. 먼저 실행하세요: npx atomsystem init\n');
    emitError('manifest를 읽을 수 없습니다. 먼저 실행하세요: npx atomsystem init');
    process.exitCode = 2;
    return;
  }
  if (!input && apply) {
    // --apply with no recipe id used to silently list recipes, exit 0.
    console.error('\n❌ 적용할 레시피 id가 필요합니다. 사용법: npx atomsystem recipe <id> --apply [--json]\n');
    emitError('적용할 레시피 id가 필요합니다. 사용법: npx atomsystem recipe <id> --apply [--json]');
    process.exitCode = 2;
    return;
  }
  if (!input) {
    if (asJson) {
      console.log(JSON.stringify(RECIPES.map((r) => ({ ...r, components: recipeComponents(r, manifest, packagedManifest), template: recipeTemplatePath(r) })), null, 2));
    } else formatRecipeListLines().forEach((l) => console.log(l));
    return;
  }
  const recipe = resolveRecipe(input);
  if (!recipe) {
    const near = nearestName(input.toLowerCase(), RECIPES.map((r) => r.id));
    console.error(`\n❌ Unknown recipe "${input}".${near ? ` Did you mean "${near}"? Try: npx atomsystem recipe ${near}` : ''}`);
    console.error(`  ↳ 사용 가능한 레시피: ${RECIPES.map((r) => r.id).join(', ')}\n`);
    emitError(`Unknown recipe "${input}"`, {
      ...(near ? { suggestion: near } : {}),
      availableRecipes: RECIPES.map((r) => r.id),
    });
    process.exitCode = 2;
    return;
  }
  const components = recipeComponents(recipe, manifest, packagedManifest);
  if (!apply) {
    if (asJson) console.log(JSON.stringify({ ...recipe, components, template: recipeTemplatePath(recipe) }, null, 2));
    else formatRecipeDetailLines(recipe, manifest, packagedManifest).forEach((l) => console.log(l));
    return;
  }
  if (!readAtomManifest(cwd)) {
    console.error('\n❌ 아직 초기화되지 않은 프로젝트입니다. 먼저 실행하세요: npx atomsystem init\n');
    emitError('아직 초기화되지 않은 프로젝트입니다. 먼저 실행하세요: npx atomsystem init', { recipe: { id: recipe.id, title: recipe.title } });
    process.exitCode = 2;
    return;
  }
  if (refuseMalformedSsot(cwd, `Nothing was written; recipe "${recipe.id}" was not applied and atom.manifest.json was not regenerated from defaults.`)) {
    emitError('malformed SSOT; nothing was written', { recipe: { id: recipe.id, title: recipe.title } });
    return;
  }
  if (refuseUnresolvedSsot(cwd, `Nothing was written; recipe "${recipe.id}" was not applied and atom.manifest.json was not regenerated around unresolved references.`)) {
    emitError('unresolved token references; nothing was written', { recipe: { id: recipe.id, title: recipe.title } });
    return;
  }
  const templatePath = recipeTemplatePath(recipe);
  // Same destination-shape check as add/init: a directory at the
  // template or a component counted as "kept your file" while the
  // recipe claimed success, and a file at an ancestor crashed raw
  // after earlier components were already installed. The manifest and
  // instruction files refreshManifest rewrites are checked too.
  const blocked = [
    ...blockedDestinations(cwd, [
      ...componentDestinations(components, cwd),
      templatePath,
      ...REFRESH_MANIFEST_DESTINATIONS,
    ]),
    ...installWriteOutsideProject(cwd, [...componentDestinations(components, cwd), templatePath], force, [path.join('components', 'ui', 'index.ts')]),
    ...destinationsOutsideProject(cwd, REFRESH_MANIFEST_DESTINATIONS),
    // Same-name module files (button.ts) would shadow installed .tsx
    // files in extensionless imports; refuse before writing.
    ...componentModuleCollisions(components, cwd),
  ];
  if (blocked.length > 0) {
    console.error(`\n❌ Cannot apply recipe "${recipe.id}"; blocked destination(s):`);
    blocked.forEach((entry) => console.error(`  - ${entry}`));
    console.error(`   Move or remove the blocking path(s), then run "npx atomsystem recipe ${recipe.id} --apply" again. Nothing was written.\n`);
    emitError('blocked destination; nothing was written', { recipe: { id: recipe.id, title: recipe.title }, blocked });
    process.exitCode = 2;
    return;
  }
  // Status is decided before installing: ids sharing one file
  // (heading/text/eyebrow -> Typography.tsx) are all 'installed' on a
  // fresh apply, not 'kept' for the copy this run just wrote.
  const preExisting = new Set(
    components.filter((id) => {
      const fileName = COMPONENT_MAP[id];
      return !force && fileName && (fs.existsSync(path.join(cwd, 'components', 'ui', fileName))
        || caseVariantFile(path.join(cwd, 'components', 'ui'), fileName) !== null);
    }),
  );
  const log = console.log;
  if (applyJson) console.log = (...a: unknown[]) => console.error(...a);
  let componentResults: Array<{ id: string; status: 'installed' | 'kept' | 'error' }> = [];
  let templateCopied = false;
  let missingPackages: string[] = [];
  let refreshed: ReturnType<typeof refreshManifest> | undefined;
  try {
    console.log(`\n🍳 레시피 적용: ${recipe.title} (${recipe.id}) — 컴포넌트 ${components.length}개\n`);
    const visited = new Set<string>();
    componentResults = components.map((id) => {
      const result = installUiComponent(cwd, id, visited, force);
      return { id, status: !result ? 'error' as const : preExisting.has(id) ? 'kept' as const : 'installed' as const };
    });
    templateCopied = copyFileSafe(path.join(PKG_ROOT, templatePath), path.join(cwd, templatePath), `Template (${templatePath})`, { keepExisting: !force });
    missingPackages = warnMissingExternalPackages(cwd, componentSources(components));
    refreshed = refreshManifest(cwd);
    failOnRegistryErrors(refreshed);
    const registryWarning = registryErrorWarning(refreshed);
    if (registryWarning) {
      console.log(`\n${registryWarning}\n`);
    } else {
      console.log(`\n✅ 레시피 "${recipe.id}" 적용 완료. 다음 단계:`);
      console.log(`  1. 코드 생성:  npx atomsystem plan --code ${templatePath}`);
      console.log(`  2. 규칙 검증:  npx atomsystem plan --check ${templatePath} && npx atomsystem check\n`);
    }
  } finally {
    console.log = log;
  }
  if (applyJson) {
    const ok = !process.exitCode && componentResults.every((c) => c.status !== 'error');
    console.log(JSON.stringify({
      ok,
      recipe: { id: recipe.id, title: recipe.title },
      components: componentResults,
      template: { path: templatePath, status: templateCopied ? 'installed' : 'kept' },
      ...(missingPackages.length ? { missingPackages } : {}),
      ...(refreshed?.templateErrors.length ? { templateErrors: refreshed.templateErrors } : {}),
      ...(refreshed?.specErrors.length ? { specErrors: refreshed.specErrors } : {}),
      nextSteps: ok
        ? [
          `npx atomsystem plan --code ${templatePath}`,
          `npx atomsystem plan --check ${templatePath} && npx atomsystem check`,
        ]
        : ['npx atomsystem check'],
    }, null, 2));
  }
}
