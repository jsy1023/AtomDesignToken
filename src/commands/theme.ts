import fs from 'fs';
import path from 'path';
import inquirer from 'inquirer';
import { applyThemeById, readThemePresets, startFloatingThemeServer } from '../themeFloatingServer';
import { nearestName } from '../../packages/figma-plugin/src/nameSuggestion';
import { args, isPromptCancellation, reportPromptCancelled } from './context';

export async function handleTheme(targetArg?: string) {
  const cwd = process.cwd();
  const tokenJsonPath = path.join(cwd, 'tokens', 'tokens.json');
  const cssPath = path.join(cwd, 'css', 'atom-ui.css');

  if (!fs.existsSync(tokenJsonPath)) {
    console.error(`\n❌ tokens/tokens.json not found at ${tokenJsonPath}. Run 'npx atomsystem init' first.\n`);
    process.exitCode = 2;
    return;
  }

  let doc: Record<string, any>;
  try {
    doc = JSON.parse(fs.readFileSync(tokenJsonPath, 'utf-8'));
  } catch (err: any) {
    console.error(`\n❌ Failed to parse tokens/tokens.json: ${err.message}\n`);
    process.exitCode = 2;
    return;
  }

  let presets: Record<string, any>;
  try {
    presets = readThemePresets(doc);
  } catch (err: any) {
    console.error(`\n❌ ${err.message}\n`);
    process.exitCode = 2;
    return;
  }
  const presetEntries = Object.entries(presets);
  if (presetEntries.length === 0) {
    console.error('\n❌ No theme presets found in tokens/tokens.json (theme.presets).\n');
    process.exitCode = 2;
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
      console.log(`   ✓ Recompiled ${path.relative(cwd, cssPath)}`);
      if (applied.manifestRefreshed) console.log('   ✓ Resynced atom.manifest.json + AI instructions');
      console.log('');
    } catch (err: any) {
      // The did-you-mean + theme list only helps when the id itself is
      // unknown; appending it to a malformed-file or compile error for an
      // id that exists sends the user chasing a typo that is not there.
      if (presets[directId] === undefined) {
        const near = nearestName(directId, presetEntries.map(([id]) => id));
        console.error(`\n❌ ${err.message}${near ? ` Did you mean "${near}"?` : ''}`);
        console.error(`  ↳ Available themes: ${presetEntries.map(([id]) => id).join(' | ')} (npx atomsystem theme --list)\n`);
      } else {
        console.error(`\n❌ ${err.message}\n`);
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
    console.log(`\n🎨 Theme applied: ${applied.name} (${answer.themeId}, ${applied.mode})`);
    console.log(`   ✓ Updated ${path.relative(cwd, tokenJsonPath)}`);
    console.log(`   ✓ Recompiled ${path.relative(cwd, cssPath)}`);
    if (applied.manifestRefreshed) console.log('   ✓ Resynced atom.manifest.json + AI instructions');
    console.log('');
  } catch (err: any) {
    console.error(`\n❌ ${err.message}\n`);
  }
}
