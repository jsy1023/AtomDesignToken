import fs from 'fs';
import path from 'path';
import { scanAndRefactorDirectory } from '../refactorEngine';
import { ensureLocalCssLinked } from '../cssLinker';
import { analyzeProject, importAnalyzedProject } from '../projectAnalyzer';
import { AI_COMPONENT_SUBMISSION_TEMPLATE, buildAiComponentSubmissionPrompt } from '../../lib/data/studioData';
import { loadProjectRegistry, saveProjectRegistry, submitComponentSpec } from '../../lib/services/studioRegistryServer';
import { PKG_ROOT, args, copyFileSafe } from './context';

export function handleSkillInstall() {
  const force = args.includes('--force') || args.includes('--overwrite');
  const cwd = process.cwd();
  console.log('\n🤖 Installing AtomSystem Agent Skill & Universal Guidelines...\n');

  // 1. AI Assistant Guidelines
  const srcAgentGuide = path.join(PKG_ROOT, 'presets', 'agents.guide.md');
  if (fs.existsSync(srcAgentGuide)) {
    copyFileSafe(srcAgentGuide, path.join(cwd, 'AGENTS.md'), 'Universal AI Guide (AGENTS.md)', { keepExisting: !force });
    copyFileSafe(srcAgentGuide, path.join(cwd, 'CLAUDE.md'), 'Claude Code Guidelines (CLAUDE.md)', { keepExisting: !force });
    copyFileSafe(srcAgentGuide, path.join(cwd, '.cursorrules'), 'Cursor Rules (.cursorrules)', { keepExisting: !force });
  }

  // 2. Install AI Agent Skill
  const srcSkill = path.join(PKG_ROOT, 'skills', 'atomsystem.skill.md');
  if (fs.existsSync(srcSkill)) {
    copyFileSafe(srcSkill, path.join(cwd, '.agents', 'skills', 'atomsystem', 'SKILL.md'), 'Agent Skill (.agents/skills/atomsystem/SKILL.md)', { keepExisting: !force });
  }

  console.log('\n✨ Agent Skill installed successfully!');
  console.log('📌 Supported AI Assistants:');
  console.log('  - Cursor IDE (.cursorrules)');
  console.log('  - Claude Code (CLAUDE.md)');
  console.log('  - Antigravity / Gemini CLI (.agents/skills/atomsystem/SKILL.md)');
  console.log('  - Universal Coding Agents (AGENTS.md)\n');
}

