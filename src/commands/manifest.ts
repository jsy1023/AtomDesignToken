import { loadProjectRegistry } from '../../lib/services/studioRegistryServer';
import { checkManifestDrift, writeAtomManifest } from '../../lib/services/atomManifest';
import { args, blockedDestinations } from './context';

export function handleManifest() {
  const cwd = process.cwd();
  // A directory at atom.manifest.json crashed the write with a raw
  // EISDIR stack, and --check reported it as ordinary drift whose
  // suggested fix ("run manifest") crashed the same way. Name the
  // shape problem up front like init/add/recipe/ci/doctor do.
  const blocked = blockedDestinations(cwd, ['atom.manifest.json']);
  if (blocked.length > 0) {
    console.error('\n❌ Cannot use atom.manifest.json; blocked destination(s):');
    blocked.forEach((entry) => console.error(`  - ${entry}`));
    console.error('   Move or remove the blocking path, then run \"npx atomsystem manifest\" again. Nothing was written.\n');
    process.exitCode = 2;
    return;
  }
  const { registry, specErrors } = loadProjectRegistry(cwd);
  if (args.includes('--check')) {
    const drift = checkManifestDrift(cwd, registry);
    if (drift.ok && specErrors.length === 0) {
      console.log('\n✅ atom.manifest.json is in sync with the project (no drift, templates valid).\n');
      return;
    }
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
        ? '\nFix the invalid *.atom.json spec(s) above, then run "npx atomsystem manifest" (or "sync").\n'
        : '\nRun "npx atomsystem manifest" (or "sync") to refresh it.\n'
    );
    process.exitCode = 1;
    return;
  }
  const result = writeAtomManifest(cwd, registry);
  console.log(`\n🧭 Wrote ${result.relPath}`);
  console.log(`  - Components : ${result.manifest.components.length}`);
  console.log(`  - Templates  : ${result.manifest.templates.length}`);
  console.log(`  - Tokens     : ${result.manifest.tokens.ids.length}`);
  console.log(`  - ContentHash: ${result.manifest.contentHash}`);
  result.templateErrors.forEach((err) => console.log(`  ⚠ Template: ${err}`));
  specErrors.forEach((e) =>
    e.errors.forEach((err) => console.log(`  ⚠ Invalid spec ${e.file}: ${err} (component not registered)`))
  );
  if (result.templateErrors.length > 0 || specErrors.length > 0) process.exitCode = 1;
  console.log('');
}
