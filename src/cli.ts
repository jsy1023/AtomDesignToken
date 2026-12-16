#!/usr/bin/env node
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import inquirer from 'inquirer';
import { startLocalTokenStudio } from './studioServer';
import { applyThemeById, startFloatingThemeServer } from './themeFloatingServer';
import { compileTokensToCss } from './tokenCompiler';
import { writeBundledCssAssets } from '../lib/services/cssBundleWriter';
import { scanAndRefactorDirectory } from './refactorEngine';
import { ensureLocalCssLinked } from './cssLinker';
import { analyzeProject, importAnalyzedProject } from './projectAnalyzer';
import {
  AI_COMPONENT_SUBMISSION_TEMPLATE,
  buildAiComponentSubmissionPrompt,
} from '../lib/data/studioData';
import {
  loadProjectRegistry,
  saveProjectRegistry,
  submitComponentSpec,
} from '../lib/services/studioRegistryServer';
import { ensureUiBarrelExport } from '../lib/services/componentScaffold';
import {
  checkManifestDrift,
  readAtomManifest,
  writeAtomManifest,
} from '../lib/services/atomManifest';
import {
  AI_INSTRUCTION_TARGETS,
  aiInstructionsInSync,
  renderAiInstructions,
  upsertAiInstructions,
  type AiInstructionTarget,
} from '../lib/services/aiInstructions';
import type { AtomManifest } from '../lib/services/atomManifest';
import {
  formatCompositionReportLines,
  parseCompositionPlanJson,
  planCompositionAssembly,
  validateCompositionRequest,
} from '../packages/figma-plugin/src/compositionPlan';
import { planToReactCode } from '../lib/services/planCodegen';
import { fixCompositionPlan, formatPlanFixLines } from '../lib/services/planFix';
import { diffCompositionPlans, formatPlanDiffLines } from '../lib/services/planDiff';
import { auditTokenUsage, formatTokenAuditLines } from '../lib/services/tokenAudit';
import { buildTokenCleanupReport, formatTokenCleanupLines, renderTokenCleanupMarkdown } from '../lib/services/tokenCleanup';
import { formatTokenRenameLines, planTokenRename } from '../lib/services/tokenRename';
import { auditTokenContrast, formatContrastLines, primaryContrastOptions, formatPrimaryContrastOptions } from '../lib/services/tokenContrast';
import { exportFigmaVariables } from '../lib/services/figmaVariablesExport';
import { measureBundle, formatBundleLines } from '../lib/services/bundleSize';
import { BLOCK_MAP, COMPONENT_DEPS, COMPONENT_MAP, supportModuleImports } from '../lib/services/componentDeps';
import { REQUIRED_RELEASE_DOCS, evaluateReleaseReadiness, formatReleaseLines } from '../lib/services/releaseChecklist';
import { formatJudgmentLines, parseJudgments, summarizeJudgments } from '../lib/services/judgmentFeedback';
import { generateMigrationGuide } from '../lib/services/migrationGuide';
import {
  INIT_CATEGORIES, INIT_PRESETS, catalogByCategory, parseInitSelectionFlags,
  previewSelection, resolveInitSelection, searchCatalog, shouldOpenStudioOnInit,
} from '../lib/services/initComponentSelection';

function getPkgRoot(): string {
  try {
    if (typeof __dirname !== 'undefined') {
      return path.resolve(__dirname, '..');
    }
    const currentFile = fileURLToPath(import.meta.url);
    return path.resolve(path.dirname(currentFile), '..');
  } catch {
    return process.cwd();
  }
}

const PKG_ROOT = getPkgRoot();
const args = process.argv.slice(2);
const command = args[0] || 'help';
const targetName = args[1];

function copyFileSafe(src: string, dest: string, label: string) {
  const targetDir = path.dirname(dest);
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }
  fs.copyFileSync(src, dest);
  console.log(`  ✓ ${label} -> ${path.relative(process.cwd(), dest)}`);
}

function refreshManifest(cwd: string, port?: number, tailwind?: boolean): { manifest: AtomManifest; templateErrors: string[] } {
  const { registry } = loadProjectRegistry(cwd);
  const result = writeAtomManifest(cwd, registry, { ...(port ? { port } : {}), ...(tailwind !== undefined ? { tailwind } : {}) });
  console.log(`  ✓ Manifest (atom.manifest.json) -> ${result.relPath}`);
  result.templateErrors.forEach((err) => console.log(`  ⚠ Template: ${err}`));
  return { manifest: result.manifest, templateErrors: result.templateErrors };
}

async function resolveTailwindChoice(): Promise<boolean> {
  if (args.includes('--no-tailwind')) return false;
  if (args.includes('--tailwind')) return true;
  if (process.stdin.isTTY && !args.includes('--yes') && !args.includes('--no-browser')) {
    const { tailwind } = await inquirer.prompt([
      { type: 'confirm', name: 'tailwind', message: 'Use Tailwind CSS utilities? (No = atom CSS only)', default: true },
    ]);
    return Boolean(tailwind);
  }
  return true;
}

/**
 * Terminal side-menu equivalent of the studio selection page: pick a
 * preset, or browse category-by-category (the side menu) and toggle
 * components in that category (the main pane), with search and a live
 * selected/install count. Never dumps all components as one flat list.
 */
async function promptComponentSelection(): Promise<string[]> {
  const { mode } = await inquirer.prompt([{
    type: 'list', name: 'mode',
    message: '컴포넌트를 어떻게 시작할까요?',
    choices: [
      ...INIT_PRESETS.map((p) => ({
        name: `${p.labelKo} (${previewSelection(p.components).installOrder.length}개 설치) — ${p.description}`,
        value: p.id,
      })),
      { name: '직접 고르기 — 카테고리별로 선택', value: 'custom' },
    ],
    default: 'minimal',
  }]);
  if (mode !== 'custom') {
    return INIT_PRESETS.find((p) => p.id === mode)?.components ?? [];
  }
  const selected = new Set<string>(INIT_PRESETS[0].components);
  for (;;) {
    const preview = previewSelection([...selected]);
    const { category } = await inquirer.prompt([{
      type: 'list', name: 'category',
      message: `카테고리 선택 (선택 ${preview.selected.length}개 · 의존성 포함 ${preview.installOrder.length}개 설치)`,
      choices: [
        ...catalogByCategory().map(({ category: cat, entries }) => {
          const label = INIT_CATEGORIES.find((c) => c.id === cat)?.labelKo ?? cat;
          const picked = entries.filter((e) => selected.has(e.id)).length;
          return { name: `${label}  ${picked}/${entries.length} 선택됨`, value: cat };
        }),
        { name: '검색해서 고르기', value: '__search' },
        { name: '완료 — 이대로 설치', value: '__done' },
      ],
    }]);
    if (category === '__done') break;
    let entries = catalogByCategory().find((g) => g.category === category)?.entries ?? [];
    if (category === '__search') {
      const { query } = await inquirer.prompt([
        { type: 'input', name: 'query', message: '검색어 (이름·설명·카테고리)' },
      ]);
      entries = searchCatalog(String(query ?? ''));
      if (entries.length === 0) { console.log('  검색 결과가 없어요.'); continue; }
    }
    const { picked } = await inquirer.prompt([{
      type: 'checkbox', name: 'picked',
      message: '설치할 컴포넌트 (스페이스로 토글, 엔터로 확정)',
      choices: entries.map((e) => ({
        name: `${e.name} (${e.id}) — ${e.description}`,
        value: e.id,
        checked: selected.has(e.id),
      })),
      pageSize: 15,
    }]);
    for (const e of entries) selected.delete(e.id);
    for (const id of picked as string[]) selected.add(id);
  }
  return [...selected];
}

