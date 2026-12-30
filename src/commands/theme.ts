import fs from 'fs';
import path from 'path';
import inquirer from 'inquirer';
import { applyThemeById, readThemePresets, startFloatingThemeServer } from '../themeFloatingServer';
import { nearestName } from '../../packages/figma-plugin/src/nameSuggestion';
import { parseJsonStrict } from '../../packages/figma-plugin/src/strictJson';
import { args, isPromptCancellation, reportPromptCancelled } from './context';

export async function handleTheme(targetArg?: string) {
  const json = args.includes('--json');
  // In --json mode stdout carries exactly one JSON object; the human
  // log stays on stderr (same contract as init/add/build:tokens).
  const failJson = (error: string, extra: Record<string, unknown> = {}) => {
    if (json) console.log(JSON.stringify({ ok: false, error, ...extra }, null, 2));
  };
  const cwd = process.cwd();
  const tokenJsonPath = path.join(cwd, 'tokens', 'tokens.json');
  const cssPath = path.join(cwd, 'css', 'atom-ui.css');

  if (!fs.existsSync(tokenJsonPath)) {
    console.error(`\n❌ tokens/tokens.json not found at ${tokenJsonPath}. Run 'npx atomsystem init' first.\n`);
    failJson(`tokens/tokens.json not found at ${tokenJsonPath}. Run 'npx atomsystem init' first.`);
    process.exitCode = 2;
    return;
  }

  let doc: Record<string, any>;
  try {
    doc = parseJsonStrict(fs.readFileSync(tokenJsonPath)) as Record<string, any>;
  } catch (err: any) {
    console.error(`\n❌ Failed to parse tokens/tokens.json: ${err.message}\n`);
    failJson(`Failed to parse tokens/tokens.json: ${err.message}`);
    process.exitCode = 2;
    return;
  }

  let presets: Record<string, any>;
  try {
    presets = readThemePresets(doc);
  } catch (err: any) {
    console.error(`\n❌ ${err.message}\n`);
    failJson(err.message);
    process.exitCode = 2;
    return;
  }
  const presetEntries = Object.entries(presets);
  if (presetEntries.length === 0) {
    console.error('\n❌ No theme presets found in tokens/tokens.json (theme.presets).\n');
    failJson('No theme presets found in tokens/tokens.json (theme.presets).');
    process.exitCode = 2;
    return;
  }

  const activeThemeId: string = doc?.theme?.activeThemeId || presetEntries[0][0];

  if (args.includes('--list')) {
    if (args.includes('--json')) {
      console.log(JSON.stringify({
        activeThemeId,
        themes: presetEntries.map(([id, preset]) => ({
          id,
          name: preset.name || id,
          mode: preset.mode || 'light',
          active: id === activeThemeId,
        })),
      }, null, 2));
      return;
    }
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
      const log = json ? console.error : console.log;
      log(`\n🎨 Theme applied: ${applied.name} (${applied.id}, ${applied.mode})`);
      log(`   ✓ Updated ${path.relative(cwd, tokenJsonPath)}`);
      log(`   ✓ Recompiled css/tokens.css + ${path.relative(cwd, cssPath)}`);
      if (applied.manifestRefreshed) log('   ✓ Resynced atom.manifest.json + AI instructions');
      for (const overwritten of applied.overwrittenSemantic) {
        log(`   ⚠ ${overwritten.semanticPath} (${overwritten.semanticValue}) 편집은 활성 테마에 덮여 반영되지 않았고, 이번 적용으로 프리셋 값으로 되돌아갔습니다`);
      }
      for (const specError of applied.specErrors) {
        log(`   ⚠ 무효한 컴포넌트 스펙 ${specError.file}: ${specError.errors.join('; ')} — 재생성된 manifest·AI 지침이 빌드할 수 없는 컴포넌트를 사용 가능으로 적고 있습니다`);
      }
      log('');
      if (json) {
        console.log(JSON.stringify({
          ok: true,
          theme: { id: applied.id, name: applied.name, mode: applied.mode },
          previousThemeId: activeThemeId,
          filesWritten: [
            path.relative(cwd, tokenJsonPath),
            'css/tokens.css',
            path.relative(cwd, cssPath),
            ...(applied.manifestRefreshed ? ['atom.manifest.json'] : []),
          ],
          manifestRefreshed: applied.manifestRefreshed,
          overwrittenSemantic: applied.overwrittenSemantic,
          specErrors: applied.specErrors,
        }, null, 2));
      }
    } catch (err: any) {
      // The did-you-mean + theme list only helps when the id itself is
      // unknown; appending it to a malformed-file or compile error for an
      // id that exists sends the user chasing a typo that is not there.
      if (!presetEntries.some(([id]) => id.toLowerCase() === directId.toLowerCase())) {
        const near = nearestName(directId, presetEntries.map(([id]) => id));
        console.error(`\n❌ ${err.message}${near ? ` Did you mean "${near}"?` : ''}`);
        console.error(`  ↳ Available themes: ${presetEntries.map(([id]) => id).join(' | ')} (npx atomsystem theme --list)\n`);
        failJson(err.message, {
          ...(near ? { suggestion: near } : {}),
          availableThemeIds: presetEntries.map(([id]) => id),
        });
      } else {
        console.error(`\n❌ ${err.message}\n`);
        failJson(err.message);
      }
      process.exitCode = 2;
    }
    return;
  }

  if (!args.includes('--cli')) {
    const portArg = args.find((a) => a.startsWith('--port='));
    const port = portArg ? parseInt(portArg.split('=')[1], 10) : 4010;
    startFloatingThemeServer({ port, cwd, openBrowser: !args.includes('--no-open') });
    return;
  }

  // --cli is the interactive picker; without a TTY (agent/CI shell) it
  // rendered the list and died with a raw ExitPromptError stack. Refuse
  // before prompting and name the non-interactive route, like init's
  // isTTY guard. Nothing is written either way.
  if (!process.stdin.isTTY) {
    failJson('theme --cli needs an interactive terminal.');
    console.error('\n❌ theme --cli needs an interactive terminal.');
    console.error('  ↳ Non-interactive: npx atomsystem theme --list, then npx atomsystem theme --set=<id>\n');
    process.exitCode = 2;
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

  let answer: { themeId: string };
  try {
    answer = await inquirer.prompt<{ themeId: string }>([
      {
        type: 'list',
        name: 'themeId',
        message: '프로젝트 전체에 적용할 테마를 선택하세요 (Select a theme):',
        default: activeThemeId,
        choices,
      },
    ]);
  } catch (err) {
    if (isPromptCancellation(err)) { reportPromptCancelled(); return; }
    throw err;
  }

  try {
    const applied = applyThemeById(cwd, answer.themeId);
    const log = json ? console.error : console.log;
    log(`\n🎨 Theme applied: ${applied.name} (${answer.themeId}, ${applied.mode})`);
    log(`   ✓ Updated ${path.relative(cwd, tokenJsonPath)}`);
    log(`   ✓ Recompiled css/tokens.css + ${path.relative(cwd, cssPath)}`);
    if (applied.manifestRefreshed) log('   ✓ Resynced atom.manifest.json + AI instructions');
    for (const overwritten of applied.overwrittenSemantic) {
      log(`   ⚠ ${overwritten.semanticPath} (${overwritten.semanticValue}) 편집은 활성 테마에 덮여 반영되지 않았고, 이번 적용으로 프리셋 값으로 되돌아갔습니다`);
    }
    for (const specError of applied.specErrors) {
      log(`   ⚠ 무효한 컴포넌트 스펙 ${specError.file}: ${specError.errors.join('; ')} — 재생성된 manifest·AI 지침이 빌드할 수 없는 컴포넌트를 사용 가능으로 적고 있습니다`);
    }
    log('');
    if (json) {
      console.log(JSON.stringify({
        ok: true,
        theme: { id: applied.id, name: applied.name, mode: applied.mode },
        previousThemeId: activeThemeId,
        filesWritten: [
          path.relative(cwd, tokenJsonPath),
          'css/tokens.css',
          path.relative(cwd, cssPath),
          ...(applied.manifestRefreshed ? ['atom.manifest.json'] : []),
        ],
        manifestRefreshed: applied.manifestRefreshed,
        overwrittenSemantic: applied.overwrittenSemantic,
        specErrors: applied.specErrors,
      }, null, 2));
    }
  } catch (err: any) {
    failJson(err.message);
    console.error(`\n❌ ${err.message}\n`);
    process.exitCode = 2;
  }
}
