import fs from 'fs';
import path from 'path';
import inquirer from 'inquirer';
import { startLocalTokenStudio } from '../studioServer';
import { writeMcpConfig } from '../mcp/tools';
import { GLOBAL_CSS_CANDIDATES, ensureLocalCssLinked } from '../cssLinker';
import { loadProjectRegistry, saveProjectRegistry } from '../../lib/services/studioRegistryServer';
import { readAtomManifest } from '../../lib/services/atomManifest';
import { AI_INSTRUCTION_TARGETS, aiInstructionsInSync, renderAiInstructions, upsertAiInstructions, type AiInstructionTarget } from '../../lib/services/aiInstructions';
import { COMPONENT_MAP } from '../../lib/services/componentDeps';
import { INIT_CATEGORIES, INIT_PRESETS, catalogByCategory, parseInitSelectionFlags, previewSelection, resolveInitSelection, searchCatalog, shouldOpenStudioOnInit } from '../../lib/services/initComponentSelection';
import { componentDestinations, componentSources, installUiComponent, warnMissingExternalPackages } from './add';
import { PKG_ROOT, args, blockedDestinations, copyFileSafe, isPromptCancellation, refreshManifest, reportPromptCancelled, suggestSimilar } from './context';

const INIT_TEMPLATE_NAMES = ['dashboard', 'mobile-list', 'mobile-detail-form', 'login', 'settings', 'list-detail', 'ai-chat', 'onboarding-wizard', 'pricing', 'search-results'];

export async function resolveTailwindChoice(): Promise<boolean> {
  if (args.includes('--no-tailwind')) return false;
  if (args.includes('--tailwind')) return true;
  // Re-init keeps the project's recorded choice; only an explicit flag
  // changes it. Fresh projects default to atom CSS only: every packaged
  // component and block renders without Tailwind, so defaulting to
  // Tailwind sent new users to install a dependency nothing packaged
  // needs. The flag only records whether the user's own code uses it.
  const existing = readAtomManifest(process.cwd())?.styling?.tailwind;
  if (existing !== undefined) return existing;
  if (process.stdin.isTTY && !args.includes('--yes') && !args.includes('--no-browser')) {
    const { tailwind } = await inquirer.prompt([
      { type: 'confirm', name: 'tailwind', message: 'Use Tailwind CSS utilities in your own code? (No = atom CSS only; packaged components and blocks need no Tailwind either way)', default: false },
    ]);
    return Boolean(tailwind);
  }
  return false;
}

/**
 * Terminal side-menu equivalent of the studio selection page: pick a
 * preset, or browse category-by-category (the side menu) and toggle
 * components in that category (the main pane), with search and a live
 * selected/install count. Never dumps all components as one flat list.
 */
