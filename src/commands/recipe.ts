import path from 'path';
import { readAtomManifest } from '../../lib/services/atomManifest';
import { nearestName } from '../../packages/figma-plugin/src/nameSuggestion';
import { RECIPES, formatRecipeDetailLines, formatRecipeListLines, recipeComponents, recipeTemplatePath, resolveRecipe } from '../../lib/services/recipes';
import { componentDestinations, componentSources, installUiComponent, warnMissingExternalPackages } from './add';
import { PKG_ROOT, REFRESH_MANIFEST_DESTINATIONS, args, blockedDestinations, copyFileSafe, refreshManifest } from './context';

/** Purpose-first entry: recipe list/detail/apply over existing templates. */
export function handleRecipe() {
  const input = args.slice(1).find((a) => !a.startsWith('-'));
  const asJson = args.includes('--json');
  const apply = args.includes('--apply');
  const force = args.includes('--force') || args.includes('--overwrite');
  const cwd = process.cwd();
  // Detail/list work before init too: fall back to the packaged manifest.
  const packagedManifest = readAtomManifest(PKG_ROOT);
  const manifest = readAtomManifest(cwd) ?? packagedManifest;
  if (!manifest) {
    console.error('\n❌ manifest를 읽을 수 없습니다. 먼저 실행하세요: npx atomsystem init\n');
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
    process.exitCode = 2;
    return;
  }
  const templatePath = recipeTemplatePath(recipe);
  // Same destination-shape check as add/init: a directory at the
  // template or a component counted as "kept your file" while the
  // recipe claimed success, and a file at an ancestor crashed raw
  // after earlier components were already installed. The manifest and
  // instruction files refreshManifest rewrites are checked too.
  const blocked = blockedDestinations(cwd, [
    ...componentDestinations(components),
    templatePath,
    ...REFRESH_MANIFEST_DESTINATIONS,
  ]);
  if (blocked.length > 0) {
    console.error(`\n❌ Cannot apply recipe "${recipe.id}"; blocked destination(s):`);
    blocked.forEach((entry) => console.error(`  - ${entry}`));
    console.error(`   Move or remove the blocking path(s), then run "npx atomsystem recipe ${recipe.id} --apply" again. Nothing was written.\n`);
    process.exitCode = 2;
    return;
  }
  console.log(`\n🍳 레시피 적용: ${recipe.title} (${recipe.id}) — 컴포넌트 ${components.length}개\n`);
  const visited = new Set<string>();
  for (const id of components) installUiComponent(cwd, id, visited, force);
  copyFileSafe(path.join(PKG_ROOT, templatePath), path.join(cwd, templatePath), `Template (${templatePath})`, { keepExisting: !force });
  warnMissingExternalPackages(cwd, componentSources(components));
  refreshManifest(cwd);
  console.log(`\n✅ 레시피 "${recipe.id}" 적용 완료. 다음 단계:`);
  console.log(`  1. 코드 생성:  npx atomsystem plan --code ${templatePath}`);
  console.log(`  2. 규칙 검증:  npx atomsystem plan --check ${templatePath} && npx atomsystem check\n`);
}