async function resolveInitComponents(): Promise<string[]> {
  const flags = parseInitSelectionFlags(args);
  if (flags.error) {
    console.error(`\n❌ ${flags.error}\n`);
    process.exitCode = 2;
    return [];
  }
  if (flags.unknown.length > 0) {
    console.log(`  ⚠ 알 수 없는 컴포넌트 제외: ${flags.unknown.join(', ')} (atomsystem list 참고)`);
  }
  const interactive =
    process.stdin.isTTY && !args.includes('--yes') && !args.includes('--no-browser') &&
    !flags.preset && !flags.components;
  const choice = interactive ? await promptComponentSelection() : null;
  return resolveInitSelection(flags, choice);
}

async function handleInit() {
  const tailwind = await resolveTailwindChoice();
  const selectedComponents = await resolveInitComponents();
  const cwd = process.cwd();
  console.log('\n🚀 Initializing AtomSystem Universal Design System...\n');

  // 1. AI Assistant Master Guidelines (Multi-agent SSOT)
  const srcAgentGuide = path.join(PKG_ROOT, 'presets', 'agents.guide.md');
  if (fs.existsSync(srcAgentGuide)) {
    // Existing files keep hand-written content; the generated registry
    // block is upserted into them below (step 7).
    const guides: Array<[string, string]> = [
      ['AGENTS.md', 'Universal AI Guide (AGENTS.md)'],
      ['CLAUDE.md', 'Claude Code Guidelines (CLAUDE.md)'],
      ['.cursorrules', 'Cursor Rules (.cursorrules)'],
      ['GEMINI.md', 'Gemini Guidelines (GEMINI.md)'],
    ];
    for (const [rel, label] of guides) {
      if (!fs.existsSync(path.join(cwd, rel))) {
        copyFileSafe(srcAgentGuide, path.join(cwd, rel), label);
      }
    }
  }

  // 2. Install AI Agent Skill
  const srcSkill = path.join(PKG_ROOT, 'skills', 'atomsystem.skill.md');
  if (fs.existsSync(srcSkill)) {
    copyFileSafe(srcSkill, path.join(cwd, '.agents', 'skills', 'atomsystem', 'SKILL.md'), 'Agent Skill (.agents/skills/atomsystem/SKILL.md)');
  }

  // 3. Install 4-Tier Specifications
  const specs = [
    { src: path.join(PKG_ROOT, 'presets', 'default.design.md'), dest: path.join(cwd, 'atom.design.md'), label: 'Design Tokens (atom.design.md)' },
    { src: path.join(PKG_ROOT, 'presets', 'components.md'), dest: path.join(cwd, 'atom.components.md'), label: 'Components Spec (atom.components.md)' },
    { src: path.join(PKG_ROOT, 'presets', 'blocks.md'), dest: path.join(cwd, 'atom.blocks.md'), label: 'Design Blocks Spec (atom.blocks.md)' },
    { src: path.join(PKG_ROOT, 'presets', 'uxPattern.md'), dest: path.join(cwd, 'atom.uxPattern.md'), label: 'UX Patterns (atom.uxPattern.md)' },
  ];

  specs.forEach((s) => {
    if (fs.existsSync(s.src)) {
      copyFileSafe(s.src, s.dest, s.label);
    }
  });

  // 4. Install unified token SSOT (palette · theme · components) & Zero-Runtime CSS
  const srcToken = path.join(PKG_ROOT, 'tokens', 'tokens.json');
  if (fs.existsSync(srcToken)) {
    copyFileSafe(srcToken, path.join(cwd, 'tokens', 'tokens.json'), 'Unified Token SSOT (tokens/tokens.json)');
  } else {
    const { registry } = loadProjectRegistry(cwd);
    saveProjectRegistry(cwd, registry);
    console.log('  ✓ Unified Token SSOT -> tokens/tokens.json');
  }

  const srcCss = path.join(PKG_ROOT, 'css', 'atom-ui.css');
  if (fs.existsSync(srcCss)) {
    copyFileSafe(srcCss, path.join(cwd, 'css', 'atom-ui.css'), 'Zero-Runtime Semantic CSS (css/atom-ui.css)');
  }

  // 5. Auto-link local css/atom-ui.css into the project's global CSS
  const linkResult = ensureLocalCssLinked(cwd);
  if (linkResult.updatedFiles.length > 0) {
    linkResult.updatedFiles.forEach((f) => {
      console.log(`  ✓ Linked local css/atom-ui.css in ${f}`);
    });
  } else if (linkResult.alreadyLinkedFiles.length > 0) {
    linkResult.alreadyLinkedFiles.forEach((f) => {
      console.log(`  ✓ Local css/atom-ui.css already linked in ${f}`);
    });
  } else {
    console.log('  ℹ No global CSS entry found (e.g. app/globals.css). Add @import "./css/atom-ui.css"; to your global CSS.');
  }

  // 6. Example template compositions + manifest contract linking
  //    studio <-> project files <-> AI <-> templates <-> Figma names.
  //    Existing user templates are never overwritten.
  for (const name of ['dashboard', 'mobile-list', 'mobile-detail-form', 'login', 'settings', 'list-detail']) {
    const srcTemplate = path.join(PKG_ROOT, 'templates', `${name}.template.json`);
    const destTemplate = path.join(cwd, 'templates', `${name}.template.json`);
    if (fs.existsSync(srcTemplate) && !fs.existsSync(destTemplate)) {
      copyFileSafe(srcTemplate, destTemplate, `Example Template (templates/${name}.template.json)`);
    }
  }
  // 6.5 Install the components chosen in the side-menu / preset / flags,
  //     dependencies first, so the manifest below registers them installed.
  if (selectedComponents.length > 0) {
    const preview = previewSelection(selectedComponents);
    console.log(`\n🧩 컴포넌트 ${preview.selected.length}개 선택 (의존성 포함 ${preview.installOrder.length}개 설치)`);
    for (const id of preview.installOrder) installUiComponent(cwd, id);
  }
  const initPortArg = args.find((a) => a.startsWith('--port='));
  // No explicit --port: keep the port already persisted in the manifest
  // (or the 4000 default on first init) instead of overwriting it.
  const { manifest } = refreshManifest(cwd, initPortArg ? parseInt(initPortArg.split('=')[1], 10) : undefined, tailwind);

  // 7. AI instruction registry block generated from the manifest, so a
  //    fresh project starts with AI rules that cannot drift from the
  //    registered components/tokens/templates. Hand-written content in
  //    each file is preserved; only the marked block is upserted.
  const block = renderAiInstructions(manifest);
  for (const target of Object.keys(AI_INSTRUCTION_TARGETS) as AiInstructionTarget[]) {
    const rel = AI_INSTRUCTION_TARGETS[target];
    const file = path.join(cwd, rel);
    const existing = fs.existsSync(file) ? fs.readFileSync(file, 'utf-8') : '';
    fs.writeFileSync(file, upsertAiInstructions(existing, block));
    console.log(`  ✓ AI Instructions (${rel}) -> generated block (manifest ${manifest.contentHash.slice(0, 12)})`);
  }

  console.log('\n✨ AtomSystem base files initialized!');
  if (!tailwind) {
    console.log('  ℹ No-Tailwind mode: components render with atom CSS only (css/atom-ui.css). Migrated components need no Tailwind; check `atomsystem add` warnings for components still using utilities.');
  } else console.log('  ℹ Components use Tailwind CSS utility classes: install tailwindcss + @tailwindcss/postcss, add postcss.config.mjs with plugins: { "@tailwindcss/postcss": {} } (installing alone does not enable it), and add @import "tailwindcss"; to your global CSS, otherwise layout utilities will not render.');

  const openStudio = shouldOpenStudioOnInit(args, process.stdin.isTTY, process.stdout.isTTY);
  const portArg = args.find((a) => a.startsWith('--port='));
  // Undefined lets the studio honor the manifest-persisted port.
  const port = portArg ? parseInt(portArg.split('=')[1], 10) : undefined;

  console.log('\n👉 다음 단계');
  console.log('  1. 전역 CSS에 추가:  @import "./css/atom-ui.css";');
  if (selectedComponents.length > 0) {
    const first = COMPONENT_MAP[selectedComponents[0]]?.replace(/\.tsx$/, '') ?? 'Button';
    console.log(`  2. 컴포넌트 사용:     import { ${first} } from "./components/ui/${first}";`);
  } else {
    console.log('  2. 컴포넌트 추가:     npx atomsystem add button');
  }
  console.log('  3. 토큰 스튜디오:     npx atomsystem studio');
  console.log('  4. 규칙 검증:         npx atomsystem check\n');

  if (!openStudio) {
    return;
  }

  console.log('\n🌐 Opening AtomSystem Onboarding Wizard in your browser...');
  console.log('   Step 1: Project Source → Step 2: Tokens → Step 3: Components → Step 4: Theme\n');
  startLocalTokenStudio({ port, cwd, openBrowser: true, onboarding: true });
}

