import { loadProjectRegistry } from '../../lib/services/studioRegistryServer';
import { checkManifestDrift, writeAtomManifest } from '../../lib/services/atomManifest';
import { args } from './context';

export function handleManifest() {
  const cwd = process.cwd();
  const { registry } = loadProjectRegistry(cwd);
  if (args.includes('--check')) {
    const drift = checkManifestDrift(cwd, registry);
    if (drift.ok) {
      console.log('\n✅ atom.manifest.json is in sync with the project (no drift, templates valid).\n');
      return;
    }
    console.error('\n❌ atom.manifest.json drift detected:');
    if (!drift.manifestExists) console.error('  - atom.manifest.json is missing');
    drift.changedPaths.forEach((f) => console.error(`  - changed: ${f}`));
    drift.missingPaths.forEach((f) => console.error(`  - missing: ${f}`));
    drift.templateErrors.forEach((err) => console.error(`  - template: ${err}`));
    console.error('\nRun "npx atomsystem manifest" (or "sync") to refresh it.\n');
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
  if (result.templateErrors.length > 0) process.exitCode = 1;
  console.log('');
}
