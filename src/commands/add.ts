import fs from 'fs';
import path from 'path';
import { caseVariantFile, ensureUiBarrelExport, moduleBasenameCollision } from '../../lib/services/componentScaffold';
import { decodeAuthoredText } from '../../packages/figma-plugin/src/strictJson';

export { caseVariantFile };
import { readAtomManifest } from '../../lib/services/atomManifest';
import { BLOCK_MAP, COMPONENT_DEPS, COMPONENT_MAP, resolveAddName, supportModuleImports } from '../../lib/services/componentDeps';
import { missingExternalPackages } from '../../lib/services/externalPackages';
import { PKG_ROOT, REFRESH_MANIFEST_DESTINATIONS, blockedDestinations, copyFileSafe, destinationsOutsideProject, installWriteOutsideProject, failOnRegistryErrors, registryErrorWarning, refuseMalformedSsot, refuseUnresolvedSsot, refreshManifest, suggestSimilar } from './context';

/** The on-disk file name for a component in this project: the user's
 * case-variant name when one exists, else the packaged name. */
export function installedComponentFileName(cwd: string, compKey: string): string | null {
  const fileName = COMPONENT_MAP[compKey];
  if (!fileName) return null;
  return caseVariantFile(path.join(cwd, 'components', 'ui'), fileName) ?? fileName;
}

export function installUiComponent(
  cwd: string,
  compKey: string,
  visited = new Set<string>(),
  force = false
): 'installed' | 'kept' | false {
  if (visited.has(compKey)) return 'kept';
  visited.add(compKey);

  const fileName = COMPONENT_MAP[compKey];
  if (!fileName) return false;

  // Install sibling UI dependencies first
  for (const dep of COMPONENT_DEPS[compKey] || []) {
    installUiComponent(cwd, dep, visited, force);
  }

  // Several ids share one file (heading/text/eyebrow -> Typography.tsx,
  // section/grid/split -> Layout.tsx). Within one run the shared file is
  // installed once; later ids must not re-report the copy this run just
  // wrote as the user's pre-existing file.
  const fileMarker = `file:${fileName}`;
  if (visited.has(fileMarker)) return 'kept';
  visited.add(fileMarker);

  const src = path.join(PKG_ROOT, 'components', 'ui', fileName);
  const uiDir = path.join(cwd, 'components', 'ui');
  const variantName = caseVariantFile(uiDir, fileName);
  const destName = variantName ?? fileName;
  const dest = path.join(uiDir, destName);
  // Backstop for direct callers (init/recipe/doctor --fix): a
  // same-basename module (button.ts) shadows the installed .tsx in
  // extensionless resolution. handleAdd pre-checks the whole install;
  // here at least this component is not written behind a success log.
  const basenameCollision = moduleBasenameCollision(uiDir, destName);
  if (basenameCollision) {
    console.error(`\n❌ Cannot install ${compKey}: components/ui/${basenameCollision} would shadow components/ui/${destName} in extensionless imports. Rename or move it, then retry.\n`);
    return false;
  }
  if (!fs.existsSync(src)) {
    console.error(`\n❌ Source component file not found: ${src}\n`);
    return false;
  }

  if (!fs.existsSync(uiDir)) {
    fs.mkdirSync(uiDir, { recursive: true });
  }

  // Rewrite internal repo-relative lib imports (e.g. ThemeSwitcher) to public 'atomsystem' package import when copying externally
  let code = fs.readFileSync(src, 'utf-8');
  if (path.resolve(cwd) !== path.resolve(PKG_ROOT)) {
    code = code.replace(/from\s+['"]\.\.\/\.\.\/lib\/[^'"]+['"]/g, "from 'atomsystem'");
  }
  // Same backstop for the support modules this component copies in:
  // a custom Overlay.tsx would be shadowed by the overlay.ts modal
  // installs beside it.
  for (const supportFile of supportModuleImports(code)) {
    const supportDestName = caseVariantFile(uiDir, supportFile) ?? supportFile;
    const supportCollision = moduleBasenameCollision(uiDir, supportDestName);
    if (supportCollision) {
      console.error(`\n❌ Cannot install ${compKey}: components/ui/${supportCollision} would be shadowed by the support module components/ui/${supportDestName} in extensionless imports. Rename or move it, then retry.\n`);
      return false;
    }
  }
  // The installed copy is the user's to edit. Re-adding a component (or
  // adding another one that depends on it) must not silently discard
  // those edits; only --force overwrites.
  const keptExisting = !force && fs.existsSync(dest);
  if (keptExisting) visited.add(`kept:${fileName}`);
  if (variantName) {
    console.log(`  ⚠ Existing components/ui/${variantName} differs from the packaged ${fileName} only by case; ${keptExisting ? 'keeping your file' : 'overwriting it in place'} instead of creating a case-duplicate.`);
  }
  if (keptExisting) {
    console.log(`  ↷ Component (${destName}) -> ${path.relative(cwd, dest)} (already exists, kept your file; use --force to overwrite)`);
  } else {
    fs.writeFileSync(dest, code, 'utf-8');
    console.log(`  ✓ Component (${destName}) -> ${path.relative(cwd, dest)}`);
  }
  // Sibling support modules imported by some components (keyboard navigation).
  for (const supportFile of supportModuleImports(code)) {
    const supportSrc = path.join(PKG_ROOT, 'components', 'ui', supportFile);
    const supportDestName = caseVariantFile(uiDir, supportFile) ?? supportFile;
    const supportDest = path.join(uiDir, supportDestName);
    if (!fs.existsSync(supportSrc)) continue;
    if (force || !fs.existsSync(supportDest)) {
      fs.copyFileSync(supportSrc, supportDest);
    } else if (
      decodeAuthoredText(fs.readFileSync(supportDest)) !== fs.readFileSync(supportSrc, 'utf-8') &&
      !visited.has(`support-kept:${supportFile}`)
    ) {
      // A kept-but-different support module (an old labels.ts without
      // atomLabels) breaks the component just installed, yet the add
      // reported success with no hint which file was stale. Name it,
      // once per run, like a kept component file.
      visited.add(`support-kept:${supportFile}`);
      console.log(`  ⚠ Support module (components/ui/${supportDestName}) already exists and differs from the packaged ${supportFile}; kept your file — the installed component may import newer exports from it (use --force to overwrite)`);
    }
  }

  const pascalName = destName.replace(/\.tsx$/i, '');
  ensureUiBarrelExport(uiDir, pascalName);
  return keptExisting ? 'kept' : 'installed';
}

