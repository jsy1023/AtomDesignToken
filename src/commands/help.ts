import fs from 'fs';
import path from 'path';
import { nearestName } from '../../packages/figma-plugin/src/nameSuggestion';
import { INIT_PRESETS } from '../../lib/services/initComponentSelection';
import { PKG_ROOT, args, command } from './context';

export const CORE_HELP = `
AtomSystem CLI - Universal Design Token & Agentic UI System

Usage:
  npx atomsystem <command> [options]

Core commands:
  init [--tailwind|--no-tailwind] [--preset=minimal|mobile|dashboard|all|none] [--components=button,input] [--force]
               Initialize project (interactive: preset or category side-menu component picker)
  add <name...> [--force]  Add components/blocks to your project; existing files are kept unless --force (see: atomsystem list)
  recipe [id] [--apply] [--json]  목적(로그인·관리자 목록·설정 등)으로 시작하는 레시피 목록/상세/적용
  studio         Launch Local Token Studio GUI (http://localhost:4000)
  mcp            MCP server for AI agents (stdio); --print-config / --write-config for .mcp.json
  plan --check <file>  Validate a composition plan (--fix, --code, --figma, --diff)
  check          Verify manifest + AI instructions are in sync (CI gate)
  doctor [--fix] [--json]  Diagnose project wiring (SSOT/CSS, alias, drift, MCP, deps, contrast)
  ci init        Write GitHub Actions guard workflow (check/refactor/contrast/bundle gates)
  help --all     Show every command (advanced checks, tokens, release, …)
  version        Print version info`;

export const ADVANCED_HELP = `
Advanced — grouped under check / dev, old names still work as aliases:
  check manifest|instructions|tokens|bundle|release|feedback [options]
  dev sync|schema|submit|refactor|analyze|skill|theme|build:tokens|list [options]

All commands:
  init [--tailwind|--no-tailwind] [--preset=...] [--components=...] [--mcp] [--force] Initialize AI guidelines, tokens, specs, CSS, chosen components (existing files kept unless --force)
  add <name...> [--force]  Add a component or block directly to your project (existing files kept unless --force)
  list           List all available components and blocks
  recipe [id] [--apply] [--json] [--force]  Purpose-first recipes (login, admin-list, settings, dashboard, mobile-list, mobile-detail); --apply installs components + template, keeping existing files unless --force
  studio         Launch Local SSOT Web Studio GUI (alias: editor)
  mcp [--cwd=<path>]  Built-in MCP server (stdio JSON-RPC): components/tokens/recipes/plan tools, apply_theme/install_components/run_doctor execution tools (dryRun supported), workflow prompts, manifest/tokens/guidelines resources
  mcp --print-config  Print .mcp.json snippet (Cursor / Claude Code / Antigravity)
  mcp --write-config  Create/merge .mcp.json in the project (existing servers kept)
  plan --check <file>   Validate a composition plan JSON (--json, --manifest=<path>)
  plan --code <file>    Emit code from a validated plan (--format=react|html|vue)
  plan --figma <file>   Dry-run Figma assembly report (--synced=id1,id2, --json)
  plan --fix <file>     Auto-fix safe mappings, write fixed plan (--out=<path>, --json)
  plan --diff <a> <b>   Diff two composition plans; exit 1 when different
  check          Manifest drift + AI instructions sync gate
  ci init [--force] [--budget=<gzipKB>] [--cwd=<path>] [--json]  Write .github/workflows/atomsystem-guard.yml (check, refactor --check, tokens --contrast, bundle --budget=30); existing different file kept unless --force
  doctor [--fix] [--json] [--cwd=<path>]  Self-diagnosis: tokens/CSS link, tsconfig @/* alias, manifest+AI drift, .mcp.json, component deps, WCAG AA contrast; --fix repairs the mechanical ones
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
  refactor       Scan & replace hardcoded colors/spacing with tokens (--fix; --suggest adds nearest-semantic-token Delta-E matches + raw HTML hints)
  analyze        Analyze existing project (--import, --json, --prompt)
  skill install  Install AI Agent Skill and guidelines
  theme [id]     Switch theme preset (--list, --set=<id>, --cli)
  build:tokens   Compile tokens/tokens.json into css/atom-ui.css (alias: compile)
  editor         Alias of studio
  register       Alias of submit
  compile        Alias of build:tokens
  help [command] (-h, --help) [--all]  This help (core only unless --all); "<command> --help" shows that command only
  version (-v, --version)    Print version info

Options:
  studio --port=<port>   Local studio port (default: 4000)
`;

export function showHelp() {
  console.log(CORE_HELP);
  if (!args.includes('--all')) { console.log(''); return; }
  console.log(ADVANCED_HELP);
}