function installUiComponent(cwd: string, compKey: string, visited = new Set<string>()): boolean {
  if (visited.has(compKey)) return true;
  visited.add(compKey);

  const fileName = COMPONENT_MAP[compKey];
  if (!fileName) return false;

  // Install sibling UI dependencies first
  for (const dep of COMPONENT_DEPS[compKey] || []) {
    installUiComponent(cwd, dep, visited);
  }

  const src = path.join(PKG_ROOT, 'components', 'ui', fileName);
  const uiDir = path.join(cwd, 'components', 'ui');
  const dest = path.join(uiDir, fileName);
  if (!fs.existsSync(src)) {
    console.error(`\n❌ Source component file not found: ${src}\n`);
    return false;
  }

  if (!fs.existsSync(uiDir)) {
    fs.mkdirSync(uiDir, { recursive: true });
  }

  // Rewrite internal repo-relative lib imports (e.g. ThemeSwitcher) to public 'atomsystem' package import when copying externally
  let code = fs.readFileSync(src, 'utf-8');
  if (path.resolve(cwd) !== path.resolve(PKG_ROOT)) {
    code = code.replace(/from\s+['"]\.\.\/\.\.\/lib\/[^'"]+['"]/g, "from 'atomsystem'");
  }
  fs.writeFileSync(dest, code, 'utf-8');
  // Sibling support modules imported by some components (keyboard navigation).
  for (const supportFile of supportModuleImports(code)) {
    const supportSrc = path.join(PKG_ROOT, 'components', 'ui', supportFile);
    if (fs.existsSync(supportSrc)) {
      fs.copyFileSync(supportSrc, path.join(uiDir, supportFile));
    }
  }
  console.log(`  ✓ Component (${fileName}) -> ${path.relative(cwd, dest)}`);

  const pascalName = fileName.replace(/\.tsx$/i, '');
  ensureUiBarrelExport(uiDir, pascalName);
  return true;
}


/** Closest registered name by edit distance, for actionable "did you mean" errors. */
export function suggestSimilar(input: string, candidates: string[]): string | null {
  const dist = (a: string, b: string): number => {
    const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
    for (let j = 1; j <= b.length; j++) dp[0][j] = j;
    for (let i = 1; i <= a.length; i++)
      for (let j = 1; j <= b.length; j++)
        dp[i][j] = Math.min(dp[i-1][j]+1, dp[i][j-1]+1, dp[i-1][j-1] + (a[i-1]===b[j-1]?0:1));
    return dp[a.length][b.length];
  };
  let best: string | null = null; let bestD = Infinity;
  for (const c of candidates) { const d = dist(input, c); if (d < bestD) { bestD = d; best = c; } }
  return best !== null && bestD <= Math.max(2, Math.floor(input.length / 3)) ? best : null;
}

function handleAdd(name?: string) {
  if (!name) {
    console.error('\n❌ Please specify an item to add. Example: npx atomsystem add button\n');
    process.exitCode = 2;
    handleList();
    return;
  }

  const cwd = process.cwd();
  const normalized = name.toLowerCase().trim();

  // 1. Check if it's a component
  if (COMPONENT_MAP[normalized]) {
    const fileName = COMPONENT_MAP[normalized];
    if (installUiComponent(cwd, normalized)) {
      if (readAtomManifest(cwd)?.styling?.tailwind === false) {
        const src = fs.readFileSync(path.join(PKG_ROOT, 'components', 'ui', fileName), 'utf-8');
        const util = src.match(/className=(?:"[^"]*\b(?:flex|grid|px-|py-|bg-|text-(?:xs|sm|base|lg)|items-|justify-|gap-|absolute|relative|fixed)\b[^"]*"|\{`[^`]*\b(?:flex|grid|px-|py-|bg-|items-|justify-|gap-)\b[^`]*`\})/);
        console.log(util
          ? `  ⚠ No-Tailwind mode: ${normalized} still uses Tailwind utilities; layout may need Tailwind or manual CSS.`
          : `  ℹ No-Tailwind mode: ${normalized} renders with atom CSS only.`);
      }
      refreshManifest(cwd);
      console.log(`\n✅ Added ${normalized} component to components/ui/${fileName} (and updated components/ui/index.ts)\n`);
    }
    return;
  }

  // 2. Check if it's a block
  if (BLOCK_MAP[normalized]) {
    const { file, deps } = BLOCK_MAP[normalized];
    console.log(`\n📦 Adding block "${normalized}" and its dependent components...\n`);

    // Copy dependencies first (Component-First rule)
    deps.forEach((dep) => {
      installUiComponent(cwd, dep);
    });

    // Copy block file
    const srcBlock = path.join(PKG_ROOT, 'components', 'blocks', file);
    const destBlock = path.join(cwd, 'components', 'blocks', file);
    if (fs.existsSync(srcBlock)) {
      copyFileSafe(srcBlock, destBlock, `Block (${file})`);
      refreshManifest(cwd);
      console.log(`\n✅ Block "${normalized}" successfully added to components/blocks/${file}\n`);
    } else {
      console.error(`\n❌ Source block file not found: ${srcBlock}\n`);
    }
    return;
  }

  const suggestion = suggestSimilar(normalized, [...Object.keys(COMPONENT_MAP), ...Object.keys(BLOCK_MAP)]);
  console.error(`\n❌ Unknown item: "${name}".${suggestion ? ` Did you mean "${suggestion}"? Try: npx atomsystem add ${suggestion}` : ''}`);
  process.exitCode = 2;
  handleList();
}

function handleList() {
  const compKeys = Object.keys(COMPONENT_MAP).sort();
  const compLines: string[] = [];
  for (let i = 0; i < compKeys.length; i += 4) {
    compLines.push('  ' + compKeys.slice(i, i + 4).map((k) => k.padEnd(18)).join(''));
  }

  console.log(`
Available UI Components (${compKeys.length}):
${compLines.join('\n')}

Available Design Blocks (${Object.keys(BLOCK_MAP).length}):
  - realtime-chart      (Live streaming candlestick/line chart)
  - interactive-chat    (AI chatbot feed with suggestions)
  - pricing-table       (Monthly/annual tier pricing table)
  - card-list           (Responsive grid & list filter)
  - interactive-slider  (Cost simulation calculator & carousel)
  - metric-stats        (4 KPI executive metric cards)
  - file-explorer       (Hierarchical directory tree explorer)

Install any item:
  npx atomsystem add <item-name>
`);
}