/** True when a packaged source file still lays out with Tailwind utilities
 * (as opposed to atom-* classes defined in css/atom-ui.css). Used to warn
 * no-Tailwind projects before they render an unstyled component or block. */
export function usesTailwindUtilities(src: string): boolean {
  // The lookbehind keeps atom-* classes (atom-u-flex, atom-calendar-grid)
  // from matching: a utility name right after a hyphen is part of an
  // atom class, not a Tailwind utility. Variant prefixes (sm:flex) and
  // space/quote-delimited utilities still match.
  return /className=(?:"[^"]*(?<![\w-])(?:flex|grid|px-|py-|bg-|text-(?:xs|sm|base|lg)|items-|justify-|gap-|absolute|relative|fixed)\b[^"]*"|\{`[^`]*(?<![\w-])(?:flex|grid|px-|py-|bg-|items-|justify-|gap-)\b[^`]*`\})/.test(src);
}

export function warnMissingExternalPackages(cwd: string, sources: string[]): string[] {
  const missing = missingExternalPackages(cwd, sources);
  if (missing.length > 0) {
    console.log(`  ⚠ 설치되지 않은 패키지를 import합니다: ${missing.join(', ')}`);
    console.log(`     빌드 전에 설치하세요: npm install ${missing.join(' ')}`);
  }
  return missing;
}

/** Packaged sources for a component plus its transitive sibling deps. */
export function componentSources(keys: string[]): string[] {
  const seen = new Set<string>();
  const sources: string[] = [];
  const visit = (key: string) => {
    if (seen.has(key)) return;
    seen.add(key);
    for (const dep of COMPONENT_DEPS[key] || []) visit(dep);
    const fileName = COMPONENT_MAP[key];
    if (!fileName) return;
    const src = path.join(PKG_ROOT, 'components', 'ui', fileName);
    if (fs.existsSync(src)) sources.push(fs.readFileSync(src, 'utf-8'));
  };
  keys.forEach(visit);
  return sources;
}


