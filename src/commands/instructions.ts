import fs from 'fs';
import path from 'path';
import { AI_INSTRUCTION_TARGETS, aiInstructionMarkersMalformed, aiInstructionsInSync, renderAiInstructions, upsertAiInstructions, type AiInstructionTarget } from '../../lib/services/aiInstructions';
import { args, blockedDestinations } from './context';
import { loadAtomManifest, reportManifestLoadFailure } from './manifestFile';

/**
 * `atomsystem instructions [--target=agents|claude|cursor|gemini|all]
 *                           [--write | --check] [--manifest=<path>]`
 *
 * Renders the AI instruction registry block from atom.manifest.json so
 * AGENTS.md / CLAUDE.md / .cursorrules / GEMINI.md cannot drift from the
 * registered components/tokens/templates. Default prints the block;
 * --write upserts it into the target file(s) preserving hand-written
 * content; --check exits 1 when a target is missing or stale.
 */
export function handleInstructions() {
  const manifestArg = args.find((a) => a.startsWith('--manifest='));
  const targetArg = args.find((a) => a.startsWith('--target='));
  const cwd = process.cwd();
  // --check without --target must cover every instruction file init seeded
  // (AGENTS/CLAUDE/.cursorrules/GEMINI): checking only AGENTS.md let a
  // stale CLAUDE.md pass `atomsystem check` while claiming sync. Files the
  // user deleted are not recreated or demanded; if none exist, AGENTS.md
  // is reported missing as before. --write keeps the agents default so it
  // never creates files the user did not ask for.
  const target = targetArg ? targetArg.slice('--target='.length) : 'agents';
  let targets: AiInstructionTarget[] =
    target === 'all'
      ? (Object.keys(AI_INSTRUCTION_TARGETS) as AiInstructionTarget[])
      : target in AI_INSTRUCTION_TARGETS
        ? [target as AiInstructionTarget]
        : [];
  if (targets.length === 0) {
    console.error(`\n❌ 알 수 없는 --target: ${target} (agents|claude|cursor|gemini|all)\n`);
    process.exitCode = 2;
    return;
  }
  if (!targetArg && args.includes('--check')) {
    const existing = (Object.keys(AI_INSTRUCTION_TARGETS) as AiInstructionTarget[]).filter((t) =>
      fs.existsSync(path.join(cwd, AI_INSTRUCTION_TARGETS[t])),
    );
    if (existing.length > 0) targets = existing;
  }
  const manifestPath = manifestArg
    ? path.resolve(cwd, manifestArg.slice('--manifest='.length))
    : path.join(cwd, 'atom.manifest.json');
  const { manifest, errors } = loadAtomManifest(manifestPath);
  if (!manifest) {
    reportManifestLoadFailure(manifestPath, errors);
    return;
  }
  const block = renderAiInstructions(manifest);
  if (!args.includes('--write') && !args.includes('--check')) {
    console.log(block);
    return;
  }
  // A directory at a guide path crashed --check/--write with a raw
  // EISDIR stack, and --target=all wrote earlier guides before dying
  // on a later one. Check every target's shape before touching any.
  const blocked = blockedDestinations(cwd, targets.map((t) => AI_INSTRUCTION_TARGETS[t]));
  if (blocked.length > 0) {
    console.error('\n❌ Cannot update AI instructions; blocked destination(s):');
    blocked.forEach((entry) => console.error(`  - ${entry}`));
    console.error('   Move or remove the blocking path(s), then run the command again. Nothing was written.\n');
    process.exitCode = 2;
    return;
  }
  for (const t of targets) {
    const file = path.join(cwd, AI_INSTRUCTION_TARGETS[t]);
    const existing = fs.existsSync(file) ? fs.readFileSync(file, 'utf-8') : '';
    if (args.includes('--check')) {
      if (aiInstructionsInSync(existing, manifest)) {
        console.log(`✅ ${AI_INSTRUCTION_TARGETS[t]}: generated block in sync`);
      } else {
        const why = aiInstructionMarkersMalformed(existing)
          ? 'generated block markers damaged (duplicate block, missing END, or orphan END)'
          : 'generated block missing or stale';
        console.error(`❌ ${AI_INSTRUCTION_TARGETS[t]}: ${why} — run: npx atomsystem instructions --target=${t} --write`);
        process.exitCode = 1;
      }
    } else {
      const repaired = aiInstructionMarkersMalformed(existing);
      fs.writeFileSync(file, upsertAiInstructions(existing, block));
      console.log(`✓ ${AI_INSTRUCTION_TARGETS[t]}: generated block ${repaired ? 'repaired and ' : ''}updated (manifest ${manifest.contentHash.slice(0, 12)})`);
    }
  }
}