function handleBuildTokens() {
  const cwd = process.cwd();
  const tokenJsonPath = path.join(cwd, 'tokens', 'tokens.json');
  const cssPath = path.join(cwd, 'css', 'atom-ui.css');

  if (!fs.existsSync(tokenJsonPath)) {
    console.error(`\n❌ tokens/tokens.json not found at ${tokenJsonPath}. Run 'npx atomsystem init' first.\n`);
    return;
  }

  try {
    const tokens = JSON.parse(fs.readFileSync(tokenJsonPath, 'utf-8'));
    const css = compileTokensToCss(tokens);
    writeBundledCssAssets(cwd, css);
    refreshManifest(cwd);
    console.log(`\n✨ Successfully compiled tokens to ${path.relative(cwd, cssPath)}!\n`);
  } catch (err: any) {
    console.error(`\n❌ Failed to compile tokens: ${err.message}\n`);
  }
}

function handleStudio() {
  const portArg = args.find((a) => a.startsWith('--port='));
  // Explicit --port wins; otherwise the studio uses the manifest port
  // (falling back to 4000 when no manifest exists yet).
  const port = portArg ? parseInt(portArg.split('=')[1], 10) : undefined;
  const onboarding = args.includes('--onboarding');
  const openBrowser = !args.includes('--no-browser');
  startLocalTokenStudio({ port, cwd: process.cwd(), openBrowser, onboarding });
}

async function handleTheme(targetArg?: string) {
  const cwd = process.cwd();
  const tokenJsonPath = path.join(cwd, 'tokens', 'tokens.json');
  const cssPath = path.join(cwd, 'css', 'atom-ui.css');

  if (!fs.existsSync(tokenJsonPath)) {
    console.error(`\n❌ tokens/tokens.json not found at ${tokenJsonPath}. Run 'npx atomsystem init' first.\n`);
    return;
  }

  let doc: Record<string, any>;
  try {
    doc = JSON.parse(fs.readFileSync(tokenJsonPath, 'utf-8'));
  } catch (err: any) {
    console.error(`\n❌ Failed to parse tokens/tokens.json: ${err.message}\n`);
    return;
  }

  const presets: Record<string, any> = doc?.theme?.presets || {};
  const presetEntries = Object.entries(presets);
  if (presetEntries.length === 0) {
    console.error('\n❌ No theme presets found in tokens/tokens.json (theme.presets).\n');
    return;
  }

  const activeThemeId: string = doc?.theme?.activeThemeId || presetEntries[0][0];

  if (args.includes('--list')) {
    console.log('\n🎨 Available AtomSystem Themes:\n');
    for (const [id, preset] of presetEntries) {
      const marker = id === activeThemeId ? '★ [Active]' : '  ';
      console.log(`  ${marker} ${id.padEnd(20)} (${preset.mode || 'light'}) - ${preset.name || id}`);
    }
    console.log('');
    return;
  }

  const setFlag = args.find((a) => a.startsWith('--set='));
  const directId = setFlag ? setFlag.slice('--set='.length).trim() : (targetArg && !targetArg.startsWith('-') ? targetArg.trim() : '');

  if (directId) {
    try {
      const applied = applyThemeById(cwd, directId);
      console.log(`\n🎨 Theme applied: ${applied.name} (${directId}, ${applied.mode})`);
      console.log(`   ✓ Updated ${path.relative(cwd, tokenJsonPath)}`);
      console.log(`   ✓ Recompiled ${path.relative(cwd, cssPath)}\n`);
    } catch (err: any) {
      console.error(`\n❌ ${err.message}\n`);
    }
    return;
  }

  if (!args.includes('--cli')) {
    const portArg = args.find((a) => a.startsWith('--port='));
    const port = portArg ? parseInt(portArg.split('=')[1], 10) : 4010;
    startFloatingThemeServer({ port, cwd, openBrowser: !args.includes('--no-open') });
    return;
  }

  const choices = presetEntries.map(([id, preset]) => {
    const isCurrent = id === activeThemeId;
    const modeTag = preset.mode === 'dark' ? '🌙 dark' : '☀️ light';
    const activeTag = isCurrent ? ' [Active]' : '';
    return {
      name: `${preset.name || id} (${id}) · ${modeTag}${activeTag}`,
      value: id,
    };
  });

  const answer = await inquirer.prompt<{ themeId: string }>([
    {
      type: 'list',
      name: 'themeId',
      message: '프로젝트 전체에 적용할 테마를 선택하세요 (Select a theme):',
      default: activeThemeId,
      choices,
    },
  ]);

  try {
    const applied = applyThemeById(cwd, answer.themeId);
    console.log(`\n🎨 Theme applied: ${applied.name} (${answer.themeId}, ${applied.mode})`);
    console.log(`   ✓ Updated ${path.relative(cwd, tokenJsonPath)}`);
    console.log(`   ✓ Recompiled ${path.relative(cwd, cssPath)}\n`);
  } catch (err: any) {
    console.error(`\n❌ ${err.message}\n`);
  }
}

function handleSkillInstall() {
  const cwd = process.cwd();
  console.log('\n🤖 Installing AtomSystem Agent Skill & Universal Guidelines...\n');

  // 1. AI Assistant Guidelines
  const srcAgentGuide = path.join(PKG_ROOT, 'presets', 'agents.guide.md');
  if (fs.existsSync(srcAgentGuide)) {
    copyFileSafe(srcAgentGuide, path.join(cwd, 'AGENTS.md'), 'Universal AI Guide (AGENTS.md)');
    copyFileSafe(srcAgentGuide, path.join(cwd, 'CLAUDE.md'), 'Claude Code Guidelines (CLAUDE.md)');
    copyFileSafe(srcAgentGuide, path.join(cwd, '.cursorrules'), 'Cursor Rules (.cursorrules)');
  }

  // 2. Install AI Agent Skill
  const srcSkill = path.join(PKG_ROOT, 'skills', 'atomsystem.skill.md');
  if (fs.existsSync(srcSkill)) {
    copyFileSafe(srcSkill, path.join(cwd, '.agents', 'skills', 'atomsystem', 'SKILL.md'), 'Agent Skill (.agents/skills/atomsystem/SKILL.md)');
  }

  console.log('\n✨ Agent Skill installed successfully!');
  console.log('📌 Supported AI Assistants:');
  console.log('  - Cursor IDE (.cursorrules)');
  console.log('  - Claude Code (CLAUDE.md)');
  console.log('  - Antigravity / Gemini CLI (.agents/skills/atomsystem/SKILL.md)');
  console.log('  - Universal Coding Agents (AGENTS.md)\n');
}