/** Every destination an add would write for these component keys: the
 * components, their transitive deps, sibling support modules, and the
 * barrel. Checked before writing so a directory at a destination is
 * not reported as "already installed" and a file at components/ui does
 * not crash mid-install with a raw ENOTDIR stack. */
export function componentDestinations(keys: string[], cwd?: string): string[] {
  const dests = new Set<string>([path.join('components', 'ui', 'index.ts')]);
  const seen = new Set<string>();
  // installUiComponent writes to the user's case-variant file when one
  // exists (button.tsx, not Button.tsx), so the destination check must
  // resolve the same name: a directory at button.tsx otherwise counted
  // as "kept your file" behind a success response.
  const uiDir = cwd ? path.join(cwd, 'components', 'ui') : null;
  const destName = (fileName: string) =>
    uiDir ? caseVariantFile(uiDir, fileName) ?? fileName : fileName;
  const visit = (key: string) => {
    if (seen.has(key)) return;
    seen.add(key);
    for (const dep of COMPONENT_DEPS[key] || []) visit(dep);
    const fileName = COMPONENT_MAP[key];
    if (!fileName) return;
    dests.add(path.join('components', 'ui', destName(fileName)));
    const src = path.join(PKG_ROOT, 'components', 'ui', fileName);
    if (fs.existsSync(src)) {
      for (const support of supportModuleImports(fs.readFileSync(src, 'utf-8'))) {
        dests.add(path.join('components', 'ui', destName(support)));
      }
    }
  };
  keys.forEach(visit);
  return [...dests];
}

/** Existing same-basename module files that would shadow a destination
 * of installing `keys` (button.ts beside Button.tsx, a custom
 * Overlay.tsx beside the overlay.ts support module modal copies in):
 * extensionless imports resolve one and hide the other, so installing
 * behind a success banner leaves the barrel/component imports pointing
 * at the wrong file. Checked before writing, like blocked destinations. */
export function componentModuleCollisions(keys: string[], cwd: string): string[] {
  const uiDir = path.join(cwd, 'components', 'ui');
  const collisions: string[] = [];
  for (const dest of componentDestinations(keys, cwd)) {
    const fileName = path.basename(dest);
    const existing = moduleBasenameCollision(uiDir, fileName);
    if (existing) collisions.push(`components/ui/${existing} shadows components/ui/${fileName}`);
  }
  return collisions;
}

function refuseCollidingAdd(cwd: string, normalized: string, keys: string[]): boolean {
  const collisions = componentModuleCollisions(keys, cwd);
  if (collisions.length === 0) return false;
  console.error(`\n❌ Cannot add "${normalized}"; same-name module file(s) would shadow the install:`);
  collisions.forEach((entry) => console.error(`  - ${entry}`));
  console.error(`   Rename or move the shadowing file(s), then run "npx atomsystem add ${normalized}" again. Nothing was written.\n`);
  process.exitCode = 2;
  return true;
}

function refuseBlockedAdd(cwd: string, normalized: string, installDests: string[], force: boolean): boolean {
  // Component installs keep existing files, but the writes this run
  // does make (--force overwrites, missing files created through a
  // symlinked ancestor, the barrel export append) and the manifest/
  // guides refreshManifest regenerates must not resolve through a
  // symlink to outside the project.
  const blocked = [
    ...blockedDestinations(cwd, [...installDests, ...REFRESH_MANIFEST_DESTINATIONS]),
    ...installWriteOutsideProject(cwd, installDests, force, [path.join('components', 'ui', 'index.ts')]),
    ...destinationsOutsideProject(cwd, REFRESH_MANIFEST_DESTINATIONS),
  ];
  if (blocked.length === 0) return false;
  console.error(`\n❌ Cannot add "${normalized}"; blocked destination(s):`);
  blocked.forEach((entry) => console.error(`  - ${entry}`));
  console.error(`   Move or remove the blocking path(s), then run "npx atomsystem add ${normalized}" again. Nothing was written.\n`);
  process.exitCode = 2;
  return true;
}

