import fs from 'fs';
import path from 'path';
import {
  CI_GUARD_DEFAULT_BUDGET_KB,
  CI_GUARD_REL_PATH,
  writeCiGuardWorkflow,
} from '../../lib/services/ciGuard';
import { args, blockedDestinations, emitJsonCliError, installWriteOutsideProject } from './context';

/**
 * `atomsystem ci init [--force] [--budget=<gzipKB>] [--cwd=<path>] [--json]`
 *
 * Writes `.github/workflows/atomsystem-guard.yml` so the same gates a
 * developer runs locally (check, refactor --check, tokens --contrast,
 * bundle budget) also guard pull requests. An existing workflow with
 * different content is kept unless --force, like every other installed
 * file; `kept` exits 1 so scripts notice the guard was not installed.
 */
export function handleCi() {
  const sub = args[1];
  if (sub !== 'init') {
    emitJsonCliError(`Unknown ci command${sub && !sub.startsWith('-') ? ` "${sub}"` : ''}. 사용법: npx atomsystem ci init [--force] [--budget=<gzipKB>] [--cwd=<path>] [--json]`);
    console.error(
      `\n❌ Unknown ci command${sub && !sub.startsWith('-') ? ` "${sub}"` : ''}.` +
        '\n  ↳ 사용법: npx atomsystem ci init [--force] [--budget=<gzipKB>] [--cwd=<path>] [--json]\n',
    );
    process.exitCode = 2;
    return;
  }
  const cwdArg = args.find((a) => a.startsWith('--cwd='));
  const cwd = cwdArg ? path.resolve(cwdArg.slice('--cwd='.length)) : process.cwd();
  if (!fs.existsSync(cwd) || !fs.statSync(cwd).isDirectory()) {
    emitJsonCliError(`ci project directory not found: ${cwd}`);
    console.error(`\n❌ ci project directory not found: ${cwd}\n  ↳ 사용법: npx atomsystem ci init [--cwd=<path>]\n`);
    process.exitCode = 2;
    return;
  }
  const budgetArg = args.find((a) => a.startsWith('--budget='));
  const budgetKb = budgetArg
    ? Number(budgetArg.slice('--budget='.length))
    : CI_GUARD_DEFAULT_BUDGET_KB;
  if (!Number.isFinite(budgetKb) || budgetKb <= 0) {
    emitJsonCliError(`--budget 값은 양수 KB여야 합니다: ${budgetArg} (예: --budget=30)`);
    console.error(`\n❌ --budget 값은 양수 KB여야 합니다: ${budgetArg} (예: --budget=30)\n`);
    process.exitCode = 2;
    return;
  }
  // Same destination-shape check as add/init: .github as a regular
  // file or the workflow path as a directory died with a raw
  // ENOTDIR/EISDIR stack instead of naming the blocking path.
  const blocked = [
    ...blockedDestinations(cwd, [path.join(...CI_GUARD_REL_PATH.split('/'))]),
    // Without --force an existing workflow is kept untouched; the
    // writes this run does make (--force regeneration, or creating
    // through a symlinked .github directory) must not follow a
    // symlink out of the project.
    ...installWriteOutsideProject(
      cwd,
      [path.join(...CI_GUARD_REL_PATH.split('/'))],
      args.includes('--force') || args.includes('--overwrite'),
    ),
  ];
  if (blocked.length > 0) {
    emitJsonCliError('Cannot install the CI guard workflow; blocked destination(s). Nothing was written.', { blocked });
    console.error(`\n❌ Cannot install the CI guard workflow; blocked destination(s):`);
    blocked.forEach((entry) => console.error(`  - ${entry}`));
    console.error('   Move or remove the blocking path(s), then run "npx atomsystem ci init" again. Nothing was written.\n');
    process.exitCode = 2;
    return;
  }
  const result = writeCiGuardWorkflow(cwd, {
    budgetKb,
    force: args.includes('--force') || args.includes('--overwrite'),
  });
  if (args.includes('--json')) {
    console.log(JSON.stringify({ status: result.status, path: result.relPath, budgetKb }, null, 2));
  } else if (result.status === 'created') {
    console.log(`\n✓ CI guard workflow -> ${result.relPath}`);
    console.log('  게이트: check · refactor --check · tokens --contrast · ' + `bundle --budget=${budgetKb}\n`);
  } else if (result.status === 'overwritten') {
    console.log(`\n✓ CI guard workflow regenerated -> ${result.relPath} (--force)\n`);
  } else if (result.status === 'unchanged') {
    console.log(`\n✓ CI guard workflow already up to date -> ${result.relPath}\n`);
  } else {
    console.error(`\n↷ ${result.relPath} already exists with different content; kept your file.`);
    console.error('  ↳ Regenerate with: npx atomsystem ci init --force\n');
  }
  if (result.status === 'kept') process.exitCode = 1;
}