function handleRefactor() {
  const cwd = process.cwd();
  const shouldFix = args.includes('--fix');
  const shouldCheck = args.includes('--check');
  const targetDirs = args.filter((a) => !a.startsWith('--') && a !== 'refactor');
  const scanDirs = targetDirs.length > 0 ? targetDirs : ['app', 'components', 'css', 'lib'];

  console.log('\n🔍 AtomSystem Zero-Hardcoding Refactor Engine');
  console.log(`Mode: ${shouldFix ? '⚡ FIX (Automatic Token Replacement)' : '👀 DRY RUN (Scan & Report Only)'}`);
  console.log(`Target Directories: ${scanDirs.join(', ')}\n`);

  let grandScanned = 0;
  let grandMatches = 0;
  let grandFixed = 0;

  scanDirs.forEach((dirName) => {
    const fullDir = path.resolve(cwd, dirName);
    if (!fs.existsSync(fullDir)) return;

    const report = scanAndRefactorDirectory(fullDir, { fix: shouldFix });
    grandScanned += report.scannedFiles;
    grandMatches += report.totalMatches;
    grandFixed += report.fixedFiles;

    if (report.matches.length > 0) {
      console.log(`📁 In [${dirName}]: Found ${report.matches.length} hardcoding pattern(s)`);
      // Display first 15 matches as preview
      const previewMatches = report.matches.slice(0, 15);
      previewMatches.forEach((m) => {
        console.log(`   ${m.file}:${m.line} -> [${m.original}] ➔ [${m.replacement}] (${m.type})`);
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

function handleSubmit(filePathArg?: string) {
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

function handleSync() {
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

function handleManifest() {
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

/**
 * `atomsystem plan --check <file> [--json] [--manifest=<path>]`
 *
 * Validates a composition-plan JSON file against atom.manifest.json using
 * the same pure core as the Figma plugin and studio, so an AI (or CI) can
 * check a design request before it ever reaches Figma. Exit codes:
 * 0 = valid, 1 = validation errors, 2 = usage / unreadable input.
 */
function handlePlan() {
  const json = args.includes('--json');
  const manifestArg = args.find((a) => a.startsWith('--manifest='));
  const file = args.slice(1).find((a) => !a.startsWith('-'));
  const fail = (code: string, message: string, suggestion?: string) => {
    if (json) {
      console.log(JSON.stringify({ ok: false, errors: [{ path: 'request', code, message, suggestion }] }, null, 2));
    } else {
      console.error(`\n❌ [${code}] ${message}`);
      if (suggestion) console.error(`  ↳ 제안: ${suggestion}`);
      console.error('');
    }
    process.exitCode = 2;
  };
  if ((!args.includes('--check') && !args.includes('--code') && !args.includes('--figma') && !args.includes('--fix') && !args.includes('--diff')) || !file) {
    fail('usage', '사용법: npx atomsystem plan --check|--code|--figma|--fix <plan.json> | --diff <a.json> <b.json> [--json] [--synced=id1,id2] [--out=<path>] [--manifest=<path>]');
    return;
  }
  if (args.includes('--diff')) {
    const files = args.slice(1).filter((a) => !a.startsWith('-'));
    if (files.length !== 2) {
      fail('usage', '사용법: npx atomsystem plan --diff <a.json> <b.json> [--json]');
      return;
    }
    const readPlan = (f: string) => {
      const parsedPlan = parseCompositionPlanJson(fs.readFileSync(path.resolve(process.cwd(), f), 'utf-8'));
      if (parsedPlan.error) throw new Error(parsedPlan.error.message);
      return parsedPlan.request;
    };
    try {
      const entries = diffCompositionPlans(readPlan(files[0]), readPlan(files[1]));
      if (json) console.log(JSON.stringify({ ok: entries.length === 0, diff: entries }, null, 2));
      else { console.log(''); formatPlanDiffLines(entries).forEach((line) => console.log(line)); console.log(''); }
      if (entries.length > 0) process.exitCode = 1;
    } catch (e) {
      fail('plan-diff-failed', `plan diff 실패: ${e instanceof Error ? e.message : String(e)}`);
    }
    return;
  }
  const cwd = process.cwd();
  const manifestPath = manifestArg
    ? path.resolve(cwd, manifestArg.slice('--manifest='.length))
    : path.join(cwd, 'atom.manifest.json');
  let manifest: unknown;
  try {
    manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
  } catch {
    fail('manifest-not-found', `manifest를 읽을 수 없습니다: ${manifestPath}`, 'npx atomsystem manifest 로 먼저 생성하세요');
    return;
  }
  let text: string;
  try {
    text = fs.readFileSync(path.resolve(cwd, file), 'utf-8');
  } catch {
    fail('plan-not-found', `plan 파일을 읽을 수 없습니다: ${file}`);
    return;
  }
  const parsed = parseCompositionPlanJson(text);
  if (parsed.error) {
    if (json) console.log(JSON.stringify({ ok: false, errors: [parsed.error] }, null, 2));
    else console.error(`\n❌ [${parsed.error.code}] ${parsed.error.path}: ${parsed.error.message}\n`);
    process.exitCode = 1;
    return;
  }
  if (args.includes('--fix')) {
    // Auto-fix: safe mappings + unique did-you-mean corrections only;
    // writes the fixed plan (in place, or --out=<path>). Exit 0 when the
    // fixed plan validates, 1 when errors remain, 2 on usage/IO.
    const result = fixCompositionPlan(parsed.request, manifest as AtomManifest);
    const outArg = args.find((a) => a.startsWith('--out='));
    const outPath = outArg ? path.resolve(cwd, outArg.slice('--out='.length)) : path.resolve(cwd, file);
    try {
      fs.writeFileSync(outPath, JSON.stringify(result.fixed, null, 2) + '\n', 'utf-8');
    } catch {
      fail('plan-write-failed', `고정된 plan을 쓸 수 없습니다: ${outPath}`);
      return;
    }
    if (json) {
      console.log(JSON.stringify({ ok: result.ok, fixes: result.fixes, errors: result.report.errors, out: outPath, plan: result.fixed }, null, 2));
    } else {
      console.log('');
      formatPlanFixLines(result, outPath).forEach((line) => console.log(line));
      console.log('');
    }
    if (!result.ok) process.exitCode = 1;
    return;
  }
  const { plan, report } = validateCompositionRequest(parsed.request, manifest);
  if (args.includes('--figma')) {
    // Dry-run Figma assembly: which nodes instantiate, which components
    // still need syncing. --synced lists manifest ids already in Figma.
    if (!report.ok || !plan) {
      formatCompositionReportLines(report).forEach((line) => console.error(line));
      process.exitCode = 1;
      return;
    }
    const syncedArg = args.find((a) => a.startsWith('--synced='));
    const synced = syncedArg ? syncedArg.slice('--synced='.length).split(',').filter(Boolean) : [];
    const existing = synced.map((id) => ({ nodeId: `synced:${id}`, name: id, manifestId: id, isComponentSet: true }));
    const assembly = planCompositionAssembly(plan, manifest as never, existing);
    if (json) {
      console.log(JSON.stringify({ ok: true, ready: assembly.ready, missingComponentIds: assembly.missingComponentIds, steps: assembly.steps }, null, 2));
    } else {
      console.log(`\n🧩 Figma 조립 dry-run · 노드 ${assembly.steps.length}개 · ${assembly.ready ? '조립 준비 완료' : '동기화 필요'}`);
      for (const step of assembly.steps) {
        console.log(`  ${step.action === 'instantiate' ? '✓' : '✗'} ${step.path} ${step.figmaName}${step.variant ? ` variant=${step.variant}` : ''}${step.type ? ` type=${step.type}` : ''}`);
      }
      if (assembly.missingComponentIds.length > 0) {
        console.log(`⚠️ 먼저 동기화할 컴포넌트: ${assembly.missingComponentIds.join(', ')}`);
      }
      console.log('');
    }
    return;
  }
  if (args.includes('--code')) {
    if (!report.ok || !plan) {
      formatCompositionReportLines(report).forEach((line) => console.error(line));
      process.exitCode = 1;
      return;
    }
    console.log(planToReactCode(plan, manifest as AtomManifest));
    return;
  }
  if (json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log('');
    formatCompositionReportLines(report).forEach((line) => console.log(line));
    console.log('');
  }
  if (!report.ok) process.exitCode = 1;
}


/** `atomsystem tokens --audit [--json] [--manifest=<path>]` */
function handleTokens() {
  const json = args.includes('--json');
  if (args.includes('--export-figma')) {
    try {
      const ssot = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'tokens', 'tokens.json'), 'utf-8'));
      const exported = exportFigmaVariables(ssot);
      const outArg = args.find((a) => a.startsWith('--out='));
      const payload = JSON.stringify(exported, null, 2) + '\n';
      if (outArg) {
        const outPath = path.resolve(process.cwd(), outArg.slice('--out='.length));
        fs.writeFileSync(outPath, payload, 'utf-8');
        console.log(`\n🎨 Figma variables (DTCG) ${exported.exported.length}개 → ${outPath}\n`);
      } else {
        console.log(payload);
      }
    } catch { console.error('\n❌ tokens/tokens.json을 읽을 수 없습니다.'); console.error('  ↳ 제안: npx atomsystem init 으로 프로젝트를 초기화하세요\n'); process.exitCode = 2; }
    return;
  }
  if (args.includes('--contrast-options')) {
    try {
      const tokens = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'tokens', 'tokens.json'), 'utf-8'));
      const opts = primaryContrastOptions(tokens);
      if (json) console.log(JSON.stringify(opts, null, 2));
      else { console.log(''); formatPrimaryContrastOptions(opts).forEach((l) => console.log(l)); console.log(''); }
    } catch { console.error('\n❌ tokens/tokens.json을 읽을 수 없습니다.'); process.exitCode = 2; }
    return;
  }
  if (args.includes('--contrast')) {
    try {
      const tokens = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'tokens', 'tokens.json'), 'utf-8'));
      const pairs = auditTokenContrast(tokens);
      if (json) console.log(JSON.stringify(pairs, null, 2));
      else { console.log(''); formatContrastLines(pairs).forEach((l) => console.log(l)); console.log(''); }
      if (pairs.some((p) => !p.aa)) process.exitCode = 1;
    } catch { console.error('\n❌ tokens/tokens.json을 읽을 수 없습니다.'); console.error('  ↳ 제안: npx atomsystem init 으로 프로젝트를 초기화하세요\n'); process.exitCode = 2; }
    return;
  }
  const renameArg = args.find((a) => a.startsWith('--rename='));
  if (renameArg) {
    const [oldId, newId] = renameArg.slice('--rename='.length).split('=');
    if (!oldId || !newId) {
      console.error('\n❌ 사용법: npx atomsystem tokens --rename=<기존토큰>=<새토큰> [--json] [--manifest=<path>] (dry-run)\n');
      process.exitCode = 2;
      return;
    }
    const manifestArg = args.find((a) => a.startsWith('--manifest='));
    const manifestPath = manifestArg
      ? path.resolve(process.cwd(), manifestArg.slice('--manifest='.length))
      : path.join(process.cwd(), 'atom.manifest.json');
    try {
      const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8')) as AtomManifest;
      let ssot: unknown = null;
      try { ssot = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'tokens', 'tokens.json'), 'utf-8')); } catch { /* SSOT optional for impact */ }
      const impact = planTokenRename(manifest, ssot, oldId, newId);
      if (json) console.log(JSON.stringify(impact, null, 2));
      else { console.log(''); formatTokenRenameLines(impact).forEach((l) => console.log(l)); console.log(''); }
      if (!impact.safe) process.exitCode = 1;
    } catch {
      console.error(`\n❌ manifest를 읽을 수 없습니다: ${manifestPath}`);
      console.error('  ↳ 제안: npx atomsystem manifest 로 먼저 생성하세요\n');
      process.exitCode = 2;
    }
    return;
  }
  if (args.includes('--cleanup')) {
    const manifestArg = args.find((a) => a.startsWith('--manifest='));
    const manifestPath = manifestArg
      ? path.resolve(process.cwd(), manifestArg.slice('--manifest='.length))
      : path.join(process.cwd(), 'atom.manifest.json');
    let manifest: AtomManifest;
    try {
      manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8')) as AtomManifest;
    } catch {
      console.error(`\n❌ manifest를 읽을 수 없습니다: ${manifestPath}`);
      console.error('  ↳ 제안: npx atomsystem manifest 로 먼저 생성하세요\n');
      process.exitCode = 2;
      return;
    }
    // Scan hand-written source for var(--atom-*) references. Generated
    // bundles (css/atom-ui.css, css/tokens.css) define every token, so
    // they must not count as usage.
    const sources: Array<{ path: string; text: string }> = [];
    const scanDirs = ['css/base', 'components', 'app', 'lib', 'src'];
    const walk = (dir: string) => {
      let entries: fs.Dirent[] = [];
      try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
      for (const entry of entries) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (/\.(css|ts|tsx)$/.test(entry.name)) {
          sources.push({ path: path.relative(process.cwd(), full), text: fs.readFileSync(full, 'utf-8') });
        }
      }
    };
    for (const dir of scanDirs) walk(path.join(process.cwd(), dir));
    const report = buildTokenCleanupReport(manifest, sources);
    const outArg = args.find((a) => a.startsWith('--out='));
    if (outArg) {
      const outPath = path.resolve(process.cwd(), outArg.slice('--out='.length));
      fs.writeFileSync(outPath, renderTokenCleanupMarkdown(report), 'utf-8');
      console.log(`\n🧹 토큰 정리 리포트 → ${outPath}\n`);
    } else if (json) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      console.log(''); formatTokenCleanupLines(report).forEach((l) => console.log(l)); console.log('');
    }
    return;
  }
  if (!args.includes('--audit')) {
    console.error('\n❌ 사용법: npx atomsystem tokens --audit|--cleanup|--contrast|--rename=<기존>=<새>|--export-figma [--json] [--out=<path>] [--manifest=<path>]\n');
    process.exitCode = 2;
    return;
  }
  const manifestArg = args.find((a) => a.startsWith('--manifest='));
  const manifestPath = manifestArg
    ? path.resolve(process.cwd(), manifestArg.slice('--manifest='.length))
    : path.join(process.cwd(), 'atom.manifest.json');
  let manifest: AtomManifest;
  try {
    manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8')) as AtomManifest;
  } catch {
    console.error(`\n❌ manifest를 읽을 수 없습니다: ${manifestPath}`);
    console.error('  ↳ 제안: npx atomsystem manifest 로 먼저 생성하세요\n');
    process.exitCode = 2;
    return;
  }
  const audit = auditTokenUsage(manifest);
  if (json) console.log(JSON.stringify(audit, null, 2));
  else { console.log(''); formatTokenAuditLines(audit).forEach((l) => console.log(l)); console.log(''); }
}