/** Machine-readable outcome of one `add` item (`add --json`). */
export interface AddItemResult {
  requested: string;
  name: string;
  kind?: 'component' | 'block';
  status: 'installed' | 'kept' | 'error';
  file?: string;
  suggestion?: string;
  error?: string;
  missingPackages?: string[];
  warnings?: string[];
  templateErrors?: string[];
  specErrors?: Array<{ file: string; errors: string[] }>;
}

/** Install every named item once. The same item named twice in one
 * invocation — including under another spelling or alias (`add dialog
 * modal`, `add Button button.tsx`) — is one request; re-processing it
 * would report the file this run just wrote as the user's pre-existing
 * file ("already installed, kept") and regenerate the manifest again. */
export function handleAddMany(names: string[], force = false, json = false) {
  const items: AddItemResult[] = [];
  let error: string | undefined;
  // In --json mode stdout carries exactly one JSON object; the human
  // install log (per-file ✓/↷ lines, manifest refresh, catalog on
  // error) moves to stderr instead of being dropped.
  const log = console.log;
  if (json) console.log = (...args: unknown[]) => console.error(...args);
  try {
    if (names.length === 0) {
      error = handleAdd(undefined, force).error;
    } else {
      const seen = new Set<string>();
      // One visited set for the whole invocation: a dependency or shared
      // file installed for an earlier name (modal -> Button.tsx,
      // heading -> Typography.tsx for text) is this run's own copy, not a
      // pre-existing user file to report as kept.
      const visited = new Set<string>();
      for (const name of names) {
        const key = resolveAddName(name)?.name ?? name.toLowerCase().trim();
        if (seen.has(key)) continue;
        seen.add(key);
        items.push(handleAdd(name, force, visited));
      }
    }
  } finally {
    console.log = log;
  }
  if (json) {
    const ok = !process.exitCode && items.every((item) => item.status !== 'error');
    console.log(JSON.stringify({ ok, items, ...(error ? { error } : {}) }, null, 2));
  }
}

