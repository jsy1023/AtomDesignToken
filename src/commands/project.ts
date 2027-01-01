import fs from 'fs';
import path from 'path';
import { scanAndRefactorDirectory, semanticColorTokens, type RefactorMatch } from '../refactorEngine';
import { ensureLocalCssLinked } from '../cssLinker';
import { analyzeProject, importAnalyzedProject } from '../projectAnalyzer';
import { AI_COMPONENT_SUBMISSION_TEMPLATE, buildAiComponentSubmissionPrompt } from '../../lib/data/studioData';
import {
  findMalformedSsotFiles,
  loadProjectRegistry,
  malformedSsotMessage,
  saveProjectRegistry,
  submitComponentSpec,
} from '../../lib/services/studioRegistryServer';
import {
  AI_INSTRUCTION_TARGETS,
  aiInstructionMarkersMalformed,
  aiInstructionsInSync,
  renderAiInstructions,
  upsertAiInstructions,
  type AiInstructionTarget,
} from '../../lib/services/aiInstructions';
import { loadAtomManifest } from './manifestFile';
import { PKG_ROOT, args, blockedDestinations, copyFileSafe, destinationsOutsideProject, installWriteOutsideProject, readStdinText, refuseMalformedSsot, refuseUnresolvedSsot, failOnRegistryErrors, registryErrorWarning } from './context';
import { decodeAuthoredText, parseJsonStrict } from '../../packages/figma-plugin/src/strictJson';
import { findSsotReferenceIssues, ssotReferenceIssuesMessage } from '../../lib/services/tokenReferenceAudit';

/** Machine-readable outcome of `skill install --json`. */
export interface SkillInstallResult {
  ok: boolean;
  filesWritten?: string[];
  filesKept?: string[];
  instructionsSynced?: string[];
  manifest?: { file: string; contentHash: string };
  blocked?: string[];
  missingSources?: string[];
  error?: string;
}

export function handleSkillInstall() {
  const json = args.includes('--json');
  // In --json mode stdout carries exactly one JSON object; the human
  // install log (per-file ✓/↷ lines, supported-assistant prose) moves
  // to stderr, like init/add.
  const log = console.log;
  if (json) console.log = (...a: unknown[]) => console.error(...a);
  let result: SkillInstallResult;
  try {
    result = runSkillInstall();
  } finally {
    console.log = log;
  }
  if (json) console.log(JSON.stringify(result, null, 2));
}

