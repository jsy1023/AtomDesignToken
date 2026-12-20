import fs from 'fs';
import path from 'path';
import { ensureUiBarrelExport } from '../../lib/services/componentScaffold';
import { readAtomManifest } from '../../lib/services/atomManifest';
import { BLOCK_MAP, COMPONENT_DEPS, COMPONENT_MAP, resolveAddName, supportModuleImports } from '../../lib/services/componentDeps';
import { PKG_ROOT, REFRESH_MANIFEST_DESTINATIONS, blockedDestinations, copyFileSafe, refreshManifest, suggestSimilar } from './context';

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

  const src = path.join(PKG_ROOT, 'components', 'ui', fileName);
  const uiDir = path.join(cwd, 'components', 'ui');
  const dest = path.join(uiDir, fileName);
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
  // The installed copy is the user's to edit. Re-adding a component (or
  // adding another one that depends on it) must not silently discard
  // those edits; only --force overwrites.
  const keptExisting = !force && fs.existsSync(dest);
  if (keptExisting) {
    console.log(`  ↷ Component (${fileName}) -> ${path.relative(cwd, dest)} (already exists, kept your file; use --force to overwrite)`);
  } else {
    fs.writeFileSync(dest, code, 'utf-8');
    console.log(`  ✓ Component (${fileName}) -> ${path.relative(cwd, dest)}`);
  }
  // Sibling support modules imported by some components (keyboard navigation).
  for (const supportFile of supportModuleImports(code)) {
    const supportSrc = path.join(PKG_ROOT, 'components', 'ui', supportFile);
    const supportDest = path.join(uiDir, supportFile);
    if (fs.existsSync(supportSrc) && (force || !fs.existsSync(supportDest))) {
      fs.copyFileSync(supportSrc, supportDest);
    }
  }

  const pascalName = fileName.replace(/\.tsx$/i, '');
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

/** Bare package specifiers a copied source file imports (e.g. lucide-react,
 * next-intl). Relative imports and react/react-dom (the host framework) are
 * not the user's to install separately. Repo-internal `../../lib/...`
 * imports (ThemeSwitcher) are rewritten to the public 'atomsystem' package
 * when copied into a user project, so they count as an atomsystem
 * dependency: `npx atomsystem add theme-switcher` does not install the
 * package, and without this the first build fails with "Cannot find module
 * 'atomsystem'" and no hint from `add`. */
export function externalPackageImports(src: string): string[] {
  const pkgs = new Set<string>();
  for (const match of src.matchAll(/(?:from\s+|import\s*\(\s*|import\s+)['"]([^'"]+)['"]/g)) {
    const spec = match[1];
    if (/^\.\.\/\.\.\/lib\//.test(spec)) {
      pkgs.add('atomsystem');
      continue;
    }
    if (spec.startsWith('.') || spec.startsWith('/') || spec.startsWith('node:')) continue;
    const parts = spec.split('/');
    const pkg = spec.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0];
    if (pkg === 'react' || pkg === 'react-dom') continue;
    pkgs.add(pkg);
  }
  return [...pkgs].sort();
}

/** External packages imported by the given sources but not declared in the
 * project package.json. Copied components/blocks keep their imports, so an
 * undeclared package only surfaces as a build-time "Cannot find module"
 * long after `add` reported success. */
export function missingExternalPackages(cwd: string, sources: string[]): string[] {
  let declared = new Set<string>();
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(cwd, 'package.json'), 'utf-8'));
    declared = new Set([
      ...Object.keys(pkg.dependencies ?? {}),
      ...Object.keys(pkg.devDependencies ?? {}),
    ]);
    // Inside the atomsystem repo itself the lib imports are not rewritten
    // and the package is not a dependency of itself.
    if (pkg.name === 'atomsystem') declared.add('atomsystem');
  } catch { /* no package.json: everything imported is missing */ }
  return [...new Set(sources.flatMap(externalPackageImports))]
    .filter((pkg) => !declared.has(pkg))
    .sort();
}

