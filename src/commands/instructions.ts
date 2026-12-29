import fs from 'fs';
import path from 'path';
import { AI_INSTRUCTION_TARGETS, aiInstructionMarkersMalformed, aiInstructionsInSync, renderAiInstructions, upsertAiInstructions, type AiInstructionTarget } from '../../lib/services/aiInstructions';
import { decodeAuthoredText } from '../../packages/figma-plugin/src/strictJson';
import { args, blockedDestinations, destinationsOutsideProject } from './context';
import { loadAtomManifest, malformedSsotForOwnManifest, reportMalformedSsotGate, reportManifestLoadFailure, reportSpecErrorGate, reportUnresolvedSsotGate, specErrorsForOwnManifest, specErrorsMessage, unresolvedSsotForOwnManifest } from './manifestFile';
import { hasSsotReferenceIssues, ssotReferenceIssuesMessage } from '../../lib/services/tokenReferenceAudit';
import { malformedSsotMessage } from '../../lib/services/studioRegistryServer';

export interface InstructionsCommandResult {
  data: Record<string, unknown>;
  exitCode: number;
}

/**
 * `atomsystem instructions [--target=agents|claude|cursor|gemini|all]
 *                           [--write [--json] | --check [--json]]
 *                           [--manifest=<path>]`
 *
 * Renders the AI instruction registry block from atom.manifest.json so
 * AGENTS.md / CLAUDE.md / .cursorrules / GEMINI.md cannot drift from the
 * registered components/tokens/templates. Default prints the block;
 * --write upserts it into the target file(s) preserving hand-written
 * content; --check exits 1 when a target is missing or stale.
 * --check --json emits one parseable object ({ok, targets:[{target,
 * file, ok, reason?}]}, or {ok:false, error} on a refused run) and
 * --write --json one ({ok, targets:[{target, file, status}],
 * manifest:{contentHash}}; status created|updated|repaired|unchanged)
 * so an agent/CI does not parse the human lines; human text stays on
 * stderr.
 * `collect` returns the result without printing or setting the exit
 * code, for the `check --json` umbrella.
 */