/** `atomsystem bundle [--json] [--budget=<gzipKB>] [--manifest=<path>]` */
function handleBundle() {
  const json = args.includes('--json');
  const manifestArg = args.find((a) => a.startsWith('--manifest='));
  const budgetArg = args.find((a) => a.startsWith('--budget='));
  const cwd = process.cwd();
  const manifestPath = manifestArg
    ? path.resolve(cwd, manifestArg.slice('--manifest='.length))
    : path.join(cwd, 'atom.manifest.json');
  let manifest: AtomManifest;
  try {
    manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8')) as AtomManifest;
  } catch {
    console.error(`\n❌ manifest를 읽을 수 없습니다: ${manifestPath}`);
    console.error('  ↳ 제안: npx atomsystem manifest 로 먼저 생성하세요\n');
    process.exitCode = 2;
    return;
  }
  const files: Array<{ id: string; path: string; source: string }> = [];
  for (const c of manifest.components as Array<{ id: string; sourcePath?: string | null }>) {
    if (!c.sourcePath) continue;
    const file = path.join(cwd, c.sourcePath);
    if (fs.existsSync(file)) files.push({ id: c.id, path: c.sourcePath, source: fs.readFileSync(file, 'utf-8') });
  }
  const report = measureBundle(files);
  if (json) console.log(JSON.stringify(report, null, 2));
  else { console.log(''); formatBundleLines(report).forEach((l) => console.log(l)); console.log(''); }
  if (budgetArg) {
    const budgetKb = Number(budgetArg.slice('--budget='.length));
    if (!Number.isFinite(budgetKb) || budgetKb <= 0) { console.error(`\n❌ --budget 값은 양수 KB여야 합니다: ${budgetArg} (예: --budget=50)\n`); process.exitCode = 2; return; }
    if (report.totalGzipBytes > budgetKb * 1024) {
      console.error(`❌ gzip 합계 ${(report.totalGzipBytes / 1024).toFixed(1)}KB가 예산 ${budgetKb}KB를 초과합니다.`);
      process.exitCode = 1;
    }
  }
}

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
function handleInstructions() {
  const manifestArg = args.find((a) => a.startsWith('--manifest='));
  const targetArg = args.find((a) => a.startsWith('--target='));
  const target = targetArg ? targetArg.slice('--target='.length) : 'agents';
  const targets: AiInstructionTarget[] =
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
  const cwd = process.cwd();
  const manifestPath = manifestArg
    ? path.resolve(cwd, manifestArg.slice('--manifest='.length))
    : path.join(cwd, 'atom.manifest.json');
  let manifest: AtomManifest;
  try {
    manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8')) as AtomManifest;
  } catch {
    console.error(`\n❌ manifest를 읽을 수 없습니다: ${manifestPath}`);
    console.error('  ↳ 제안: npx atomsystem manifest 로 먼저 생성하세요\n');
    process.exitCode = 2;
    return;
  }
  const block = renderAiInstructions(manifest);
  if (!args.includes('--write') && !args.includes('--check')) {
    console.log(block);
    return;
  }
  for (const t of targets) {
    const file = path.join(cwd, AI_INSTRUCTION_TARGETS[t]);
    const existing = fs.existsSync(file) ? fs.readFileSync(file, 'utf-8') : '';
    if (args.includes('--check')) {
      if (aiInstructionsInSync(existing, manifest)) {
        console.log(`✅ ${AI_INSTRUCTION_TARGETS[t]}: generated block in sync`);
      } else {
        console.error(`❌ ${AI_INSTRUCTION_TARGETS[t]}: generated block missing or stale — run: npx atomsystem instructions --target=${t} --write`);
        process.exitCode = 1;
      }
    } else {
      fs.writeFileSync(file, upsertAiInstructions(existing, block));
      console.log(`✓ ${AI_INSTRUCTION_TARGETS[t]}: generated block updated (manifest ${manifest.contentHash.slice(0, 12)})`);
    }
  }
}

