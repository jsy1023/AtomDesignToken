import { handleList } from './add';
import { handleBundle } from './bundle';
import { args, command, unknownNameError } from './context';
import { handleInstructions } from './instructions';
import { handleManifest } from './manifest';
import { handleAnalyze, handleRefactor, handleSchema, handleSkillInstall, handleSubmit, handleSync } from './project';
import { handleFeedback, handleRelease } from './release';
import { handleTheme } from './theme';
import { handleBuildTokens, handleTokens } from './tokens';

/** Umbrella gate: manifest drift + AI instructions sync in one command. */
export function handleCheck() {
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
    unknownNameError('check target', sub, Object.keys(grouped),
      `Use: ${Object.keys(grouped).join(' | ')} (or no target for the full gate)`);
    return;
  }
  if (!args.includes('--check')) args.push('--check');
  handleManifest();
  if (!process.exitCode) handleInstructions();
  if (!process.exitCode) console.log('✅ check 통과: manifest와 AI 지시문이 동기화되어 있어요.\n');
}

/** Advanced tooling grouped under one verb; legacy names remain aliases. */
export function handleDev() {
  const sub = args[1];
  const grouped: Record<string, () => void> = {
    sync: handleSync, schema: handleSchema, refactor: handleRefactor,
    analyze: handleAnalyze, skill: handleSkillInstall, list: handleList,
    'build:tokens': handleBuildTokens, compile: handleBuildTokens,
    submit: () => handleSubmit(args[1]), register: () => handleSubmit(args[1]),
    theme: () => { void handleTheme(args[1]); },
  };
  if (sub && grouped[sub]) { args.splice(0, 2, sub); grouped[sub](); return; }
  if (sub && !sub.startsWith('-')) {
    unknownNameError('dev command', sub, Object.keys(grouped),
      `사용법: npx atomsystem dev <${Object.keys(grouped).join('|')}> [options]`);
    return;
  }
  console.error(`\n❌ 사용법: npx atomsystem dev <${Object.keys(grouped).join('|')}> [options]\n`);
  process.exitCode = 2;
}