export function handleRefactor() {
  const cwd = process.cwd();
  const shouldFix = args.includes('--fix');
  const shouldCheck = args.includes('--check');
  // v2: --suggest (and --fix) also match arbitrary hex to the nearest
  // semantic token by Delta-E and report raw HTML migration hints.
  // Plain --check keeps fixed-table semantics so the CI gate is unchanged.
  const shouldSuggest = args.includes('--suggest') || shouldFix;
  const targetDirs = args.filter((a) => !a.startsWith('--') && a !== 'refactor');
  const scanDirs = targetDirs.length > 0 ? targetDirs : ['app', 'components', 'css', 'lib'];

  console.log('\n🔍 AtomSystem Zero-Hardcoding Refactor Engine');
  console.log(`Mode: ${shouldFix ? '⚡ FIX (Automatic Token Replacement)' : shouldSuggest ? '💡 SUGGEST (Nearest Semantic Token + Raw HTML Hints)' : '👀 DRY RUN (Scan & Report Only)'}`);
  console.log(`Target Directories: ${scanDirs.join(', ')}\n`);

  let grandScanned = 0;
  let grandMatches = 0;
  let grandFixed = 0;

  scanDirs.forEach((dirName) => {
    const fullDir = path.resolve(cwd, dirName);
    if (!fs.existsSync(fullDir)) return;

    const report = scanAndRefactorDirectory(fullDir, {
      fix: shouldFix,
      suggest: shouldSuggest,
      rawHtmlHints: shouldSuggest,
      tokensPath: path.join(cwd, 'tokens', 'tokens.json'),
    });
    grandScanned += report.scannedFiles;
    grandMatches += report.totalMatches;
    grandFixed += report.fixedFiles;

    if (report.matches.length > 0) {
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

  console.log('───────────────────────────────────────────────────────');
  console.log(`📊 Refactor Summary:`);
  console.log(`  - Files Scanned: ${grandScanned}`);
  console.log(`  - Hardcoding Patterns Found: ${grandMatches}`);
  if (shouldFix) {
    console.log(`  - Files Successfully Fixed: ${grandFixed}`);
    console.log(`\n✨ Hardcoded styles successfully converted to design tokens!\n`);
  } else {
    console.log(`\n💡 To automatically replace these hardcoded patterns with tokens, run:`);
    console.log(`   npx atomsystem refactor --fix\n`);
    if (shouldCheck && grandMatches > 0) {
      process.exitCode = 1;
    }
  }
}

export function handleSubmit(filePathArg?: string) {
  if (!filePathArg) {
    console.error('\n❌ Please provide a component spec JSON file. Example: npx atomsystem submit rating-chip.atom.json\n');
    console.log('💡 Run "npx atomsystem schema" to print a template JSON spec.\n');
    process.exitCode = 1;
    return;
  }

  const cwd = process.cwd();
  const absPath = path.resolve(cwd, filePathArg);
  if (!fs.existsSync(absPath)) {
    console.error(`\n❌ Spec file not found: ${absPath}\n`);
    process.exitCode = 1;
    return;
  }

  try {
    const raw = JSON.parse(fs.readFileSync(absPath, 'utf-8'));
    const spec = raw?.spec && typeof raw.spec === 'object' ? raw.spec : raw;
    const result = submitComponentSpec(cwd, spec);
    if (!result.success) {
      console.error('\n❌ Component spec validation failed:');
      (result.errors || []).forEach((err) => console.error(`  - ${err}`));
      process.exitCode = 1;
      return;
    }

    console.log(`\n✨ Registered component "${result.component?.id}" into AtomSystem SSOT!\n`);
    (result.filesWritten || []).forEach((f) => console.log(`  ✓ Updated ${f}`));
    console.log('');
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    console.error(`\n❌ Failed to submit component spec: ${msg}\n`);
    process.exitCode = 1;
  }
}

export function handleSync() {
  const cwd = process.cwd();
  const loaded = loadProjectRegistry(cwd);
  const saved = saveProjectRegistry(cwd, loaded.registry);
  console.log(`\n🔄 Synchronized AtomSystem SSOT Registry!`);
  console.log(`  - Components Managed : ${saved.registry.components.length}`);
  console.log(`  - Scanned UI Files   : ${loaded.discoveredFiles.length}`);
  saved.filesWritten.forEach((f) => console.log(`  ✓ Recompiled ${f}`));
  saved.templateErrors.forEach((err) => console.log(`  ⚠ Template: ${err}`));
  if (saved.templateErrors.length > 0) process.exitCode = 1;
  console.log('');
}

export function handleSchema() {
  if (args.includes('--prompt')) {
    console.log(buildAiComponentSubmissionPrompt('요청한 신규 UI 컴포넌트'));
    return;
  }
  console.log(JSON.stringify(AI_COMPONENT_SUBMISSION_TEMPLATE, null, 2));
}

export function handleAnalyze() {
  const cwd = process.cwd();
  const asJson = args.includes('--json');
  const shouldImport = args.includes('--import') || args.includes('--write');
  const asPrompt = args.includes('--prompt');

  const report = analyzeProject(cwd);

  if (asJson) {
    console.log(JSON.stringify(report, null, 2));
    return;
  }

  if (asPrompt) {
    console.log(
      `다음은 기존 프로젝트(${report.scannedFiles}개 파일) 분석 결과입니다. [Type · Variable · Status] 규격에 맞춰 components/ui 및 tokens/tokens.json에 반영할 스펙을 정제해 주세요.\n`
    );
    console.log(`추천 브랜드 컬러: ${report.suggestedBrandColor}`);
    console.log(
      '감지된 컴포넌트 후보:\n' +
        JSON.stringify(
          report.candidates.map((c) => c.spec),
          null,
          2
        )
    );
    return;
  }

  console.log('\n🔍 AtomSystem Project Analyzer\n');
  console.log(`  Scanned Files       : ${report.scannedFiles}`);
  console.log(`  Suggested Brand Hex : ${report.suggestedBrandColor}`);
  console.log(
    `  Top Extracted Colors: ${report.extractedColors
      .slice(0, 6)
      .map((c) => `${c.value}(${c.count})`)
      .join(', ') || 'None'}`
  );
  console.log(`  Component Candidates: ${report.candidates.length}\n`);

  report.candidates.forEach((c) => {
    console.log(
      `  • [${c.sourceKind}] ${c.id} (${c.category}) - ${c.occurrences}회 감지 | variants: ${
        c.detectedVariants.join(', ') || 'default'
      }`
    );
  });

  if (shouldImport) {
    const res = importAnalyzedProject(cwd, {
      themeName: 'Imported Project Theme',
      brandColor: report.suggestedBrandColor,
      specs: report.candidates.map((c) => c.spec),
    });
    console.log('\n✅ Studio SSOT 반영 완료:');
    res.filesWritten.forEach((f) => console.log(`  ✓ ${f}`));
    if (res.errors.length > 0) {
      console.error('  ⚠ 일부 오류:', res.errors.join(' | '));
    }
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

    let copiedAny = false;
    if (!fs.existsSync(targetTokenPath) && fs.existsSync(srcToken)) {
      fs.mkdirSync(path.dirname(targetTokenPath), { recursive: true });
      fs.copyFileSync(srcToken, targetTokenPath);
      copiedAny = true;
    }
    if (!fs.existsSync(targetCssPath) && fs.existsSync(srcCss)) {
      fs.mkdirSync(path.dirname(targetCssPath), { recursive: true });
      fs.copyFileSync(srcCss, targetCssPath);
      copiedAny = true;
    }

    const linkResult = ensureLocalCssLinked(targetCwd);
    if (copiedAny || linkResult.updatedFiles.length > 0) {
      console.log('\n🎨 AtomSystem postinstall:');
      if (copiedAny) {
        console.log('  ✓ Provisioned local tokens/tokens.json & css/atom-ui.css');
      }
      linkResult.updatedFiles.forEach((f) => {
        console.log(`  ✓ Auto-linked local css/atom-ui.css in ${f}`);
      });
      console.log('  👉 Run "npx atomsystem studio" to customize tokens & components.\n');
    }
  } catch {
    // Never fail npm install on postinstall
  }
}