function handleSchema() {
  if (args.includes('--prompt')) {
    console.log(buildAiComponentSubmissionPrompt('요청한 신규 UI 컴포넌트'));
    return;
  }
  console.log(JSON.stringify(AI_COMPONENT_SUBMISSION_TEMPLATE, null, 2));
}

/**
 * `atomsystem release --check [--json]` — readiness gates, never publishes.
 * `atomsystem release --migration=<from>..<to> [--out=<md>]` — migration
 * guide generated from CHANGELOG.md (to may be `unreleased`).
 */
function handleRelease() {
  const cwd = process.cwd();
  const read = (rel: string) => { try { return fs.readFileSync(path.join(cwd, rel), 'utf-8'); } catch { return ''; } };
  const migrationArg = args.find((a) => a.startsWith('--migration='));
  if (migrationArg) {
    const [from, to] = migrationArg.slice('--migration='.length).split('..');
    if (!from || !to) {
      console.error('\n❌ 사용법: npx atomsystem release --migration=<from>..<to> [--out=<md>] (예: --migration=0.19.0..unreleased)\n');
      process.exitCode = 2;
      return;
    }
    const changelog = read('CHANGELOG.md');
    if (!changelog) {
      console.error('\n❌ CHANGELOG.md를 읽을 수 없습니다.\n');
      process.exitCode = 2;
      return;
    }
    const guide = generateMigrationGuide(changelog, { from, to });
    const outArg = args.find((a) => a.startsWith('--out='));
    if (outArg) {
      const outPath = path.resolve(cwd, outArg.slice('--out='.length));
      fs.writeFileSync(outPath, guide.markdown, 'utf-8');
      console.log(`\n🧭 마이그레이션 가이드 v${guide.from} → ${guide.to} → ${outPath} (breaking 후보 ${guide.breaking.length}건)\n`);
    } else {
      console.log(guide.markdown);
    }
    return;
  }
  let pkg: any = {};
  try { pkg = JSON.parse(read('package.json')); } catch { /* gate reports it */ }
  const version = typeof pkg.version === 'string' ? pkg.version : null;
  const srcVersion = read('src/index.ts').match(/ATOM_VERSION\s*=\s*'([^']+)'/)?.[1] ?? null;
  const changelog = read('CHANGELOG.md');
  const { registry } = loadProjectRegistry(cwd);
  const drift = checkManifestDrift(cwd, registry);
  let manifest: AtomManifest | null = null;
  try { manifest = JSON.parse(read('atom.manifest.json')); } catch { /* gate reports it */ }
  const instructionsInSync = !!manifest && Object.values(AI_INSTRUCTION_TARGETS).every((rel) => {
    const content = read(rel);
    return content !== '' && aiInstructionsInSync(content, manifest as AtomManifest);
  });
  const docsPresent = REQUIRED_RELEASE_DOCS.filter((d) => fs.existsSync(path.join(cwd, d)));
  const docsMissing = REQUIRED_RELEASE_DOCS.filter((d) => !docsPresent.includes(d));
  let testFileCount = 0;
  try { testFileCount = fs.readdirSync(path.join(cwd, 'tests')).filter((f) => f.endsWith('.test.ts')).length; } catch { /* 0 */ }
  const report = evaluateReleaseReadiness({
    packageVersion: version,
    sourceVersion: srcVersion,
    changelogHasVersion: !!version && changelog.includes(version),
    changelogHasUnreleased: /unreleased/i.test(changelog),
    manifestInSync: drift.ok,
    instructionsInSync,
    docsPresent,
    docsMissing,
    testScriptPresent: !!pkg.scripts?.test,
    testFileCount,
    publishFilesIncludePostinstall: Array.isArray(pkg.files) && pkg.files.includes('scripts/postinstall.mjs'),
  });
  if (args.includes('--json')) console.log(JSON.stringify(report, null, 2));
  else formatReleaseLines(report).forEach((l) => console.log(l));
  if (!report.ready) process.exitCode = 1;
}

/**
 * `atomsystem feedback --report <judgments.json> [--threshold=<n>] [--json]`
 *
 * Aggregates human approve/reject judgments (with reasons) into
 * rule-improvement proposals. Proposals are reported, never auto-applied.
 */
function handleFeedback() {
  const reportIdx = args.indexOf('--report');
  const file = reportIdx >= 0 ? args[reportIdx + 1] : undefined;
  if (!file) {
    console.error('\n❌ 사용법: npx atomsystem feedback --report <judgments.json> [--threshold=<n>] [--json]\n');
    process.exitCode = 2;
    return;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), file), 'utf-8'));
  } catch {
    console.error(`\n❌ 판정 파일을 읽을 수 없습니다: ${file}\n`);
    process.exitCode = 2;
    return;
  }
  const { judgments, errors } = parseJudgments(parsed);
  if (errors.length > 0) {
    errors.forEach((e) => console.error(`❌ ${e}`));
    process.exitCode = 2;
    return;
  }
  const thresholdArg = args.find((a) => a.startsWith('--threshold='));
  const threshold = thresholdArg ? Number(thresholdArg.slice('--threshold='.length)) : undefined;
  const report = summarizeJudgments(judgments, { threshold });
  if (args.includes('--json')) console.log(JSON.stringify(report, null, 2));
  else { console.log(''); formatJudgmentLines(report).forEach((l) => console.log(l)); console.log(''); }
}