export function warnMissingExternalPackages(cwd: string, sources: string[]) {
  const missing = missingExternalPackages(cwd, sources);
  if (missing.length > 0) {
    console.log(`  ⚠ 설치되지 않은 패키지를 import합니다: ${missing.join(', ')}`);
    console.log(`     빌드 전에 설치하세요: npm install ${missing.join(' ')}`);
  }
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
export function componentDestinations(keys: string[]): string[] {
  const dests = new Set<string>([path.join('components', 'ui', 'index.ts')]);
  const seen = new Set<string>();
  const visit = (key: string) => {
    if (seen.has(key)) return;
    seen.add(key);
    for (const dep of COMPONENT_DEPS[key] || []) visit(dep);
    const fileName = COMPONENT_MAP[key];
    if (!fileName) return;
    dests.add(path.join('components', 'ui', fileName));
    const src = path.join(PKG_ROOT, 'components', 'ui', fileName);
    if (fs.existsSync(src)) {
      for (const support of supportModuleImports(fs.readFileSync(src, 'utf-8'))) {
        dests.add(path.join('components', 'ui', support));
      }
    }
  };
  keys.forEach(visit);
  return [...dests];
}

function refuseBlockedAdd(cwd: string, normalized: string, dests: string[]): boolean {
  const blocked = blockedDestinations(cwd, dests);
  if (blocked.length === 0) return false;
  console.error(`\n❌ Cannot add "${normalized}"; blocked destination(s):`);
  blocked.forEach((entry) => console.error(`  - ${entry}`));
  console.error(`   Move or remove the blocking path(s), then run "npx atomsystem add ${normalized}" again. Nothing was written.\n`);
  process.exitCode = 2;
  return true;
}

export function handleAdd(name?: string, force = false) {
  if (!name) {
    console.error('\n❌ Please specify an item to add. Example: npx atomsystem add button\n');
    process.exitCode = 2;
    handleList();
    return;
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

  // 1. Check if it's a component
  if (COMPONENT_MAP[normalized]) {
    if (refuseBlockedAdd(cwd, normalized, [...componentDestinations([normalized]), ...REFRESH_MANIFEST_DESTINATIONS])) return;
    const fileName = COMPONENT_MAP[normalized];
    const installResult = installUiComponent(cwd, normalized, new Set(), force);
    if (installResult) {
      if (readAtomManifest(cwd)?.styling?.tailwind === false) {
        const src = fs.readFileSync(path.join(PKG_ROOT, 'components', 'ui', fileName), 'utf-8');
        console.log(usesTailwindUtilities(src)
          ? `  ⚠ No-Tailwind mode: ${normalized} still uses Tailwind utilities; layout may need Tailwind or manual CSS.`
          : `  ℹ No-Tailwind mode: ${normalized} renders with atom CSS only.`);
      }
      warnMissingExternalPackages(cwd, componentSources([normalized]));
      refreshManifest(cwd);
      console.log(installResult === 'kept'
        ? `\nℹ ${normalized} is already installed — your components/ui/${fileName} was kept. Re-run with --force to overwrite it with the packaged version.\n`
        : `\n✅ Added ${normalized} component to components/ui/${fileName} (and updated components/ui/index.ts)\n`);
    }
    return;
  }

  // 2. Check if it's a block
  if (BLOCK_MAP[normalized]) {
    const { file, deps } = BLOCK_MAP[normalized];
    if (refuseBlockedAdd(cwd, normalized, [
      ...componentDestinations(deps),
      path.join('components', 'blocks', file),
      ...REFRESH_MANIFEST_DESTINATIONS,
    ])) return;
    console.log(`\n📦 Adding block "${normalized}" and its dependent components...\n`);

    // Copy dependencies first (Component-First rule)
    deps.forEach((dep) => {
      installUiComponent(cwd, dep, new Set(), force);
    });

    // Copy block file
    const srcBlock = path.join(PKG_ROOT, 'components', 'blocks', file);
    const destBlock = path.join(cwd, 'components', 'blocks', file);
    if (fs.existsSync(srcBlock)) {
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
        console.log(tailwindFiles.length > 0
          ? `  ⚠ No-Tailwind mode: ${normalized} still uses Tailwind utilities (${tailwindFiles.join(', ')}); layout may need Tailwind or manual CSS.`
          : `  ℹ No-Tailwind mode: ${normalized} renders with atom CSS only.`);
      }
      warnMissingExternalPackages(cwd, [
        fs.readFileSync(srcBlock, 'utf-8'),
        ...componentSources(deps),
      ]);
      refreshManifest(cwd);
      console.log(copied
        ? `\n✅ Block "${normalized}" successfully added to components/blocks/${file}\n`
        : `\nℹ Block "${normalized}" is already installed — your components/blocks/${file} was kept. Re-run with --force to overwrite it with the packaged version.\n`);
    } else {
      console.error(`\n❌ Source block file not found: ${srcBlock}\n`);
    }
    return;
  }

  const suggestion = suggestSimilar(normalized, [...Object.keys(COMPONENT_MAP), ...Object.keys(BLOCK_MAP)]);
  console.error(`\n❌ Unknown item: "${name}".${suggestion ? ` Did you mean "${suggestion}"? Try: npx atomsystem add ${suggestion}` : ''}`);
  process.exitCode = 2;
  handleList();
}

export function handleList() {
  const compKeys = Object.keys(COMPONENT_MAP).sort();
  const compLines: string[] = [];
  for (let i = 0; i < compKeys.length; i += 4) {
    compLines.push('  ' + compKeys.slice(i, i + 4).map((k) => k.padEnd(18)).join(''));
  }

  console.log(`
Available UI Components (${compKeys.length}):
${compLines.join('\n')}

Available Design Blocks (${Object.keys(BLOCK_MAP).length}):
  - realtime-chart      (Live streaming candlestick/line chart)
  - interactive-chat    (AI chatbot feed with suggestions)
  - pricing-table       (Monthly/annual tier pricing table)
  - card-list           (Responsive grid & list filter)
  - interactive-slider  (Cost simulation calculator & carousel)
  - metric-stats        (4 KPI executive metric cards)
  - file-explorer       (Hierarchical directory tree explorer)

Install any item:
  npx atomsystem add <item-name>
`);
}