/** Every top-level command the dispatch switch below accepts. */
export const KNOWN_COMMANDS = [
  'init', 'add', 'list', 'recipe', 'studio', 'editor', 'mcp', 'plan', 'check', 'dev',
  'manifest', 'instructions', 'tokens', 'bundle', 'release', 'feedback', 'doctor', 'ci',
  'sync', 'schema', 'submit', 'register', 'refactor', 'analyze', 'skill',
  'theme', 'build:tokens', 'compile', 'help', 'version',
];

/**
 * Flags each command actually reads. Anything else used to be silently
 * ignored with exit 0: `manifest --chek` wrote atom.manifest.json instead
 * of checking it, `init --no-tailwnd --yes` initialized with the opposite
 * styling choice, and `add button --forc` kept the old file while looking
 * successful. Unknown flags now fail before anything runs, with the
 * closest real flag suggested. `=` flags take their value attached
 * (--port=4000); space flags consume the next argument (--preset minimal).
 */
export const COMMAND_FLAGS: Record<string, { bool: string[]; eq: string[]; space: string[] }> = {
  init: { bool: ['--tailwind', '--no-tailwind', '--yes', '--no-browser', '--no-ui', '--force', '--overwrite', '--mcp'], eq: ['--port', '--preset', '--components'], space: ['--preset', '--components'] },
  add: { bool: ['--force', '--overwrite'], eq: [], space: [] },
  list: { bool: [], eq: [], space: [] },
  recipe: { bool: ['--apply', '--json', '--force', '--overwrite'], eq: [], space: [] },
  studio: { bool: ['--onboarding', '--no-browser'], eq: ['--port'], space: [] },
  mcp: { bool: ['--print-config', '--write-config'], eq: ['--cwd'], space: [] },
  editor: { bool: ['--onboarding', '--no-browser'], eq: ['--port'], space: [] },
  theme: { bool: ['--list', '--cli', '--no-open'], eq: ['--set', '--port'], space: [] },
  submit: { bool: [], eq: [], space: [] },
  register: { bool: [], eq: [], space: [] },
  sync: { bool: [], eq: [], space: [] },
  manifest: { bool: ['--check'], eq: [], space: [] },
  plan: { bool: ['--check', '--code', '--figma', '--fix', '--diff', '--json'], eq: ['--manifest', '--out', '--synced', '--format'], space: [] },
  tokens: { bool: ['--audit', '--cleanup', '--contrast', '--contrast-options', '--export-figma', '--json'], eq: ['--rename', '--out', '--manifest'], space: [] },
  bundle: { bool: ['--json'], eq: ['--manifest', '--budget'], space: [] },
  release: { bool: ['--check', '--json'], eq: ['--migration', '--out'], space: [] },
  feedback: { bool: ['--json'], eq: ['--threshold'], space: ['--report'] },
  instructions: { bool: ['--write', '--check'], eq: ['--target', '--manifest'], space: [] },
  schema: { bool: ['--prompt'], eq: [], space: [] },
  'build:tokens': { bool: [], eq: [], space: [] },
  compile: { bool: [], eq: [], space: [] },
  refactor: { bool: ['--fix', '--check', '--suggest'], eq: [], space: [] },
  analyze: { bool: ['--json', '--import', '--write', '--prompt'], eq: [], space: [] },
  skill: { bool: ['--force', '--overwrite'], eq: [], space: [] },
  doctor: { bool: ['--fix', '--json'], eq: ['--cwd'], space: [] },
  ci: { bool: ['--force', '--overwrite', '--json'], eq: ['--cwd', '--budget'], space: [] },
  help: { bool: ['--all'], eq: [], space: [] },
  version: { bool: [], eq: [], space: [] },
};

/**
 * Positional arguments each command actually reads (add names and refactor
 * target directories are unbounded and validated by their handlers).
 * Anything beyond this used to be silently ignored with exit 0:
 * `init mobile --yes` initialized without the mobile preset, `skill bogus`
 * installed the skill anyway, `theme ocean-blue extra` applied the theme,
 * and `list button` / `sync extra` looked successful while doing something
 * other than what was typed. Excess positionals now fail before anything
 * runs, like unknown flags.
 */