export function handleInstructions(collect = false): InstructionsCommandResult {
  const json = args.includes('--json');
  const finish = (
    data: Record<string, unknown>,
    exitCode: number,
    plain: () => void,
  ): InstructionsCommandResult => {
    if (collect) return { data, exitCode };
    if (json) console.log(JSON.stringify(data, null, 2));
    plain();
    if (exitCode) process.exitCode = exitCode;
    return { data, exitCode };
  };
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
    return finish({ ok: false, error: `unknown --target: ${target}` }, 2, () => {
      console.error(`\n❌ 알 수 없는 --target: ${target} (agents|claude|cursor|gemini|all)\n`);
    });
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
  // This project's own manifest is derived from tokens/tokens.json, so
  // with a malformed SSOT it is stale by definition: rendering the guide
  // block from it kept claiming the old token ids while --write/--check
  // exited 0 and the gate stayed green (manifest already refuses the
  // same state). An explicit external --manifest is not derived from
  // this cwd's SSOT, so it stays usable; absent/empty SSOT is fine.
  const malformedFiles = malformedSsotForOwnManifest(cwd, manifestPath);
  if (malformedFiles.length > 0) {
    if (collect) {
      return { data: { ok: false, error: malformedSsotMessage(malformedFiles), malformedFiles }, exitCode: 2 };
    }
    if (json) {
      console.log(JSON.stringify({ ok: false, error: malformedSsotMessage(malformedFiles), malformedFiles }, null, 2));
    }
    reportMalformedSsotGate(malformedFiles, 'Nothing was written; AI instructions were not generated from a stale atom.manifest.json.', false);
    return { data: { ok: false, error: malformedSsotMessage(malformedFiles), malformedFiles }, exitCode: 2 };
  }
  // A manifest regenerated around a typo'd alias registers the phantom
  // token id; rendering the guide from it told AI agents to use a token
  // that does not exist. Same own-manifest contract as malformed SSOT.
  // --check is a read-only gate (exit 1 like a stale guide); refusing
  // to render/write keeps exit 2.
  const referenceIssues = unresolvedSsotForOwnManifest(cwd, manifestPath);
  if (hasSsotReferenceIssues(referenceIssues)) {
    const data = {
      ok: false,
      error: ssotReferenceIssuesMessage(referenceIssues),
      unresolved: referenceIssues.unresolved,
      unknownActiveTheme: referenceIssues.unknownActiveTheme,
      divergence: referenceIssues.divergence,
    };
    const exitCode = args.includes('--check') ? 1 : 2;
    if (collect) return { data, exitCode };
    if (json) console.log(JSON.stringify(data, null, 2));
    reportUnresolvedSsotGate(referenceIssues, 'Nothing was written; AI instructions were not generated from a manifest derived from unresolved token references.', false, exitCode);
    return { data, exitCode };
  }
  // Same own-manifest contract for invalid component specs: sync
  // registers a broken custom component file and check/doctor fail on
  // it, but instructions rendered/wrote/checked the stored manifest
  // alone, blessing the broken component for AI agents. --check is a
  // read-only gate (exit 1); refusing to render/write keeps exit 2.
  const specErrors = specErrorsForOwnManifest(cwd, manifestPath);
  if (specErrors.length > 0) {
    const data = { ok: false, error: specErrorsMessage(specErrors), specErrors };
    const exitCode = args.includes('--check') ? 1 : 2;
    if (collect) return { data, exitCode };
    if (json) console.log(JSON.stringify(data, null, 2));
    reportSpecErrorGate(specErrors, 'Nothing was written; AI instructions were not generated from a registry check/doctor refuse.', false, exitCode);
    return { data, exitCode };
  }
  const { manifest, errors } = loadAtomManifest(manifestPath);
  if (!manifest) {
    const data = { ok: false, error: `cannot read manifest: ${manifestPath}`, errors };
    if (collect) return { data, exitCode: 2 };
    if (json) console.log(JSON.stringify(data, null, 2));
    reportManifestLoadFailure(manifestPath, errors, false);
    return { data, exitCode: 2 };
  }
  const block = renderAiInstructions(manifest);
  if (!args.includes('--write') && !args.includes('--check')) {
    console.log(block);
    return { data: { ok: true }, exitCode: 0 };
  }
  // A directory at a guide path crashed --check/--write with a raw
  // EISDIR stack, and --target=all wrote earlier guides before dying
  // on a later one. Check every target's shape before touching any.
  const blocked = [
    ...blockedDestinations(cwd, targets.map((t) => AI_INSTRUCTION_TARGETS[t])),
    // --check only reads the guides; --write regenerates the block
    // and must not follow a symlink out of the project.
    ...(args.includes('--write')
      ? destinationsOutsideProject(cwd, targets.map((t) => AI_INSTRUCTION_TARGETS[t]))
      : []),
  ];
  if (blocked.length > 0) {
    return finish({ ok: false, error: 'blocked destination', blocked }, 2, () => {
      console.error('\n❌ Cannot update AI instructions; blocked destination(s):');
      blocked.forEach((entry) => console.error(`  - ${entry}`));
      console.error('   Move or remove the blocking path(s), then run the command again. Nothing was written.\n');
    });
  }
  if (args.includes('--check')) {
    const results = targets.map((t) => {
      const file = path.join(cwd, AI_INSTRUCTION_TARGETS[t]);
      const existing = fs.existsSync(file) ? decodeAuthoredText(fs.readFileSync(file)) : '';
      const ok = aiInstructionsInSync(existing, manifest);
      return {
        target: t,
        file: AI_INSTRUCTION_TARGETS[t],
        ok,
        ...(ok
          ? {}
          : {
              reason: aiInstructionMarkersMalformed(existing)
                ? 'generated block markers damaged (duplicate block, missing END, or orphan END)'
                : 'generated block missing or stale',
            }),
      };
    });
    const ok = results.every((r) => r.ok);
    return finish({ ok, targets: results }, ok ? 0 : 1, () => {
      for (const r of results) {
        if (r.ok) {
          if (!json) console.log(`✅ ${r.file}: generated block in sync`);
        } else {
          console.error(`❌ ${r.file}: ${r.reason} — run: npx atomsystem instructions --target=${r.target} --write`);
        }
      }
    });
  }
  const results = targets.map((t) => {
    const file = path.join(cwd, AI_INSTRUCTION_TARGETS[t]);
    const existed = fs.existsSync(file);
    const existing = existed ? decodeAuthoredText(fs.readFileSync(file)) : '';
    const repaired = aiInstructionMarkersMalformed(existing);
    const next = upsertAiInstructions(existing, block);
    const status = !existed
      ? 'created'
      : repaired
        ? 'repaired'
        : next === existing
          ? 'unchanged'
          : 'updated';
    if (status !== 'unchanged') fs.writeFileSync(file, next);
    return { target: t, file: AI_INSTRUCTION_TARGETS[t], status };
  });
  return finish(
    { ok: true, targets: results, manifest: { contentHash: manifest.contentHash } },
    0,
    () => {
      for (const r of results) {
        const line = r.status === 'unchanged'
          ? `✓ ${r.file}: generated block already in sync (manifest ${manifest.contentHash.slice(0, 12)})`
          : `✓ ${r.file}: generated block ${r.status === 'repaired' ? 'repaired and ' : ''}updated (manifest ${manifest.contentHash.slice(0, 12)})`;
        if (json) console.error(line);
        else console.log(line);
      }
    },
  );
}