function runSkillInstall(): SkillInstallResult {
  const force = args.includes('--force') || args.includes('--overwrite');
  const cwd = process.cwd();
  const filesWritten: string[] = [];
  const filesKept: string[] = [];
  const instructionsSynced: string[] = [];
  // In an initialized project the generated AI block is re-rendered
  // from atom.manifest.json; with a malformed SSOT that manifest is
  // stale by definition, so syncing from it would bless a registry
  // that no longer matches the tokens. Refuse before writing guides.
  if (fs.existsSync(path.join(cwd, 'atom.manifest.json')) &&
      refuseMalformedSsot(cwd, 'Nothing was written; AI instructions were not synced from a stale atom.manifest.json.')) {
    return { ok: false, error: malformedSsotMessage(findMalformedSsotFiles(cwd)) };
  }
  if (fs.existsSync(path.join(cwd, 'atom.manifest.json')) &&
      refuseUnresolvedSsot(cwd, 'Nothing was written; AI instructions were not synced from a manifest derived from unresolved token references.')) {
    return { ok: false, error: ssotReferenceIssuesMessage(findSsotReferenceIssues(cwd)) };
  }

  // A broken package (missing preset/skill sources) used to install
  // nothing and still claim success. Check every source before writing.
  const srcAgentGuide = path.join(PKG_ROOT, 'presets', 'agents.guide.md');
  const srcSkill = path.join(PKG_ROOT, 'skills', 'atomsystem.skill.md');
  const srcUxPattern = path.join(PKG_ROOT, 'presets', 'uxPattern.md');
  const missingSources = [srcAgentGuide, srcSkill, srcUxPattern].filter((src) => !fs.existsSync(src));
  if (missingSources.length > 0) {
    console.error('\n❌ AtomSystem package is incomplete; missing bundled file(s):');
    missingSources.forEach((src) => console.error(`  - ${path.relative(PKG_ROOT, src)}`));
    console.error('   Reinstall atomsystem, then run "npx atomsystem skill install" again.\n');
    process.exitCode = 2;
    return { ok: false, error: 'AtomSystem package is incomplete; missing bundled file(s).', missingSources: missingSources.map((src) => path.relative(PKG_ROOT, src).split(path.sep).join('/')) };
  }

  // 1. AI Assistant Guidelines — the same four surfaces init seeds.
  //    GEMINI.md was missing here even though Gemini support is claimed
  //    and `instructions --check` covers it.
  // 2. Agent Skill + the UX pattern spec the skill and the README
  //    promise (the skill tells agents to consult it first).
  const installs: Array<[string, string, string]> = [
    [srcAgentGuide, 'AGENTS.md', 'Universal AI Guide (AGENTS.md)'],
    [srcAgentGuide, 'CLAUDE.md', 'Claude Code Guidelines (CLAUDE.md)'],
    [srcAgentGuide, '.cursorrules', 'Cursor Rules (.cursorrules)'],
    [srcAgentGuide, 'GEMINI.md', 'Gemini Guidelines (GEMINI.md)'],
    [srcSkill, path.join('.agents', 'skills', 'atomsystem', 'SKILL.md'), 'Agent Skill (.agents/skills/atomsystem/SKILL.md)'],
    [srcUxPattern, 'atom.uxPattern.md', 'UX Patterns (atom.uxPattern.md)'],
  ];

  // A directory at a guide path used to count as "already exists, kept
  // your file" while the run claimed success, and a regular file at
  // `.agents` crashed with a raw ENOTDIR stack after the guides were
  // already written. Check every destination's shape before writing.
  const guideDestinations = installs.slice(0, 4).map(([, rel]) => rel);
  const blocked = [
    ...blockedDestinations(cwd, installs.map(([, rel]) => rel)),
    // The guide upsert below rewrites the guides in place, and the
    // skill/spec copies write under --force or when missing; none of
    // those writes may follow a symlink out of the project.
    ...destinationsOutsideProject(cwd, guideDestinations),
    ...installWriteOutsideProject(cwd, installs.slice(4).map(([, rel]) => rel), force),
  ];
  if (blocked.length > 0) {
    console.error('\n❌ Cannot install the Agent Skill; blocked destination(s):');
    blocked.forEach((entry) => console.error(`  - ${entry}`));
    console.error('   Move or remove the blocking path(s), then run "npx atomsystem skill install" again. Nothing was written.\n');
    process.exitCode = 2;
    return { ok: false, error: 'Cannot install the Agent Skill; blocked destination(s). Nothing was written.', blocked };
  }

  console.log('\n🤖 Installing AtomSystem Agent Skill & Universal Guidelines...\n');
  for (const [src, rel, label] of installs) {
    // Empty guides get the preset even without --force (nothing to keep);
    // hand-written content still needs --force to replace.
    const written = copyFileSafe(src, path.join(cwd, rel), label, { keepExisting: !force, seedEmpty: src === srcAgentGuide });
    (written ? filesWritten : filesKept).push(rel.split(path.sep).join('/'));
  }

  // 3. In an initialized project, (re)upsert the generated registry block
  //    into the guides. --force replaces them with the static preset, so
  //    without this the documented sync command itself left
  //    `instructions --check`/doctor reporting drift.
  const manifestPath = path.join(cwd, 'atom.manifest.json');
  let manifestInfo: SkillInstallResult['manifest'];
  if (fs.existsSync(manifestPath)) {
    const { manifest } = loadAtomManifest(manifestPath);
    if (!manifest) {
      console.error('\n❌ Guides installed, but atom.manifest.json could not be read, so the generated AI instruction block was not synced.');
      console.error('   Fix atom.manifest.json (or regenerate it: npx atomsystem manifest), then run: npx atomsystem instructions --target=all --write\n');
      process.exitCode = 1;
      return { ok: false, filesWritten, filesKept, instructionsSynced, error: 'Guides installed, but atom.manifest.json could not be read, so the generated AI instruction block was not synced.' };
    }
    manifestInfo = { file: 'atom.manifest.json', contentHash: manifest.contentHash };
    const block = renderAiInstructions(manifest);
    for (const target of Object.keys(AI_INSTRUCTION_TARGETS) as AiInstructionTarget[]) {
      const rel = AI_INSTRUCTION_TARGETS[target];
      const file = path.join(cwd, rel);
      const existing = fs.existsSync(file) ? decodeAuthoredText(fs.readFileSync(file)) : '';
      if (existing && aiInstructionsInSync(existing, manifest)) continue;
      // Damaged markers (e.g. END deleted): repairing deletes through EOF,
      // which can erase hand-written sections after the block. Leave the
      // file untouched; only an explicit `instructions --write` may repair.
      if (existing && aiInstructionMarkersMalformed(existing)) {
        console.warn(`  ⚠ AI Instructions (${rel}) -> generated-block markers are damaged; file left untouched so hand-written content is kept. Repair explicitly: npx atomsystem instructions --target=${target} --write`);
        continue;
      }
      fs.writeFileSync(file, upsertAiInstructions(existing, block));
      instructionsSynced.push(rel.split(path.sep).join('/'));
      console.log(`  ✓ AI Instructions (${rel}) -> generated block (manifest ${manifest.contentHash.slice(0, 12)})`);
    }
  }

  console.log('\n✨ Agent Skill installed successfully!');
  console.log('📌 Supported AI Assistants:');
  console.log('  - Cursor IDE (.cursorrules)');
  console.log('  - Claude Code (CLAUDE.md)');
  console.log('  - Antigravity / Gemini CLI (.agents/skills/atomsystem/SKILL.md, GEMINI.md)');
  console.log('  - Universal Coding Agents (AGENTS.md)\n');
  return { ok: true, filesWritten, filesKept, instructionsSynced, ...(manifestInfo ? { manifest: manifestInfo } : {}) };
}