export const COMMAND_POSITIONALS: Record<string, { max: number; usage: string }> = {
  init: { max: 0, usage: 'npx atomsystem init [--preset=minimal|mobile|dashboard|all|none]' },
  list: { max: 0, usage: 'npx atomsystem list' },
  recipe: { max: 1, usage: 'npx atomsystem recipe [id] [--apply] [--json]' },
  studio: { max: 0, usage: 'npx atomsystem studio [--port=<port>]' },
  mcp: { max: 0, usage: 'npx atomsystem mcp [--cwd=<path>] [--print-config|--write-config]' },
  editor: { max: 0, usage: 'npx atomsystem editor [--port=<port>]' },
  theme: { max: 1, usage: 'npx atomsystem theme [id]' },
  submit: { max: 1, usage: 'npx atomsystem submit <file>' },
  register: { max: 1, usage: 'npx atomsystem register <file>' },
  sync: { max: 0, usage: 'npx atomsystem sync' },
  manifest: { max: 0, usage: 'npx atomsystem manifest [--check]' },
  tokens: { max: 0, usage: 'npx atomsystem tokens --audit|--cleanup|--contrast|--export-figma' },
  bundle: { max: 0, usage: 'npx atomsystem bundle [--json]' },
  release: { max: 0, usage: 'npx atomsystem release --check' },
  feedback: { max: 0, usage: 'npx atomsystem feedback --report <judgments.json>' },
  instructions: { max: 0, usage: 'npx atomsystem instructions [--write|--check]' },
  schema: { max: 0, usage: 'npx atomsystem schema [--prompt]' },
  'build:tokens': { max: 0, usage: 'npx atomsystem build:tokens' },
  compile: { max: 0, usage: 'npx atomsystem compile' },
  analyze: { max: 0, usage: 'npx atomsystem analyze [--import]' },
  skill: { max: 1, usage: 'npx atomsystem skill install' },
  doctor: { max: 0, usage: 'npx atomsystem doctor [--fix] [--json] [--cwd=<path>]' },
  ci: { max: 1, usage: 'npx atomsystem ci init [--force] [--budget=<gzipKB>]' },
  help: { max: 2, usage: 'npx atomsystem help [command]' },
  version: { max: 0, usage: 'npx atomsystem version' },
};

/** Non-flag arguments, skipping values consumed by space-separated flags. */
export function positionalArgs(effectiveCommand: string, rest: string[]): string[] {
  const spec = COMMAND_FLAGS[effectiveCommand];
  const out: string[] = [];
  for (let i = 0; i < rest.length; i++) {
    const arg = rest[i];
    if (spec?.space.includes(arg)) { i++; continue; }
    if (!arg.startsWith('-')) out.push(arg);
  }
  return out;
}

/** Returns false (and sets exit 2) when a positional argument would be ignored. */
export function validateCommandPositionals(effectiveCommand: string, rest: string[], displayCommand: string): boolean {
  const positionals = positionalArgs(effectiveCommand, rest);
  const fail = (message: string, usage: string) => {
    console.error(`\n❌ ${message}`);
    console.error(`  ↳ ${usage}\n`);
    process.exitCode = 2;
    return false;
  };

  if (effectiveCommand === 'plan') {
    const max = rest.includes('--diff') ? 2 : 1;
    if (positionals.length > max) {
      return fail(
        `Unexpected argument "${positionals[max]}" for "plan".`,
        '사용법: npx atomsystem plan --check|--code|--figma|--fix <plan.json> | --diff <a.json> <b.json>'
      );
    }
    return true;
  }
  if (effectiveCommand === 'skill' && positionals.length > 0 && positionals[0] !== 'install') {
    const near = nearestName(positionals[0], ['install']);
    return fail(
      `Unknown skill command "${positionals[0]}".${near ? ` Did you mean "${near}"?` : ''}`,
      '사용법: npx atomsystem skill install'
    );
  }
  if (effectiveCommand === 'ci' && positionals.length > 0 && positionals[0] !== 'init') {
    const near = nearestName(positionals[0], ['init']);
    return fail(
      `Unknown ci command "${positionals[0]}".${near ? ` Did you mean "${near}"?` : ''}`,
      '사용법: npx atomsystem ci init'
    );
  }
  if (effectiveCommand === 'help' && positionals.length === 2 && !['check', 'dev'].includes(positionals[0])) {
    return fail(
      `Unexpected argument "${positionals[1]}" for "help ${positionals[0]}".`,
      '사용법: npx atomsystem help [command]'
    );
  }
  // `theme --set=<id> <other>` would apply <id> and silently drop <other>.
  if (effectiveCommand === 'theme' && rest.some((a) => a.startsWith('--set=')) && positionals.length > 0) {
    return fail(
      `Unexpected argument "${positionals[0]}" for "theme" with --set.`,
      '사용법: npx atomsystem theme [id] | --set=<id>'
    );
  }

  const spec = COMMAND_POSITIONALS[effectiveCommand];
  if (!spec || positionals.length <= spec.max) return true;
  const extra = positionals[spec.max];
  if (effectiveCommand === 'init' && INIT_PRESETS.some((p) => p.id === extra)) {
    return fail(
      `Unexpected argument "${extra}" for "init". Did you mean "--preset=${extra}"?`,
      `사용법: ${spec.usage}`
    );
  }
  return fail(
    `Unexpected argument "${extra}" for "${displayCommand}".`,
    `사용법: ${spec.usage}`
  );
}