function showHelp() {
  const all = args.includes('--all');
  console.log(`
AtomSystem CLI - Universal Design Token & Agentic UI System

Usage:
  npx atomsystem <command> [options]

Core commands:
  init [--tailwind|--no-tailwind] [--preset=minimal|mobile|dashboard|all|none] [--components=button,input]
               Initialize project (interactive: preset or category side-menu component picker)
  add <name...>  Add components/blocks to your project (see: atomsystem list)
  studio         Launch Local Token Studio GUI (http://localhost:4000)
  plan --check <file>  Validate a composition plan (--fix, --code, --figma, --diff)
  check          Verify manifest + AI instructions are in sync (CI gate)
  help --all     Show every command (advanced checks, tokens, release, …)
  version        Print version info`);
  if (!all) { console.log(''); return; }
  console.log(`
Advanced — grouped under check / dev, old names still work as aliases:
  check manifest|instructions|tokens|bundle|release|feedback [options]
  dev sync|schema|submit|refactor|analyze|skill|theme|build:tokens|list [options]

All commands:
  init [--tailwind|--no-tailwind] [--preset=...] [--components=...] Initialize AI guidelines, tokens, specs, CSS, chosen components
  add <name...>  Add a component or block directly to your project
  list           List all available components and blocks
  studio         Launch Local SSOT Web Studio GUI (alias: editor)
  plan --check <file>   Validate a composition plan JSON (--json, --manifest=<path>)
  plan --code <file>    Emit React JSX from a validated plan
  plan --figma <file>   Dry-run Figma assembly report (--synced=id1,id2, --json)
  plan --fix <file>     Auto-fix safe mappings, write fixed plan (--out=<path>, --json)
  plan --diff <a> <b>   Diff two composition plans; exit 1 when different
  check          Manifest drift + AI instructions sync gate
  manifest       Generate atom.manifest.json contract (--check verifies drift)
  instructions   Generate AI instruction block (--target=agents|claude|cursor|gemini|all, --write, --check)
  tokens --audit        Token usage audit (--json)
  tokens --cleanup      Truly-unused token report (--json, --out=<md>)
  tokens --contrast     WCAG contrast audit; --contrast-options for primary candidates
  tokens --rename=<old>=<new>  Dry-run rename impact report
  tokens --export-figma Export Figma variables as W3C DTCG JSON (--out=<path>)
  bundle         Component bundle sizes vs budget (--json, --budget=<bytes>)
  release --check       Release readiness gates (--json); --migration=<from>..<to> guide
  feedback --report <file>  Judgment feedback proposals (--threshold=<n>, --json)
  sync           Auto-discover components/ui/*.tsx & recompile SSOT + manifest
  schema         Print AI Component Submission JSON template (--prompt)
  submit <file>  Register & scaffold an AI component spec (alias: register)
  refactor       Scan & replace hardcoded colors/spacing with tokens (--fix)
  analyze        Analyze existing project (--import, --json, --prompt)
  skill install  Install AI Agent Skill and guidelines
  theme [id]     Switch theme preset (--list, --set=<id>, --cli)
  build:tokens   Compile tokens/tokens.json into css/atom-ui.css (alias: compile)
  editor         Alias of studio
  register       Alias of submit
  compile        Alias of build:tokens
  help (-h, --help) [--all]  This help (core only unless --all)
  version (-v, --version)    Print version info

Options:
  studio --port=<port>   Local studio port (default: 4000)
`);
}

/** Umbrella gate: manifest drift + AI instructions sync in one command. */
function handleCheck() {
  const sub = args[1];
  const grouped: Record<string, () => void> = {
    manifest: () => { if (!args.includes('--check')) args.push('--check'); handleManifest(); },
    instructions: () => { if (!args.includes('--check')) args.push('--check'); handleInstructions(); },
    tokens: () => { args.splice(0, 2, 'tokens'); handleTokens(); },
    bundle: () => handleBundle(),
    release: () => handleRelease(),
    feedback: () => handleFeedback(),
  };
  if (sub && grouped[sub]) { grouped[sub](); return; }
  if (sub && !sub.startsWith('-')) {
    console.error(`\n❌ Unknown check target "${sub}". Use: ${Object.keys(grouped).join(' | ')} (or no target for the full gate)\n`);
    process.exitCode = 2;
    return;
  }
  if (!args.includes('--check')) args.push('--check');
  handleManifest();
  if (!process.exitCode) handleInstructions();
  if (!process.exitCode) console.log('✅ check 통과: manifest와 AI 지시문이 동기화되어 있어요.\n');
}

/** Advanced tooling grouped under one verb; legacy names remain aliases. */
function handleDev() {
  const sub = args[1];
  const grouped: Record<string, () => void> = {
    sync: handleSync, schema: handleSchema, refactor: handleRefactor,
    analyze: handleAnalyze, skill: handleSkillInstall, list: handleList,
    'build:tokens': handleBuildTokens, compile: handleBuildTokens,
    submit: () => handleSubmit(args[1]), register: () => handleSubmit(args[1]),
    theme: () => { void handleTheme(args[1]); },
  };
  if (sub && grouped[sub]) { args.splice(0, 2, sub); grouped[sub](); return; }
  console.error(`\n❌ 사용법: npx atomsystem dev <${Object.keys(grouped).join('|')}> [options]\n`);
  process.exitCode = 2;
}

function showVersion() {
  const pkgPath = path.join(PKG_ROOT, 'package.json');
  if (fs.existsSync(pkgPath)) {
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
    console.log(`atomsystem v${pkg.version}`);
  } else {
    console.log('atomsystem v0.16.0');
  }
}

function handleAnalyze() {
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

function handlePostinstall() {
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

switch (command) {
  case 'postinstall':
    handlePostinstall();
    break;
  case 'init':
    handleInit();
    break;
  case 'refactor':
    handleRefactor();
    break;
  case 'analyze':
    handleAnalyze();
    break;
  case 'skill':
    handleSkillInstall();
    break;
  case 'studio':
  case 'editor':
    handleStudio();
    break;
  case 'theme':
    void handleTheme(targetName);
    break;
  case 'submit':
  case 'register':
    handleSubmit(targetName);
    break;
  case 'sync':
    handleSync();
    break;
  case 'manifest':
    handleManifest();
    break;
  case 'check':
    handleCheck();
    break;
  case 'dev':
    handleDev();
    break;
  case 'plan':
    handlePlan();
    break;
  case 'tokens':
    handleTokens();
    break;
  case 'bundle':
    handleBundle();
    break;
  case 'release':
    handleRelease();
    break;
  case 'feedback':
    handleFeedback();
    break;
  case 'instructions':
    handleInstructions();
    break;
  case 'schema':
    handleSchema();
    break;
  case 'build:tokens':
  case 'compile':
    handleBuildTokens();
    break;
  case 'add': {
    // Dogfood friction: `add bottom-nav sheet tabs` silently installed
    // only the first component. Install every named item.
    const names = args.slice(1).filter((a) => !a.startsWith('-'));
    if (names.length === 0) handleAdd(undefined);
    for (const name of names) handleAdd(name);
    break;
  }
  case 'list':
    handleList();
    break;
  case 'version':
  case '-v':
  case '--version':
    showVersion();
    break;
  case 'help':
  case '-h':
  case '--help':
  default:
    showHelp();
    break;
}
