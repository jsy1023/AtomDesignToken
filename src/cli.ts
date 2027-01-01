#!/usr/bin/env node
import { applyCwdFlag, applyProjectRootDiscovery, args, command, unknownNameError } from './commands/context';
import { KNOWN_COMMANDS, flagsAreValid, helpArgsAreValid, showCommandHelp, showHelp, showHelpJson, showVersion } from './commands/help';
import { handleAddMany, handleList } from './commands/add';
import { handleBundle } from './commands/bundle';
import { handleCheck, handleDev } from './commands/check';
import { handleCi } from './commands/ci';
import { handleDoctor } from './commands/doctor';
import { handleInit } from './commands/init';
import { handleInstructions } from './commands/instructions';
import { handleManifest } from './commands/manifest';
import { handleMcp } from './commands/mcp';
import { handlePlan } from './commands/plan';
import { handleAnalyze, handlePostinstall, handleRefactor, handleSchema, handleSkillInstall, handleSubmit, handleSync } from './commands/project';
import { handleRecipe } from './commands/recipe';
import { handleFeedback, handleRelease } from './commands/release';
import { handleStudio } from './commands/studio';
import { handleTheme } from './commands/theme';
import { handleBuildTokens, handleTokens } from './commands/tokens';

// initialize the project and `manifest --help` wrote atom.manifest.json.
const wantsSubcommandHelp =
  command !== 'postinstall' &&
  command !== 'help' &&
  command !== '-h' &&
  command !== '--help' &&
  args.slice(1).some((a) => a === '-h' || a === '--help');
if (wantsSubcommandHelp && !helpArgsAreValid()) {
  // Invalid argument next to --help: error already printed, exit code 2,
  // nothing ran. Help must not launder it into a silent exit 0.
} else if (wantsSubcommandHelp) {
  const sub = args[1] && !args[1].startsWith('-') ? ` ${args[1]}` : '';
  if (args.includes('--json')) {
    // --json is help's report format here (`init --help --json`).
    showHelpJson(`${command}${sub}`);
  } else if (!showCommandHelp(`${command}${sub}`)) {
    if (KNOWN_COMMANDS.includes(command)) showHelp();
    else unknownNameError('command', command, KNOWN_COMMANDS,
      'Run "npx atomsystem help --all" for every command.');
  }
} else if (command !== 'postinstall' && (KNOWN_COMMANDS.includes(command) || ['-v', '--version', '-h', '--help'].includes(command)) && !flagsAreValid()) {
  // Unknown flag: error already printed, exit code 2, nothing ran.
} else if (!applyCwdFlag()) {
  // --cwd=<missing dir>: error already printed, exit code 2, nothing ran.
} else {
  applyProjectRootDiscovery();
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
  case 'mcp':
    handleMcp();
    break;
  case 'theme':
    void handleTheme(args.slice(1).find((a) => !a.startsWith('-')));
    break;
  case 'submit':
  case 'register':
    handleSubmit(args.slice(1).find((a) => a === '-' || !a.startsWith('-')), args.includes('--json'));
    break;
  case 'sync':
    handleSync(args.includes('--json'));
    break;
  case 'manifest':
    handleManifest();
    break;
  case 'check':
    handleCheck();
    break;
  case 'doctor':
    handleDoctor();
    break;
  case 'ci':
    handleCi();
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
    const force = args.includes('--force') || args.includes('--overwrite');
    handleAddMany(names, force, args.includes('--json'));
    break;
  }
  case 'list':
    handleList(args.includes('--json'));
    break;
  case 'recipe':
    handleRecipe();
    break;
  case 'version':
  case '-v':
  case '--version':
    showVersion(args.includes('--json'));
    break;
  case 'help': {
    const target = args.slice(1).filter((a) => !a.startsWith('-')).join(' ');
    if (args.includes('--json')) showHelpJson(target || undefined);
    else if (!target) showHelp();
    else if (!showCommandHelp(target)) {
      unknownNameError('command', target.split(' ')[0], KNOWN_COMMANDS,
        'Run "npx atomsystem help --all" for every command.');
    }
    break;
  }
  case '-h':
  case '--help':
    if (args.includes('--json')) showHelpJson();
    else showHelp();
    break;
  default:
    unknownNameError('command', command, KNOWN_COMMANDS,
      'Run "npx atomsystem help --all" for every command.');
    break;
}
}
