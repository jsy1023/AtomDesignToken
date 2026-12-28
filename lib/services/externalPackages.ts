import fs from 'fs';
import path from 'path';
import { decodeAuthoredText, stripUtf8Bom } from '../../packages/figma-plugin/src/strictJson';

/**
 * Bare package specifiers a copied source file imports (e.g.
 * lucide-react, next/link -> next). Relative imports, the documented
 * `@/` (and `~/`, `#/`) path aliases, node: builtins, and
 * react/react-dom (the host framework) are not the user's to install
 * separately. Repo-internal `../../lib/...` imports (ThemeSwitcher)
 * are rewritten to the public 'atomsystem' package when copied into a
 * user project, so they count as an atomsystem dependency:
 * `npx atomsystem add theme-switcher` does not install the package,
 * and without this the first build fails with "Cannot find module
 * 'atomsystem'" and no hint from `add` or `doctor`.
 */
export function externalPackageImports(src: string): string[] {
  // Commented-out imports must not demand a package; strings are kept
  // verbatim so a `//` inside one does not eat the rest of the line.
  const stripped = src.replace(
    /("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`)|\/\/[^\n]*|\/\*[\s\S]*?\*\//g,
    (m, str) => str ?? '',
  );
  const pkgs = new Set<string>();
  for (const match of stripped.matchAll(
    /(?:from\s+|import\s*\(\s*|import\s+|require\s*\(\s*)['"]([^'"]+)['"]/g,
  )) {
    const spec = match[1];
    if (/^\.\.\/\.\.\/lib\//.test(spec)) {
      pkgs.add('atomsystem');
      continue;
    }
    if (
      spec.startsWith('.') || spec.startsWith('/') || spec.startsWith('node:')
      || spec.startsWith('@/') || spec.startsWith('~/') || spec.startsWith('#/')
    ) continue;
    const parts = spec.split('/');
    const pkg = spec.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0];
    if (!pkg || pkg === 'react' || pkg === 'react-dom') continue;
    pkgs.add(pkg);
  }
  return [...pkgs].sort();
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Packages declared in the project's package.json (deps + devDeps). */
export function declaredPackages(cwd: string): Set<string> {
  const declared = new Set<string>();
  try {
    const pkg: unknown = JSON.parse(decodeAuthoredText(fs.readFileSync(path.join(cwd, 'package.json'))));
    if (!isPlainObject(pkg)) return declared;
    for (const field of ['dependencies', 'devDependencies']) {
      if (isPlainObject(pkg[field])) {
        Object.keys(pkg[field]).forEach((name) => declared.add(name));
      }
    }
    // Inside the atomsystem repo itself the lib imports are not
    // rewritten and the package is not a dependency of itself.
    if (pkg.name === 'atomsystem') declared.add('atomsystem');
  } catch { /* no/unreadable package.json: nothing is declared */ }
  return declared;
}

/**
 * True when the package resolves from node_modules at or above the
 * project (npm-workspace hoisting puts it in an ancestor). A declared
 * but not yet installed package still counts via declaredPackages, so
 * a fresh clone before `npm install` is not flagged.
 */
export function packageResolves(cwd: string, pkg: string): boolean {
  let dir = path.resolve(cwd);
  for (;;) {
    if (fs.existsSync(path.join(dir, 'node_modules', pkg, 'package.json'))) return true;
    const parent = path.dirname(dir);
    if (parent === dir) return false;
    dir = parent;
  }
}

/**
 * External packages imported by the given sources but not declared in
 * the project package.json. Copied components/blocks keep their
 * imports, so an undeclared package only surfaces as a build-time
 * "Cannot find module" long after `add` reported success. `add` warns
 * on declaration alone (a merely transitive copy is a phantom
 * dependency); `doctor` additionally accepts a package that resolves
 * from node_modules, since that project's build does work.
 */
export function missingExternalPackages(cwd: string, sources: string[]): string[] {
  const declared = declaredPackages(cwd);
  return [...new Set(sources.flatMap(externalPackageImports))]
    .filter((pkg) => !declared.has(pkg))
    .sort();
}