export async function promptComponentSelection(): Promise<string[]> {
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

/** Null means the selection was rejected; init must write nothing. */
export async function resolveInitComponents(): Promise<string[] | null> {
  const flags = parseInitSelectionFlags(args);
  if (flags.error) {
    console.error(`\n❌ ${flags.error}\n`);
    process.exitCode = 2;
    return null;
  }
  if (flags.unknown.length > 0) {
    // A typo used to be warned about and excluded while init exited 0,
    // so a partial install read as success. Fail like `add buton` does,
    // before any file is written.
    const known = Object.keys(COMPONENT_MAP);
    for (const name of flags.unknown) {
      const near = suggestSimilar(name.toLowerCase(), known);
      console.error(`\n❌ Unknown component "${name}" in --components.${near ? ` Did you mean "${near}"?` : ''}`);
    }
    console.error('  ↳ 사용법: npx atomsystem init --components=button,card (npx atomsystem list)\n');
    process.exitCode = 2;
    return null;
  }
  const interactive =
    process.stdin.isTTY && !args.includes('--yes') && !args.includes('--no-browser') &&
    !flags.preset && !flags.components;
  const choice = interactive ? await promptComponentSelection() : null;
  return resolveInitSelection(flags, choice);
}

export async function handleInit() {
  // Re-running init in an existing project must not silently discard the
  // user's edited SSOT/CSS/specs (their brand colors live in tokens.json).
  // Like `add`, existing installed files are kept unless --force.
  const force = args.includes('--force') || args.includes('--overwrite');
  // Validate the selection before prompting or writing anything, so a
  // rejected selection leaves the project untouched.
  // Both prompts run before anything is written, so Ctrl+C here is a
  // clean cancellation (exit 130), not a raw ExitPromptError stack.
  let selectedComponents: string[] | null;
  let tailwind: boolean;
  try {
    selectedComponents = await resolveInitComponents();
    if (selectedComponents === null) return;
    tailwind = await resolveTailwindChoice();
  } catch (err) {
    if (isPromptCancellation(err)) { reportPromptCancelled(); return; }
    throw err;
  }
  const cwd = process.cwd();

  // Every file init writes (guides, skill, specs, SSOT, CSS, templates,
  // selected components + barrel, manifest, optional .mcp.json) plus
  // the existing global CSS entries it edits: a directory at one of
  // these used to count as "already exists, kept your file" while init
  // exited 0 claiming success, and a file at an ancestor (tokens/)
  // crashed with a raw ENOTDIR stack after partial writes. Check all
  // destination shapes before writing anything, like add/skill install.
  const destinations = [
    'AGENTS.md', 'CLAUDE.md', '.cursorrules', 'GEMINI.md',
    path.join('.agents', 'skills', 'atomsystem', 'SKILL.md'),
    'atom.design.md', 'atom.components.md', 'atom.blocks.md', 'atom.uxPattern.md',
    path.join('tokens', 'tokens.json'),
    path.join('css', 'atom-ui.css'),
    ...INIT_TEMPLATE_NAMES.map((name) => path.join('templates', `${name}.template.json`)),
    ...(selectedComponents.length > 0 ? componentDestinations(previewSelection(selectedComponents).installOrder) : []),
    'atom.manifest.json',
    ...(args.includes('--mcp') ? ['.mcp.json'] : []),
    // Only existing global CSS entries are read/edited; a missing one
    // (or a file named app/) must not block init.
    ...GLOBAL_CSS_CANDIDATES.filter((rel) => fs.existsSync(path.join(cwd, rel))),
  ];
  const blocked = blockedDestinations(cwd, destinations);
  if (blocked.length > 0) {
    console.error('\n❌ Cannot initialize; blocked destination(s):');
    blocked.forEach((entry) => console.error(`  - ${entry}`));
    console.error('   Move or remove the blocking path(s), then run "npx atomsystem init" again. Nothing was written.\n');
    process.exitCode = 2;
    return;
  }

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
      // Hand-written guides are kept (even with --force); a missing or
      // empty/whitespace-only one gets the preset, otherwise step 7 would
      // leave it with only the generated block and no preset rules.
      copyFileSafe(srcAgentGuide, path.join(cwd, rel), label, { keepExisting: true, seedEmpty: true });
    }
  }

  // 2. Install AI Agent Skill
  const srcSkill = path.join(PKG_ROOT, 'skills', 'atomsystem.skill.md');
  if (fs.existsSync(srcSkill)) {
    copyFileSafe(srcSkill, path.join(cwd, '.agents', 'skills', 'atomsystem', 'SKILL.md'), 'Agent Skill (.agents/skills/atomsystem/SKILL.md)', { keepExisting: !force });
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
      copyFileSafe(s.src, s.dest, s.label, { keepExisting: !force });
    }
  });

  // 4. Install unified token SSOT (palette · theme · components) & Zero-Runtime CSS
  const srcToken = path.join(PKG_ROOT, 'tokens', 'tokens.json');
  if (fs.existsSync(srcToken)) {
    copyFileSafe(srcToken, path.join(cwd, 'tokens', 'tokens.json'), 'Unified Token SSOT (tokens/tokens.json)', { keepExisting: !force });
  } else {
    const { registry } = loadProjectRegistry(cwd);
    saveProjectRegistry(cwd, registry);
    console.log('  ✓ Unified Token SSOT -> tokens/tokens.json');
  }

  const srcCss = path.join(PKG_ROOT, 'css', 'atom-ui.css');
  if (fs.existsSync(srcCss)) {
    copyFileSafe(srcCss, path.join(cwd, 'css', 'atom-ui.css'), 'Zero-Runtime Semantic CSS (css/atom-ui.css)', { keepExisting: !force });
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
  for (const name of INIT_TEMPLATE_NAMES) {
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
    const visitedInstalls = new Set<string>();
    for (const id of preview.installOrder) installUiComponent(cwd, id, visitedInstalls);
    warnMissingExternalPackages(cwd, componentSources(preview.installOrder));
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
    // refreshManifest above already regenerated files that existed; only
    // seed/print here when the block is actually missing or stale, so
    // init output does not list every instruction file twice.
    if (existing && aiInstructionsInSync(existing, manifest)) continue;
    fs.writeFileSync(file, upsertAiInstructions(existing, block));
    console.log(`  ✓ AI Instructions (${rel}) -> generated block (manifest ${manifest.contentHash.slice(0, 12)})`);
  }

  // 8. Optional MCP wiring: .mcp.json so AI agents query the live SSOT
  //    (components/tokens/recipes/plans) instead of memorizing markdown.
  if (args.includes('--mcp')) {
    try {
      const result = writeMcpConfig(cwd);
      console.log(`  ✓ MCP config (.mcp.json) -> ${result.created ? 'created' : 'merged (existing servers kept)'}`);
    } catch (err) {
      console.error(`  ⚠ MCP config (.mcp.json) not written: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  console.log('\n✨ AtomSystem base files initialized!');
  if (!tailwind) {
    console.log('  ℹ No-Tailwind mode: packaged components and blocks render with atom CSS only (css/atom-ui.css); no Tailwind install needed.');
  } else console.log('  ℹ Tailwind mode recorded for your own utility classes. Packaged components and blocks render with atom CSS only and need no Tailwind; to use Tailwind in your own code, install tailwindcss + @tailwindcss/postcss, add postcss.config.mjs with plugins: { "@tailwindcss/postcss": {} } (installing alone does not enable it), and add @import "tailwindcss"; to your global CSS.');

  const openStudio = shouldOpenStudioOnInit(args, process.stdin.isTTY, process.stdout.isTTY);
  const portArg = args.find((a) => a.startsWith('--port='));
  // Undefined lets the studio honor the manifest-persisted port.
  const port = portArg ? parseInt(portArg.split('=')[1], 10) : undefined;

  console.log('\n👉 다음 단계');
  if (linkResult.updatedFiles.length > 0 || linkResult.alreadyLinkedFiles.length > 0) {
    console.log('  1. 전역 CSS 연결 완료: css/atom-ui.css가 이미 연결돼 있어요.');
  } else {
    console.log('  1. 전역 CSS에 추가:  @import "./css/atom-ui.css";');
  }
  if (selectedComponents.length > 0) {
    const first = COMPONENT_MAP[selectedComponents[0]]?.replace(/\.tsx$/, '') ?? 'Button';
    console.log(`  2. 컴포넌트 사용:     import { ${first} } from "./components/ui/${first}";`);
  } else {
    console.log('  2. 목적으로 시작:     npx atomsystem recipe  (예: recipe login --apply)');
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
