import {
  findMalformedSsotFiles,
  loadProjectRegistry,
  malformedSsotMessage,
} from '../../lib/services/studioRegistryServer';
import { checkManifestDrift, writeAtomManifest } from '../../lib/services/atomManifest';
import {
  findSsotReferenceIssues,
  formatSsotReferenceIssueLines,
  hasSsotReferenceIssues,
  ssotReferenceIssuesMessage,
} from '../../lib/services/tokenReferenceAudit';
import { args, blockedDestinations, destinationsOutsideProject } from './context';

export interface ManifestCommandResult {
  data: Record<string, unknown>;
  exitCode: number;
}

/**
 * `atomsystem manifest [--check] [--json]`
 *
 * --json emits one parseable object on stdout (drift fields for
 * --check, written counts otherwise; `error` on a refused run) so an
 * agent/CI fixing drift does not parse the human lines. Human text
 * stays on stderr in that mode. `collect` returns the result without
 * printing or setting the exit code, for the `check --json` umbrella.
 */
export function handleManifest(collect = false): ManifestCommandResult {
  const json = args.includes('--json');
  const finish = (
    data: Record<string, unknown>,
    exitCode: number,
    plain: () => void,
  ): ManifestCommandResult => {
    if (collect) return { data, exitCode };
    if (json) console.log(JSON.stringify(data, null, 2));
    plain();
    if (exitCode) process.exitCode = exitCode;
    return { data, exitCode };
  };
  const cwd = process.cwd();
  // A directory at atom.manifest.json crashed the write with a raw
  // EISDIR stack, and --check reported it as ordinary drift whose
  // suggested fix ("run manifest") crashed the same way. Name the
  // shape problem up front like init/add/recipe/ci/doctor do.
  const blocked = [
    ...blockedDestinations(cwd, ['atom.manifest.json']),
    // Writing regenerates the manifest; --check only reads it, so an
    // outside symlink blocks the write, not the drift report.
    ...(args.includes('--check') ? [] : destinationsOutsideProject(cwd, ['atom.manifest.json'])),
  ];
  if (blocked.length > 0) {
    return finish({ ok: false, error: 'blocked destination', blocked }, 2, () => {
      console.error('\n❌ Cannot use atom.manifest.json; blocked destination(s):');
      blocked.forEach((entry) => console.error(`  - ${entry}`));
      console.error('   Move or remove the blocking path, then run "npx atomsystem manifest" again. Nothing was written.\n');
    });
  }
  // A malformed SSOT falls back to the baseline registry on load, so
  // writing (or drift-checking against) that fallback manifest would
  // claim default token ids/hash while the user's broken
  // tokens/tokens.json is silently ignored — and --check's "run
  // manifest to refresh" advice would turn the gate green. Refuse
  // like tokens/build:tokens/sync/submit do; absent/empty SSOT is fine.
  const malformedFiles = findMalformedSsotFiles(cwd);
  if (malformedFiles.length > 0) {
    return finish({ ok: false, error: malformedSsotMessage(malformedFiles), malformedFiles }, 2, () => {
      console.error(`\n❌ ${malformedSsotMessage(malformedFiles)}`);
      console.error('   Nothing was written; atom.manifest.json was not generated from defaults.\n');
    });
  }
  // Regenerating around a typo'd alias wrote the phantom token id into
  // tokens.ids and --check then passed the phantom manifest; refuse
  // both directions like compile/doctor/contrast do. --check is a
  // read-only gate, so it exits 1 like drift (and the check umbrella's
  // own reference audits); refusing the write keeps exit 2.
  const referenceIssues = findSsotReferenceIssues(cwd);
  if (hasSsotReferenceIssues(referenceIssues)) {
    return finish(
      {
        ok: false,
        error: ssotReferenceIssuesMessage(referenceIssues),
        unresolved: referenceIssues.unresolved,
        unknownActiveTheme: referenceIssues.unknownActiveTheme,
        divergence: referenceIssues.divergence,
      },
      args.includes('--check') ? 1 : 2,
      () => {
        console.error(`\n❌ ${ssotReferenceIssuesMessage(referenceIssues)}`);
        formatSsotReferenceIssueLines(referenceIssues).slice(0, 10).forEach((line) => console.error(`  - ${line}`));
        const total = referenceIssues.unresolved.length + (referenceIssues.unknownActiveTheme ? 1 : 0);
        if (total > 10) console.error(`  - … 외 ${total - 10}건`);
        console.error('   tokens/tokens.json의 참조를 고친 뒤 다시 실행하세요. Nothing was written.\n');
      },
    );
  }
  const { registry, specErrors } = loadProjectRegistry(cwd);
  if (args.includes('--check')) {
    const drift = checkManifestDrift(cwd, registry);
    const ok = drift.ok && specErrors.length === 0;
    const data = {
      ok,
      manifestExists: drift.manifestExists,
      changedPaths: drift.changedPaths,
      missingPaths: drift.missingPaths,
      templateErrors: drift.templateErrors,
      specErrors,
      expectedContentHash: drift.expectedContentHash,
      actualContentHash: drift.actualContentHash,
    };
    if (ok) {
      return finish(data, 0, () => {
        if (!json) console.log('\n✅ atom.manifest.json is in sync with the project (no drift, templates valid).\n');
      });
    }
    return finish(data, 1, () => {
      console.error('\n❌ atom.manifest.json drift detected:');
      if (!drift.manifestExists) console.error('  - atom.manifest.json is missing');
      drift.changedPaths.forEach((f) => console.error(`  - changed: ${f}`));
      drift.missingPaths.forEach((f) => console.error(`  - missing: ${f}`));
      drift.templateErrors.forEach((err) => console.error(`  - template: ${err}`));
      specErrors.forEach((e) =>
        e.errors.forEach((err) => console.error(`  - invalid spec ${e.file}: ${err}`))
      );
      console.error(
        specErrors.length > 0
          ? '\nFix the invalid registration(s) above, then run "npx atomsystem manifest" (or "sync").\n'
          : '\nRun "npx atomsystem manifest" (or "sync") to refresh it.\n'
      );
    });
  }
  const result = writeAtomManifest(cwd, registry);
  const exitCode = result.templateErrors.length > 0 || specErrors.length > 0 ? 1 : 0;
  const data = {
    ok: exitCode === 0,
    wrote: result.relPath,
    components: result.manifest.components.length,
    templates: result.manifest.templates.length,
    tokens: result.manifest.tokens.ids.length,
    contentHash: result.manifest.contentHash,
    templateErrors: result.templateErrors,
    specErrors,
  };
  return finish(data, exitCode, () => {
    if (json) return;
    console.log(`\n🧭 Wrote ${result.relPath}`);
    console.log(`  - Components : ${result.manifest.components.length}`);
    console.log(`  - Templates  : ${result.manifest.templates.length}`);
    console.log(`  - Tokens     : ${result.manifest.tokens.ids.length}`);
    console.log(`  - ContentHash: ${result.manifest.contentHash}`);
    result.templateErrors.forEach((err) => console.log(`  ⚠ Template: ${err}`));
    specErrors.forEach((e) =>
      e.errors.forEach((err) => console.log(`  ⚠ Invalid spec ${e.file}: ${err}`))
    );
    console.log('');
  });
}