export function handleAdd(name?: string, force = false, visited = new Set<string>()): AddItemResult {
  if (!name) {
    console.error('\n❌ Please specify an item to add. Example: npx atomsystem add button\n');
    process.exitCode = 2;
    handleList();
    return { requested: '', name: '', status: 'error', error: 'Please specify an item to add. Example: npx atomsystem add button' };
  }

  const cwd = process.cwd();
  // Accept PascalCase names (BottomNav), file names (button.tsx) and
  // common synonyms (dialog -> modal) instead of failing on a
  // component that exists under a different spelling.
  const resolved = resolveAddName(name);
  const normalized = resolved ? resolved.name : name.toLowerCase().trim();
  if (resolved && resolved.kind === 'alias') {
    console.log(`  ℹ "${name.trim()}" is provided by "${normalized}" in this system — installing ${normalized}.`);
  } else if (resolved && resolved.kind === 'normalized') {
    console.log(`  ℹ "${name.trim()}" resolved to registered name "${normalized}".`);
  }

  // Installing regenerates the manifest from the SSOT; a malformed
  // SSOT falls back to baseline defaults and would drop custom tokens.
  if ((COMPONENT_MAP[normalized] || BLOCK_MAP[normalized]) &&
      refuseMalformedSsot(cwd, `Nothing was installed; "${normalized}" was not added and atom.manifest.json was not regenerated from defaults.`)) {
    return { requested: name, name: normalized, status: 'error', error: 'malformed SSOT; nothing was installed' };
  }
  if ((COMPONENT_MAP[normalized] || BLOCK_MAP[normalized]) &&
      refuseUnresolvedSsot(cwd, `Nothing was installed; "${normalized}" was not added and atom.manifest.json was not regenerated around unresolved references.`)) {
    return { requested: name, name: normalized, status: 'error', error: 'unresolved token references; nothing was installed' };
  }

  // 1. Check if it's a component
  if (COMPONENT_MAP[normalized]) {
    if (refuseBlockedAdd(cwd, normalized, componentDestinations([normalized], cwd), force)) {
      return { requested: name, name: normalized, kind: 'component', status: 'error', error: 'blocked destination; nothing was written' };
    }
    if (refuseCollidingAdd(cwd, normalized, [normalized])) {
      return { requested: name, name: normalized, kind: 'component', status: 'error', error: 'same-name module file would shadow the install; nothing was written' };
    }
    const fileName = COMPONENT_MAP[normalized];
    const installedThisRun = visited.has(`file:${fileName}`) && !visited.has(`kept:${fileName}`);
    const installResult = installUiComponent(cwd, normalized, visited, force);
    if (!installResult) {
      return { requested: name, name: normalized, kind: 'component', status: 'error', error: 'source component file not found' };
    }
    const warnings: string[] = [];
    const actualFileName = installedComponentFileName(cwd, normalized) ?? fileName;
    if (actualFileName !== fileName) {
      warnings.push(`Existing components/ui/${actualFileName} differs from the packaged ${fileName} only by case; no case-duplicate was created.`);
    }
    if (readAtomManifest(cwd)?.styling?.tailwind === false) {
      const src = fs.readFileSync(path.join(PKG_ROOT, 'components', 'ui', fileName), 'utf-8');
      const usesUtilities = usesTailwindUtilities(src);
      const note = usesUtilities
        ? `No-Tailwind mode: ${normalized} still uses Tailwind utilities; layout may need Tailwind or manual CSS.`
        : `No-Tailwind mode: ${normalized} renders with atom CSS only.`;
      warnings.push(note);
      console.log(`  ${usesUtilities ? '⚠' : 'ℹ'} ${note}`);
    }
    const missingPackages = warnMissingExternalPackages(cwd, componentSources([normalized]));
    const refreshed = refreshManifest(cwd);
    failOnRegistryErrors(refreshed);
    const kept = installResult === 'kept' && !installedThisRun;
    const registryWarning = registryErrorWarning(refreshed);
    console.log(registryWarning
      ? `\n${registryWarning}\n`
      : kept
        ? `\nℹ ${normalized} is already installed — your components/ui/${actualFileName} was kept. Re-run with --force to overwrite it with the packaged version.\n`
        : `\n✅ Added ${normalized} component to components/ui/${actualFileName} (and updated components/ui/index.ts)\n`);
    return {
      requested: name, name: normalized, kind: 'component',
      status: kept ? 'kept' : 'installed', file: `components/ui/${actualFileName}`,
      ...(missingPackages.length ? { missingPackages } : {}),
      ...(warnings.length ? { warnings } : {}),
      ...(refreshed.templateErrors.length ? { templateErrors: refreshed.templateErrors } : {}),
      ...(refreshed.specErrors.length ? { specErrors: refreshed.specErrors } : {}),
    };
  }

  // 2. Check if it's a block
  if (BLOCK_MAP[normalized]) {
    const { file, deps } = BLOCK_MAP[normalized];
    if (refuseBlockedAdd(cwd, normalized, [
      ...componentDestinations(deps, cwd),
      path.join('components', 'blocks', file),
    ], force)) {
      return { requested: name, name: normalized, kind: 'block', status: 'error', error: 'blocked destination; nothing was written' };
    }
    if (refuseCollidingAdd(cwd, normalized, deps)) {
      return { requested: name, name: normalized, kind: 'block', status: 'error', error: 'same-name module file would shadow the install; nothing was written' };
    }
    console.log(`\n📦 Adding block "${normalized}" and its dependent components...\n`);

    // Copy dependencies first (Component-First rule)
    deps.forEach((dep) => {
      installUiComponent(cwd, dep, visited, force);
    });

    // Copy block file
    const srcBlock = path.join(PKG_ROOT, 'components', 'blocks', file);
    const destBlock = path.join(cwd, 'components', 'blocks', file);
    if (fs.existsSync(srcBlock)) {
      const warnings: string[] = [];
      const copied = copyFileSafe(srcBlock, destBlock, `Block (${file})`, { keepExisting: !force });
      if (readAtomManifest(cwd)?.styling?.tailwind === false) {
        // Packaged blocks are atom CSS only today; keep scanning the
        // block and its deps so a future utility regression warns in a
        // no-Tailwind project instead of rendering silently unstyled.
        const tailwindFiles = [
          ...(usesTailwindUtilities(fs.readFileSync(srcBlock, 'utf-8')) ? [file] : []),
          ...deps.filter((dep) => {
            const depFile = COMPONENT_MAP[dep];
            return depFile && usesTailwindUtilities(
              fs.readFileSync(path.join(PKG_ROOT, 'components', 'ui', depFile), 'utf-8'),
            );
          }).map((dep) => COMPONENT_MAP[dep]),
        ];
        const note = tailwindFiles.length > 0
          ? `No-Tailwind mode: ${normalized} still uses Tailwind utilities (${tailwindFiles.join(', ')}); layout may need Tailwind or manual CSS.`
          : `No-Tailwind mode: ${normalized} renders with atom CSS only.`;
        warnings.push(note);
        console.log(`  ${tailwindFiles.length > 0 ? '⚠' : 'ℹ'} ${note}`);
      }
      const missingPackages = warnMissingExternalPackages(cwd, [
        fs.readFileSync(srcBlock, 'utf-8'),
        ...componentSources(deps),
      ]);
      const refreshed = refreshManifest(cwd);
      failOnRegistryErrors(refreshed);
      const registryWarning = registryErrorWarning(refreshed);
      console.log(registryWarning
        ? `\n${registryWarning}\n`
        : copied
          ? `\n✅ Block "${normalized}" successfully added to components/blocks/${file}\n`
          : `\nℹ Block "${normalized}" is already installed — your components/blocks/${file} was kept. Re-run with --force to overwrite it with the packaged version.\n`);
      return {
        requested: name, name: normalized, kind: 'block',
        status: copied ? 'installed' : 'kept', file: `components/blocks/${file}`,
        ...(missingPackages.length ? { missingPackages } : {}),
        ...(warnings.length ? { warnings } : {}),
        ...(refreshed.templateErrors.length ? { templateErrors: refreshed.templateErrors } : {}),
        ...(refreshed.specErrors.length ? { specErrors: refreshed.specErrors } : {}),
      };
    }
    console.error(`\n❌ Source block file not found: ${srcBlock}\n`);
    return { requested: name, name: normalized, kind: 'block', status: 'error', error: 'source block file not found' };
  }

  const suggestion = suggestSimilar(normalized, [...Object.keys(COMPONENT_MAP), ...Object.keys(BLOCK_MAP)]);
  console.error(`\n❌ Unknown item: "${name}".${suggestion ? ` Did you mean "${suggestion}"? Try: npx atomsystem add ${suggestion}` : ''}`);
  process.exitCode = 2;
  handleList();
  return {
    requested: name, name: normalized, status: 'error',
    error: `Unknown item: "${name}"`,
    ...(suggestion ? { suggestion } : {}),
  };
}

