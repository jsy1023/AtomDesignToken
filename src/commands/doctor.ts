import fs from 'fs';
import path from 'path';
import { formatDoctorLines, missingComponentDeps, runDoctor, runDoctorChecks } from '../../lib/services/doctor';
import { COMPONENT_MAP } from '../../lib/services/componentDeps';
import { GLOBAL_CSS_CANDIDATES, ensureLocalCssLinked } from '../cssLinker';
import { writeMcpConfig } from '../mcp/tools';
import { componentDestinations, installUiComponent } from './add';
import { PKG_ROOT, REFRESH_MANIFEST_DESTINATIONS, args, emitJsonCliError, installWriteOutsideProject } from './context';

/**
 * `atomsystem doctor [--fix] [--json] [--cwd=<path>]`
 *
 * Self-diagnosis for an installed project: SSOT/CSS presence + global
 * CSS link, tsconfig `@/*` alias, manifest/AI-instruction drift,
 * `.mcp.json` wiring, installed-component dependencies, WCAG AA
 * contrast. Read-only by default (exit 1 on any fail); `--fix` applies
 * the mechanical repairs and re-checks, so the exit code reflects what
 * still needs a human (e.g. contrast, which is a design decision).
 */
export function handleDoctor() {
  const cwdArg = args.find((a) => a.startsWith('--cwd='));
  const cwd = cwdArg ? path.resolve(cwdArg.slice('--cwd='.length)) : process.cwd();
  if (!fs.existsSync(cwd) || !fs.statSync(cwd).isDirectory()) {
    emitJsonCliError(`doctor project directory not found: ${cwd}`);
    console.error(`\n❌ doctor project directory not found: ${cwd}\n  ↳ 사용법: npx atomsystem doctor [--fix] [--json] [--cwd=<path>]\n`);
    process.exitCode = 2;
    return;
  }
  const json = args.includes('--json');
  if (args.includes('--fix')) {
    // Repairs write the SSOT/CSS copies, the global CSS link,
    // tsconfig, missing components, .mcp.json, and the manifest/guide
    // regeneration; none of those writes may follow a symlink out of
    // the project (MCP run_doctor already refuses). Only destinations
    // a fixable non-pass check would actually write are checked, so
    // a shared symlink doctor would not touch does not block it.
    const checks = runDoctorChecks(cwd);
    const needs = (id: string) => checks.some((c) => c.id === id && c.status !== 'pass' && c.fixable);
    if (checks.some((c) => c.status !== 'pass' && c.fixable)) {
      const alwaysWrite: string[] = [...REFRESH_MANIFEST_DESTINATIONS];
      const missingOnly: string[] = [];
      if (needs('tokens-css')) {
        missingOnly.push(path.join('tokens', 'tokens.json'), path.join('css', 'atom-ui.css'));
        if (fs.existsSync(path.join(cwd, 'css', 'tokens.css'))) alwaysWrite.push(path.join('css', 'tokens.css'));
        alwaysWrite.push(...GLOBAL_CSS_CANDIDATES.filter((rel) => fs.existsSync(path.join(cwd, rel))));
      }
      if (needs('tsconfig-alias')) alwaysWrite.push('tsconfig.json');
      if (needs('component-deps')) {
        const { missing, barrelMissing } = missingComponentDeps(cwd);
        const ids = [...new Set([...Object.values(missing).flat().filter((id) => COMPONENT_MAP[id]), ...barrelMissing])];
        missingOnly.push(...componentDestinations(ids, cwd));
        missingOnly.push(...Object.values(missing).flat()
          .filter((id) => !COMPONENT_MAP[id])
          .map((id) => path.join('components', 'ui', `${id}.ts`)));
        alwaysWrite.push(path.join('components', 'ui', 'index.ts'));
      }
      if (needs('mcp-config')) alwaysWrite.push('.mcp.json');
      const blocked = installWriteOutsideProject(cwd, [...missingOnly, ...alwaysWrite], false, alwaysWrite);
      if (blocked.length > 0) {
        emitJsonCliError('Cannot apply doctor fixes; blocked destination(s). Nothing was written.', { blocked });
        console.error('\n❌ Cannot apply doctor fixes; blocked destination(s):');
        blocked.forEach((entry) => console.error(`  - ${entry}`));
        console.error('   Move or remove the blocking path(s), then run "npx atomsystem doctor --fix" again. Nothing was written.\n');
        process.exitCode = 2;
        return;
      }
    }
  }
  const report = runDoctor(cwd, {
    fix: args.includes('--fix'),
    fixers: {
      pkgRoot: PKG_ROOT,
      linkCss: ensureLocalCssLinked,
      writeMcpConfig,
      // installUiComponent logs each copied file; in --json mode that
      // chatter would corrupt the machine-readable report on stdout.
      installComponent: (dir, id) => {
        if (!json) return installUiComponent(dir, id);
        const log = console.log;
        console.log = () => {};
        try {
          return installUiComponent(dir, id);
        } finally {
          console.log = log;
        }
      },
    },
  });
  if (json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`\n${formatDoctorLines(report).join('\n')}\n`);
  }
  if (!report.ok) process.exitCode = 1;
}