/** Returns false (and sets exit 2) when an argument is a flag the command does not read. */
export function validateCommandFlags(effectiveCommand: string, rest: string[], displayCommand = effectiveCommand): boolean {
  const spec = COMMAND_FLAGS[effectiveCommand];
  if (!spec) return true;
  const known = [...new Set([...spec.bool, ...spec.eq, ...spec.space])];
  for (let i = 0; i < rest.length; i++) {
    const arg = rest[i];
    if (!arg.startsWith('-')) continue;
    if (spec.bool.includes(arg)) continue;
    if (spec.space.includes(arg)) { i++; continue; }
    const eqName = arg.includes('=') ? arg.slice(0, arg.indexOf('=')) : null;
    if (eqName && (spec.eq.includes(eqName) || spec.space.includes(eqName))) continue;
    if (spec.eq.includes(arg)) {
      console.error(`\n❌ Flag "${arg}" needs its value attached: ${arg}=<value> (e.g. ${arg}=${arg === '--port' ? '4000' : '...'})`);
      console.error(`  ↳ Run "npx atomsystem ${displayCommand} --help" for usage.\n`);
      process.exitCode = 2;
      return false;
    }
    const near = nearestName(eqName ?? arg, known);
    console.error(`\n❌ Unknown flag "${arg}" for "${displayCommand}".${near ? ` Did you mean "${near}"?` : ''}`);
    console.error(`  ↳ ${known.length > 0 ? `Known flags: ${known.join(' ')}` : `"${displayCommand}" takes no flags.`} Run "npx atomsystem ${displayCommand} --help" for usage.\n`);
    process.exitCode = 2;
    return false;
  }
  return validateCommandPositionals(effectiveCommand, rest, displayCommand);
}

/** Resolve check/dev grouping so flags are checked against the real handler. */
export function flagsAreValid(): boolean {
  if (command === '-v' || command === '--version') {
    return validateCommandFlags('version', args.slice(1), command);
  }
  if (command === '-h' || command === '--help') {
    // Only --all is read; `-h init` used to show full help and drop "init".
    const extra = args.slice(1).find((a) => a !== '--all');
    if (extra) {
      console.error(`\n❌ Unexpected argument "${extra}" for "${command}".`);
      console.error('  ↳ 사용법: npx atomsystem help [command] [--all]\n');
      process.exitCode = 2;
      return false;
    }
    return true;
  }
  if (command === 'check') {
    const sub = args[1];
    if (sub && ['manifest', 'instructions', 'tokens', 'bundle', 'release', 'feedback'].includes(sub)) {
      return validateCommandFlags(sub, args.slice(2), `check ${sub}`);
    }
    if (sub && !sub.startsWith('-')) return true; // handleCheck reports the unknown target
    return validateCommandFlags('manifest', args.slice(1), 'check');
  }
  if (command === 'dev') {
    const sub = args[1];
    if (sub && COMMAND_FLAGS[sub]) return validateCommandFlags(sub, args.slice(2), `dev ${sub}`);
    return true; // handleDev reports the unknown/missing subcommand
  }
  return validateCommandFlags(command, args.slice(1));
}

/**
 * `atomsystem <command> --help` (or `-h`, or `help <command>`) prints only
 * that command's usage lines from the help text above and runs nothing.
 * Without this, `init --help` / `manifest --help` wrote files and
 * `add --help` reported an error instead of showing help.
 */
export function showCommandHelp(target: string): boolean {
  const lines = `${CORE_HELP}\n${ADVANCED_HELP}`.split('\n');
  const matches = (prefix: string) =>
    lines.filter((line) => line.startsWith(`  ${prefix}`) && /[\s|]/.test(line[2 + prefix.length] ?? ' '));
  let usage = matches(target);
  if (usage.length === 0 && target.includes(' ')) usage = matches(target.split(' ')[0]);
  if (usage.length === 0) return false;
  console.log(`\nUsage:\n${[...new Set(usage)].join('\n')}\n\nRun "npx atomsystem help --all" for every command.\n`);
  return true;
}

export function showVersion() {
  const pkgPath = path.join(PKG_ROOT, 'package.json');
  if (fs.existsSync(pkgPath)) {
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
    console.log(`atomsystem v${pkg.version}`);
  } else {
    console.log('atomsystem v0.16.0');
  }
}