const BLOCK_DESCRIPTIONS: Record<string, string> = {
  'realtime-chart': 'Live streaming candlestick/line chart',
  'interactive-chat': 'AI chatbot feed with suggestions',
  'pricing-table': 'Monthly/annual tier pricing table',
  'card-list': 'Responsive grid & list filter',
  'interactive-slider': 'Cost simulation calculator & carousel',
  'metric-stats': '4 KPI executive metric cards',
  'file-explorer': 'Hierarchical directory tree explorer',
  'dashboard-shell': 'SaaS dashboard shell with sidebar, KPI cards, chart and activity table',
  'login-screen': 'Brand login screen with validation and social sign-in',
  'settings-panel': 'Settings screen with profile, notification switches and theme mode',
};

export function handleList(json = false) {
  const compKeys = Object.keys(COMPONENT_MAP).sort();
  const blocks = Object.keys(BLOCK_MAP).map((id) => ({
    id,
    description: BLOCK_DESCRIPTIONS[id] ?? '',
  }));
  if (json) {
    console.log(JSON.stringify({ components: compKeys, blocks }, null, 2));
    return;
  }
  const compLines: string[] = [];
  for (let i = 0; i < compKeys.length; i += 4) {
    compLines.push('  ' + compKeys.slice(i, i + 4).map((k) => k.padEnd(18)).join(''));
  }

  console.log(`
Available UI Components (${compKeys.length}):
${compLines.join('\n')}

Available Design Blocks (${blocks.length}):
${blocks.map((b) => `  - ${b.id.padEnd(20)}(${b.description})`).join('\n')}

Install any item:
  npx atomsystem add <item-name>
`);
}