export function handleRefactor() {
  const cwd = process.cwd();
  const shouldFix = args.includes('--fix');
  const shouldCheck = args.includes('--check');
  // v2: --suggest (and --fix) also match arbitrary hex to the nearest
  // semantic token by Delta-E and report raw HTML migration hints.
  // The plain dry run is the preview for --fix, so it detects the same
  // patterns report-only; otherwise it showed 0 patterns for a page
  // --fix then rewrote. Plain --check keeps fixed-table semantics for
  // colors (--check --suggest opts into arbitrary-hex matching), but
  // raw-tag detection below is deterministic and token-free, so the
  // CI gate always includes it.
  const shouldSuggest = args.includes('--suggest') || shouldFix || !shouldCheck;
  // --json: one parseable object on stdout (every match, not the
  // 15-match human preview), human text on stderr. This was the last
  // CI gate without it, so agents fixing a --check failure had to
  // parse the emoji summary to learn file/line/original.
  const json = args.includes('--json');
  const mode = shouldFix ? 'fix' : shouldCheck ? 'check' : args.includes('--suggest') ? 'suggest' : 'dry-run';
  const refuse = (error: string, hint: string) => {
    if (json) {
      console.log(JSON.stringify({ ok: false, mode, suggest: shouldSuggest, targets: [], scannedFiles: 0, totalMatches: 0, fixedFiles: 0, matches: [], errors: [], error }, null, 2));
    }
    console.error(`\n❌ ${error}`);
    console.error(`   ${hint}\n`);
    process.exitCode = 2;
  };
  const targetDirs = args.filter((a) => !a.startsWith('--') && a !== 'refactor');
  // src/ and pages/ are where Vite/Next-pages projects keep their screens;
  // without them an initialized src-layout project scanned only the
  // css/atom-ui.css that init created (ignored as a token root), found
  // 0 files, and the ci-init guard passed over hardcoded screens.
  const scanDirs = targetDirs.length > 0 ? targetDirs : ['app', 'src', 'pages', 'components', 'css', 'lib'];

  // A mistyped target used to be skipped silently: `refactor srcc --check`
  // scanned 0 files and exited 0, turning the CI gate into a false green,
  // and `--fix` fixed the existing targets while claiming full success.
  // Reject before scanning or writing anything. With no explicit target,
  // at least one default directory must exist instead of passing with an
  // empty scan.
  const missingDirs = scanDirs.filter((dirName) => !fs.existsSync(path.resolve(cwd, dirName)));
  if (targetDirs.length > 0 && missingDirs.length > 0) {
    refuse(`Refactor target not found: ${missingDirs.join(', ')}`,
      'Check the path, or run "npx atomsystem refactor <dir>..." with existing directories.');
    return;
  }
  if (targetDirs.length === 0 && missingDirs.length === scanDirs.length) {
    refuse(`None of the default refactor directories exist here: ${scanDirs.join(', ')}`,
      'Run from the project root, or name the directories to scan: npx atomsystem refactor <dir>...');
    return;
  }

  // Duplicate or overlapping targets (`app app`, `app app/page.tsx`)
  // would scan (and with --fix rewrite) the same files once per
  // mention, inflating every count. Keep each target once and drop
  // targets already covered by another named directory.
  const resolvedDirs = scanDirs.map((dirName) => path.resolve(cwd, dirName));
  const effectiveScanDirs = scanDirs.filter((dirName, i) => {
    const self = resolvedDirs[i];
    return !resolvedDirs.some((other, j) => j !== i && (other === self ? j < i : self.startsWith(other + path.sep)));
  });

  // The suggest pass (dry run, --fix, --check --suggest) matches
  // arbitrary hex against semantic tokens from tokens/tokens.json.
  // Without loadable tokens it silently skipped that pass and exited 0
  // with 0 patterns over hardcoded hex. Reject before scanning or
  // writing; plain --check keeps fixed-table semantics without tokens.
  if (shouldSuggest) {
    let tokensDoc: unknown = null;
    try {
      tokensDoc = parseJsonStrict(
        fs.readFileSync(path.join(cwd, 'tokens', 'tokens.json')),
      );
    } catch {
      tokensDoc = null;
    }
    if (semanticColorTokens(tokensDoc).length === 0) {
      refuse(
        'Cannot run the suggest pass: no semantic color tokens could be loaded from tokens/tokens.json (missing, malformed, or empty theme.semantic).',
        'Run "npx atomsystem init" to install tokens, or use plain "refactor --check" for the fixed-table gate. Nothing was written.',
      );
      return;
    }
  }

  if (!json) {
    console.log('\n🔍 AtomSystem Zero-Hardcoding Refactor Engine');
    console.log(`Mode: ${shouldFix ? '⚡ FIX (Automatic Token Replacement)' : args.includes('--suggest') ? '💡 SUGGEST (Nearest Semantic Token + Raw HTML Hints)' : '👀 DRY RUN (Scan & Report Only)'}`);
    console.log(`Target Directories: ${effectiveScanDirs.join(', ')}\n`);
  }

  let grandScanned = 0;
  let grandMatches = 0;
  let grandFixed = 0;
  const grandErrors: string[] = [];
  const allMatches: RefactorMatch[] = [];

  effectiveScanDirs.forEach((dirName) => {
    const fullDir = path.resolve(cwd, dirName);
    if (!fs.existsSync(fullDir)) return;

    const report = scanAndRefactorDirectory(fullDir, {
      fix: shouldFix,
      suggest: shouldSuggest,
      rawHtmlHints: true,
      tokensPath: path.join(cwd, 'tokens', 'tokens.json'),
      // Fix writes stay inside the project: a discovered symlink that
      // resolves outside must not rewrite an outside file behind an
      // in-project path. An explicitly named target outside the
      // project keeps itself as the boundary.
      writeRoot:
        fullDir === cwd || fullDir.startsWith(`${cwd}${path.sep}`) ? cwd : fullDir,
    });
    grandScanned += report.scannedFiles;
    grandMatches += report.totalMatches;
    grandFixed += report.fixedFiles;
    grandErrors.push(...report.errors);
    allMatches.push(...report.matches);

    if (!json && report.matches.length > 0) {
      console.log(`📁 In [${dirName}]: Found ${report.matches.length} hardcoding pattern(s)`);
      // Display first 15 matches as preview
      const previewMatches = report.matches.slice(0, 15);
      previewMatches.forEach((m) => {
        console.log(`   ${m.file}:${m.line} -> [${m.original}] ➔ [${m.replacement}] (${m.type})`);
        if (m.hint) console.log(`      ↳ ${m.hint}`);
      });
      if (report.matches.length > 15) {
        console.log(`   ...and ${report.matches.length - 15} more pattern(s)`);
      }
      console.log('');
    }
  });

  if (!json) {
    console.log('───────────────────────────────────────────────────────');
    console.log(`📊 Refactor Summary:`);
    console.log(`  - Files Scanned: ${grandScanned}`);
    console.log(`  - Hardcoding Patterns Found: ${grandMatches}`);
  }
  if (grandErrors.length > 0) {
    // Unscanned entries (broken symlink, cycle, unreadable file) mean
    // this run cannot vouch for the whole tree: --check must not pass
    // and --fix must not claim full success.
    console.error(`\n❌ ${grandErrors.length} entr${grandErrors.length === 1 ? 'y' : 'ies'} could not be scanned:`);
    grandErrors.forEach((entry) => console.error(`  - ${entry}`));
    console.error('   Fix or remove the blocking path(s), then run refactor again.\n');
    process.exitCode = 2;
  } else if (grandScanned === 0) {
    // Scanning nothing must not pass (or claim a fix): the directories
    // exist but hold no scannable source, e.g. only init's atom-ui.css.
    console.error('\n❌ Scanned 0 files, so there is nothing this run can vouch for. Run from the project root, or name the directories that hold your screens: npx atomsystem refactor <dir>...\n');
    process.exitCode = 2;
  } else if (shouldFix) {
    if (!json) {
      console.log(`  - Files Successfully Fixed: ${grandFixed}`);
      console.log(`\n✨ Hardcoded styles successfully converted to design tokens!\n`);
    }
  } else {
    if (!json) {
      console.log(`\n💡 To automatically replace these hardcoded patterns with tokens, run:`);
      console.log(`   npx atomsystem refactor --fix\n`);
    }
    if (shouldCheck && grandMatches > 0) {
      process.exitCode = 1;
    }
  }
  if (json) {
    console.log(JSON.stringify({
      ok: !process.exitCode,
      mode,
      suggest: shouldSuggest,
      targets: effectiveScanDirs,
      scannedFiles: grandScanned,
      totalMatches: grandMatches,
      fixedFiles: grandFixed,
      matches: allMatches,
      errors: grandErrors,
    }, null, 2));
  }
}

export function handleSubmit(filePathArg?: string, json = false) {
  // --json: stdout carries exactly one JSON object; the human log moves
  // to stderr (same contract as add/refactor --json).
  const log = json
    ? (...logArgs: unknown[]) => console.error(...logArgs)
    : (...logArgs: unknown[]) => console.log(...logArgs);
  const emit = (data: Record<string, unknown>) => {
    if (json) console.log(JSON.stringify(data, null, 2));
  };
  if (!filePathArg) {
    console.error('\n❌ Please provide a component spec JSON file. Example: npx atomsystem submit rating-chip.atom.json\n');
    log('💡 Run "npx atomsystem schema" to print a template JSON spec.\n');
    process.exitCode = 1;
    emit({ ok: false, error: 'Please provide a component spec JSON file. Example: npx atomsystem submit rating-chip.atom.json' });
    return;
  }

  const cwd = process.cwd();
  // `-` reads the spec JSON from stdin, so a generated spec can be
  // piped straight in (`... | atomsystem submit -`) instead of written
  // to a temp file first, like `plan --check -`.
  const fromStdin = filePathArg === '-';
  const absPath = path.resolve(cwd, filePathArg);
  if (!fromStdin && !fs.existsSync(absPath)) {
    console.error(`\n❌ Spec file not found: ${absPath}\n`);
    process.exitCode = 1;
    emit({ ok: false, error: `Spec file not found: ${absPath}` });
    return;
  }

  try {
    const raw = parseJsonStrict(
      fromStdin
        ? readStdinText('cat rating-chip.atom.json | npx atomsystem submit -')
        : fs.readFileSync(absPath),
    );
    const spec = (raw as any)?.spec && typeof (raw as any).spec === 'object' ? (raw as any).spec : raw;
    const result = submitComponentSpec(cwd, spec);
    if (!result.success) {
      console.error('\n❌ Component spec validation failed:');
      (result.errors || []).forEach((err) => console.error(`  - ${err}`));
      process.exitCode = 1;
      emit({ ok: false, errors: result.errors || [] });
      return;
    }

    const registryErrors = {
      specErrors: result.specErrors || [],
      templateErrors: result.templateErrors || [],
    };
    failOnRegistryErrors(registryErrors);
    const registryWarning = registryErrorWarning(registryErrors);
    log(`\n✨ Registered component "${result.component?.id}" into AtomSystem SSOT!\n`);
    (result.filesWritten || []).forEach((f) => log(`  ✓ Updated ${f}`));
    registryErrors.specErrors.forEach((e) =>
      e.errors.forEach((err) => log(`  ⚠ Invalid spec ${e.file}: ${err}`))
    );
    registryErrors.templateErrors.forEach((err) => log(`  ⚠ Template: ${err}`));
    if (registryWarning) log(`\n${registryWarning}`);
    log('');
    emit({
      ok: !registryWarning,
      component: result.component
        ? { id: result.component.id, name: result.component.name }
        : null,
      filesWritten: result.filesWritten || [],
      specErrors: registryErrors.specErrors,
      templateErrors: registryErrors.templateErrors,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    console.error(fromStdin
      ? `\n❌ Failed to submit component spec from stdin: ${msg}\n`
      : `\n❌ Failed to submit component spec: ${msg}\n`);
    process.exitCode = 1;
    emit({ ok: false, error: msg });
  }
}

export function handleSync(json = false) {
  const log = json
    ? (...logArgs: unknown[]) => console.error(...logArgs)
    : (...logArgs: unknown[]) => console.log(...logArgs);
  const emit = (data: Record<string, unknown>) => {
    if (json) console.log(JSON.stringify(data, null, 2));
  };
  const cwd = process.cwd();
  // A malformed tokens/tokens.json used to fall back to the baseline
  // registry and get overwritten with defaults while sync claimed success.
  const malformedFiles = findMalformedSsotFiles(cwd);
  if (malformedFiles.length > 0) {
    const message = malformedSsotMessage(malformedFiles);
    console.error(`\n❌ ${message}\n`);
    process.exitCode = 2;
    emit({ ok: false, error: message, malformedFiles });
    return;
  }
  const loaded = loadProjectRegistry(cwd);
  let saved;
  try {
    saved = saveProjectRegistry(cwd, loaded.registry);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`\n❌ ${message}\n`);
    process.exitCode = 2;
    emit({ ok: false, error: message });
    return;
  }
  log(`\n🔄 Synchronized AtomSystem SSOT Registry!`);
  log(`  - Components Managed : ${saved.registry.components.length}`);
  log(`  - Scanned UI Files   : ${loaded.discoveredFiles.length}`);
  saved.filesWritten.forEach((f) => log(`  ✓ Recompiled ${f}`));
  saved.templateErrors.forEach((err) => log(`  ⚠ Template: ${err}`));
  loaded.specErrors.forEach((e) =>
    e.errors.forEach((err) => log(`  ⚠ Invalid spec ${e.file}: ${err}`))
  );
  const ok = saved.templateErrors.length === 0 && loaded.specErrors.length === 0;
  if (!ok) process.exitCode = 1;
  log('');
  emit({
    ok,
    components: saved.registry.components.length,
    scannedFiles: loaded.discoveredFiles.length,
    filesWritten: saved.filesWritten,
    templateErrors: saved.templateErrors,
    specErrors: loaded.specErrors,
  });
}

export function handleSchema() {
  // The request names the component in the printed prompt. It used to be
  // hard-coded to the placeholder "요청한 신규 UI 컴포넌트" with no way to
  // pass the real request (`schema --prompt "별점 칩"` exited 2), so the
  // copied prompt asked the AI to design a placeholder.
  const eqPrompt = args.find((a) => a.startsWith('--prompt='));
  if (args.includes('--prompt') || eqPrompt) {
    const request = (eqPrompt
      ? eqPrompt.slice('--prompt='.length).trim()
      : args.slice(1).filter((a) => !a.startsWith('-')).join(' ').trim()) || '요청한 신규 UI 컴포넌트';
    const prompt = buildAiComponentSubmissionPrompt(request);
    // --json wraps the prompt with the request it was built for, so an
    // agent appending --json uniformly gets one parseable object
    // instead of an unknown-flag exit 2.
    if (args.includes('--json')) {
      console.log(JSON.stringify({ ok: true, request, prompt }, null, 2));
    } else {
      console.log(prompt);
    }
    return;
  }
  // Plain schema already prints the bare JSON template; --json is
  // accepted for uniformity with every other command and prints the
  // same template object.
  console.log(JSON.stringify(AI_COMPONENT_SUBMISSION_TEMPLATE, null, 2));
}

export function handleAnalyze() {
  const cwd = process.cwd();
  const asJson = args.includes('--json');
  const shouldImport = args.includes('--import') || args.includes('--write');
  const asPrompt = args.includes('--prompt');

  const report = analyzeProject(cwd);

  // Plain --json prints the bare report; --import --json imports and
  // prints one outcome object ({ok, imported, filesWritten, errors,
  // report}) so agents need not parse the human log.
  if (asJson && !shouldImport && !asPrompt) {
    console.log(JSON.stringify(report, null, 2));
    return;
  }
  const log = asJson ? console.error : console.log;
  const emitImport = (outcome: Record<string, unknown>) => {
    if (asJson) console.log(JSON.stringify({ report, ...outcome }, null, 2));
  };

  if (asPrompt) {
    // --json wraps the same prompt text as {ok, prompt, report} (like
    // schema --prompt / plan --code), so agents appending --json
    // uniformly need not scrape the human prompt off stdout.
    const prompt = [
      `다음은 기존 프로젝트(${report.scannedFiles}개 파일) 분석 결과입니다. [Type · Variable · Status] 규격에 맞춰 components/ui 및 tokens/tokens.json에 반영할 스펙을 정제해 주세요.\n`,
      report.brandColorDetected
        ? `추천 브랜드 컬러: ${report.suggestedBrandColor}`
        : '추천 브랜드 컬러: 감지되지 않음 (중립 색상만 있거나 스캔한 파일이 없음 — 기본값을 브랜드로 쓰지 마세요)',
      '감지된 컴포넌트 후보:\n' +
        JSON.stringify(
          report.candidates.map((c) => c.spec),
          null,
          2
        ),
    ].join('\n');
    if (asJson) {
      console.log(JSON.stringify({ ok: true, prompt, report }, null, 2));
    } else {
      console.log(prompt);
    }
    return;
  }

  log('\n🔍 AtomSystem Project Analyzer\n');
  log(`  Scanned Files       : ${report.scannedFiles}`);
  for (const scanError of report.scanErrors) {
    console.error(`  ⚠ 스캔하지 못한 항목: ${scanError}`);
  }
  log(
    `  Suggested Brand Hex : ${report.brandColorDetected ? report.suggestedBrandColor : '(감지 안 됨 — 기본값은 import에 쓰지 않음)'}`
  );
  log(
    `  Top Extracted Colors: ${report.extractedColors
      .slice(0, 6)
      .map((c) => `${c.value}(${c.count})`)
      .join(', ') || 'None'}`
  );
  log(`  Component Candidates: ${report.candidates.length}\n`);

  report.candidates.forEach((c) => {
    log(
      `  • [${c.sourceKind}] ${c.id} (${c.category}) - ${c.occurrences}회 감지 | variants: ${
        c.detectedVariants.join(', ') || 'default'
      }`
    );
  });

  if (shouldImport) {
    const malformedFiles = findMalformedSsotFiles(cwd);
    if (malformedFiles.length > 0) {
      const error = malformedSsotMessage(malformedFiles);
      console.error(`\n❌ ${error}\n`);
      emitImport({ ok: false, imported: false, filesWritten: [], errors: [error], error, blocked: malformedFiles });
      process.exitCode = 2;
      return;
    }
    // Nothing extracted means nothing to import: suggestedBrandColor is a
    // hard-coded fallback then, and importing it switched the active theme
    // to a default-color "Imported Project Theme" on zero evidence.
    if (report.scannedFiles === 0) {
      const error =
        '스캔한 소스 파일이 0개라 import할 분석 결과가 없습니다. SSOT는 바꾸지 않았어요. ' +
        'src/ · app/ · components/ · pages/ · styles/ 아래(또는 프로젝트 루트)의 .tsx/.jsx/.ts/.js/.css/.scss 파일이 분석 대상입니다.';
      console.error(`\n❌ ${error}\n`);
      emitImport({ ok: false, imported: false, filesWritten: [], errors: [error], error });
      process.exitCode = 2;
      return;
    }
    if (!report.brandColorDetected && report.candidates.length === 0) {
      const error =
        '브랜드 컬러도 컴포넌트 후보도 감지되지 않아 import할 내용이 없습니다. SSOT는 바꾸지 않았어요. ' +
        '기본 브랜드 컬러를 실제 프로젝트 색상인 것처럼 반영하지 않습니다.';
      console.error(`\n❌ ${error}\n`);
      emitImport({ ok: false, imported: false, filesWritten: [], errors: [error], error });
      process.exitCode = 2;
      return;
    }
    let res;
    try {
      res = importAnalyzedProject(cwd, {
        themeName: 'Imported Project Theme',
        // Candidates without a detected brand color import specs only; the
        // fallback color must not become the active theme.
        brandColor: report.brandColorDetected ? report.suggestedBrandColor : undefined,
        specs: report.candidates.map((c) => c.spec),
      });
    } catch (err: unknown) {
      const error = err instanceof Error ? err.message : String(err);
      console.error(`\n❌ ${error}\n`);
      emitImport({ ok: false, imported: false, filesWritten: [], errors: [error], error });
      process.exitCode = 2;
      return;
    }
    // Import is also the onboarding path for a project that never ran
    // init: registering components/theme is not enough to use them.
    // Without a CSS link the imported components render unstyled, and
    // without any AI instruction file the next `check` fails on the
    // missing generated block — both behind this success banner. Link
    // the generated CSS into the global stylesheet (like init) and
    // seed AGENTS.md when no instruction file exists yet (existing
    // guides were already refreshed by the registry save).
    const cssLink = ensureLocalCssLinked(cwd);
    const instructionsCreated: string[] = [];
    const hasInstructionFile = (Object.values(AI_INSTRUCTION_TARGETS) as string[]).some((rel) =>
      fs.existsSync(path.join(cwd, rel))
    );
    // A dangling AGENTS.md symlink reads as "missing" to existsSync but
    // writeFileSync would follow it out of the project; leave it alone.
    const agentsDangling = (() => {
      try {
        return fs.lstatSync(path.join(cwd, AI_INSTRUCTION_TARGETS.agents)).isSymbolicLink();
      } catch {
        return false;
      }
    })();
    if (!hasInstructionFile && !agentsDangling) {
      const { manifest } = loadAtomManifest(path.join(cwd, 'atom.manifest.json'));
      if (manifest) {
        fs.writeFileSync(
          path.join(cwd, AI_INSTRUCTION_TARGETS.agents),
          upsertAiInstructions('', renderAiInstructions(manifest))
        );
        instructionsCreated.push(AI_INSTRUCTION_TARGETS.agents);
      }
    }
    const filesWritten = [
      ...new Set([...res.filesWritten, ...cssLink.updatedFiles, ...instructionsCreated]),
    ];
    log('\n✅ Studio SSOT 반영 완료:');
    filesWritten.forEach((f: string) => log(`  ✓ ${f}`));
    if (cssLink.foundCssFiles.length === 0) {
      log(
        '  ⚠ 전역 CSS 파일(app/globals.css 등)을 찾지 못해 css/atom-ui.css를 연결하지 못했습니다. ' +
          '전역 CSS에 css/atom-ui.css를 가리키는 @import를 추가하세요. 연결 전에는 컴포넌트 스타일이 적용되지 않습니다.'
      );
    }
    if (res.brandColor) {
      log(`  🎨 브랜드 테마 적용: ${res.activeThemeId} (${res.brandColor})`);
      if (res.previousThemeId && res.previousThemeId !== res.activeThemeId) {
        log(
          `  ⚠ 활성 테마가 ${res.previousThemeId}에서 ${res.activeThemeId}(으)로 바뀌었습니다. ` +
            `되돌리려면: npx atomsystem theme --set=${res.previousThemeId}`
        );
      }
    }
    if (res.errors.length > 0) {
      console.error('  ⚠ 일부 오류:', res.errors.join(' | '));
      process.exitCode = 1;
    }
    failOnRegistryErrors(res);
    const registryWarning = registryErrorWarning(res);
    res.specErrors.forEach((e) =>
      e.errors.forEach((err) => log(`  ⚠ Invalid spec ${e.file}: ${err}`))
    );
    res.templateErrors.forEach((err) => log(`  ⚠ Template: ${err}`));
    if (registryWarning) log(`\n${registryWarning}`);
    emitImport({
      ok: res.errors.length === 0 && !registryWarning,
      imported: true,
      filesWritten,
      cssLink,
      instructionsCreated,
      errors: res.errors,
      specErrors: res.specErrors,
      templateErrors: res.templateErrors,
      previousThemeId: res.previousThemeId,
      activeThemeId: res.activeThemeId,
      brandColor: res.brandColor,
    });
  } else {
    console.log('\n💡 팁:');
    console.log('  - 바로 스튜디오/SSOT에 반영하려면: npx atomsystem analyze --import');
    console.log('  - 스튜디오 웹 UI에서 선택 반영하려면: npx atomsystem studio 실행 후 [프로젝트 불러오기]\n');
  }
}

export function handlePostinstall() {
  try {
    const targetCwd = process.env.INIT_CWD;
    if (!targetCwd) return;
    if (path.resolve(targetCwd) === path.resolve(PKG_ROOT)) return;
    if (!fs.existsSync(path.join(targetCwd, 'package.json'))) return;

    const targetTokenPath = path.join(targetCwd, 'tokens', 'tokens.json');
    const targetCssPath = path.join(targetCwd, 'css', 'atom-ui.css');
    const srcToken = path.join(PKG_ROOT, 'tokens', 'tokens.json');
    const srcCss = path.join(PKG_ROOT, 'css', 'atom-ui.css');

    // Each destination is independent: a wrong-shaped tokens/ (a regular
    // file) must not silently block css provisioning or linking, and a
    // skipped file is named with its reason, never claimed as provisioned.
    // Postinstall still never fails npm install.
    const provisioned: string[] = [];
    const skipped: string[] = [];
    const provision = (relDir: string, relFile: string, src: string, dest: string) => {
      try {
        const dirPath = path.join(targetCwd, relDir);
        if (fs.existsSync(dirPath) && !fs.statSync(dirPath).isDirectory()) {
          skipped.push(`${relDir} exists but is not a directory`);
          return;
        }
        if (fs.existsSync(dest)) {
          if (!fs.statSync(dest).isFile()) {
            skipped.push(`${relFile} exists but is not a regular file`);
          }
          return;
        }
        if (!fs.existsSync(src)) return;
        fs.mkdirSync(dirPath, { recursive: true });
        fs.copyFileSync(src, dest);
        provisioned.push(relFile);
      } catch (err) {
        skipped.push(`${relFile} could not be provisioned (${err instanceof Error ? err.message : String(err)})`);
      }
    };
    provision('tokens', 'tokens/tokens.json', srcToken, targetTokenPath);
    provision('css', 'css/atom-ui.css', srcCss, targetCssPath);

    // Only link when the local CSS actually exists as a regular file;
    // linking to a blocked/absent css/atom-ui.css would break the build.
    const cssReady = fs.existsSync(targetCssPath) && fs.statSync(targetCssPath).isFile();
    const linkResult = cssReady ? ensureLocalCssLinked(targetCwd) : { updatedFiles: [] as string[] };
    if (provisioned.length > 0 || skipped.length > 0 || linkResult.updatedFiles.length > 0) {
      console.log('\n🎨 AtomSystem postinstall:');
      provisioned.forEach((f) => console.log(`  ✓ Provisioned local ${f}`));
      skipped.forEach((s) => console.log(`  ⚠ Skipped: ${s}`));
      linkResult.updatedFiles.forEach((f) => {
        console.log(`  ✓ Auto-linked local css/atom-ui.css in ${f}`);
      });
      console.log('  👉 Run "npx atomsystem studio" to customize tokens & components.\n');
    }
  } catch {
    // Never fail npm install on postinstall
  }
}
