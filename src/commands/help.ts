import fs from 'fs';
import path from 'path';
import { nearestName } from '../../packages/figma-plugin/src/nameSuggestion';
import { decodeAuthoredText, stripUtf8Bom } from '../../packages/figma-plugin/src/strictJson';
import { INIT_PRESETS } from '../../lib/services/initComponentSelection';
import { PLAN_CODE_FORMATS } from '../../lib/services/planCodegen';
import { AI_INSTRUCTION_TARGETS } from '../../lib/services/aiInstructions';
import { RECIPES } from '../../lib/services/recipes';
import { ATOM_VERSION } from '../../lib/version';
import { PKG_ROOT, args, command, emitJsonCliError, unknownNameError } from './context';

export const CORE_HELP = `
AtomSystem CLI - Universal Design Token & Agentic UI System

Usage:
  npx atomsystem <command> [options]

Core commands:
  init [--tailwind|--no-tailwind] [--preset=minimal|mobile|dashboard|all|none] [--components=button,input] [--force] [--json]
               Initialize project (interactive: preset or category side-menu component picker)
  add <name...> [--force] [--json]  Add components/blocks to your project; existing files are kept unless --force (see: atomsystem list)
  recipe [id] [--apply] [--json]  목적(로그인·관리자 목록·설정 등)으로 시작하는 레시피 목록/상세/적용
  studio         Launch Local Token Studio GUI (http://localhost:4000)
  mcp            MCP server for AI agents (stdio); --print-config / --write-config [--json] for .mcp.json
  plan --check <file|-> Validate a composition plan (--fix, --code, --figma, --diff; - reads stdin)
  check [--json] Verify manifest + AI instructions are in sync (CI gate)
  doctor [--fix] [--json]  Diagnose project wiring (SSOT/CSS, alias, drift, MCP, deps, contrast)
  ci init        Write GitHub Actions guard workflow (check/refactor/contrast/bundle gates)
  help --all     Show every command (advanced checks, tokens, release, …)
  version [--json]  Print version info`;

export const ADVANCED_HELP = `
Advanced — grouped under check / dev, old names still work as aliases:
  check manifest|instructions|tokens|bundle|release|feedback|slop [options]
  dev sync|schema|submit|refactor|analyze|skill|theme|build:tokens|list [options]

All commands:
  init [--tailwind|--no-tailwind] [--preset=...] [--components=...] [--mcp] [--force] [--json] Initialize AI guidelines, tokens, specs, CSS, chosen components (existing files kept unless --force; --json reports written/kept files, components, manifest)
  add <name...> [--force] [--json]  Add a component or block directly to your project (existing files kept unless --force; --json reports installed/kept/error per item)
  list [--json]  List all available components and blocks
  recipe [id] [--apply [--json]] [--force]  Purpose-first recipes (${RECIPES.map((r) => r.id).join(', ')}); --apply installs components + template, keeping existing files unless --force; --apply --json reports installed/kept components + template
  studio         Launch Local SSOT Web Studio GUI (alias: editor)
  mcp [--cwd=<path>]  Built-in MCP server (stdio JSON-RPC): components/tokens/recipes/plan tools, apply_theme/install_components/run_doctor execution tools (dryRun supported), workflow prompts, manifest/tokens/guidelines resources
  mcp --print-config  Print .mcp.json snippet (Cursor / Claude Code / Antigravity)
  mcp --write-config [--json]  Create/merge .mcp.json in the project (existing servers and a valid atomsystem entry kept; --json reports path/created/keptExisting)
  plan --check <file|-> Validate a composition plan JSON + Anti-Slop audit (--json, --homepage, --manifest=<path>)
  plan --code <file|->  Emit code from a validated plan (--format=react|html|vue; --json wraps it as {ok, format, code, warnings})
  plan --figma <file|-> Dry-run Figma assembly report (--synced=id1,id2, --json)
  plan --fix <file|->   Auto-fix safe mappings, write fixed plan (--out=<path|->, required with -; --json)
  plan --diff <a> <b>   Diff two composition plans (one side may be - for stdin); exit 1 when different
  check [--json] Manifest drift + AI instructions sync gate
  check slop [dir...] [--json]  Anti-AI-Slop audit (gradients/glow/decorative shadows/hover lifts/nested cards/monotone grids/badge spam/duplicate h1-main-footer/heading-level skips/cliche copy; alias: check --slop)
  ci init [--force] [--budget=<gzipKB>] [--cwd=<path>] [--json]  Write .github/workflows/atomsystem-guard.yml (check, refactor --check, tokens --contrast, bundle --budget=30); existing different file kept unless --force
  doctor [--fix] [--json] [--cwd=<path>]  Self-diagnosis: tokens/CSS link, tsconfig @/* alias, manifest+AI drift, .mcp.json, component deps, WCAG AA contrast; --fix repairs the mechanical ones
  manifest       Generate atom.manifest.json contract (--check verifies drift, --json machine-readable)
  instructions   Generate AI instruction block (--target=agents|claude|cursor|gemini|all, --write [--json], --check [--json])
  tokens --audit        Token usage audit (--json)
  tokens --cleanup      Truly-unused token report (--json, --out=<md|->)
  tokens --contrast     WCAG contrast audit; --contrast-options for primary candidates
  tokens --rename=<old>=<new>  Dry-run rename impact report
  tokens --export-figma Export Figma variables as W3C DTCG JSON (--out=<path|->, --json)
  bundle         Component bundle sizes vs budget (--json, --budget=<gzipKB>)
  release --check       Release readiness gates (--json); --migration=<from>..<to> guide (--out=<md|->, --json reports guide/out result)
  feedback --report <file|->  Judgment feedback proposals (--threshold=<n>, --json; - reads stdin, --report=<file|-> also works)
  sync [--json]  Auto-discover components/ui/*.tsx & recompile SSOT + manifest (--json reports counts/files/warnings)
  schema [--json]  Print AI Component Submission JSON template (--prompt [request...] [--json] prints an AI prompt naming the requested component; --json wraps it as {ok, request, prompt})
  submit <file|-> [--json]  Register & scaffold an AI component spec (alias: register; - reads stdin; --json reports component/files/errors)
  refactor [dir...] [--check|--fix|--suggest] [--json]  Scan & replace hardcoded colors/spacing with tokens (dry run previews --fix incl. nearest-semantic-token Delta-E matches + raw HTML hints; --check is the CI gate (fixed table + raw HTML tags; --check --suggest also matches arbitrary HEX); --json emits every match)
  analyze        Analyze existing project (--import [--json], --json, --prompt [--json] wraps prompt as {ok, prompt, report})
  skill install [--json]  Install AI Agent Skill and guidelines (--json reports written/kept guides)
  theme [id]     Switch theme preset (--list [--json], --set=<id> [--json], --cli; --json reports applied theme/files)
  build:tokens [--json]  Compile tokens/tokens.json into css/atom-ui.css (alias: compile; --json reports written CSS/manifest + registry errors)
  editor         Alias of studio
  register       Alias of submit
  compile        Alias of build:tokens
  help [command] (-h, --help) [--all] [--json]  This help (core only unless --all; --json prints the machine-readable command catalog, or one command with help <command> --json); "<command> --help" shows that command only
  version (-v, --version) [--json]  Print version info

Options:
  --cwd=<path>           Run a project command as if started in <path> (relative paths resolve there; list/schema/help/version take no --cwd)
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
 * Subcommands grouped under one verb. Running an unknown one already
 * fails (`check bogus` exits 2), but help used to drop it silently:
 * `help check bogus` printed the parent usage with exit 0, and the
 * valid `help ci init` / `help skill install` were rejected as excess
 * arguments because only check/dev were allowed a second word.
 */
export const GROUPED_SUBCOMMANDS: Record<string, string[]> = {
  check: ['manifest', 'instructions', 'tokens', 'bundle', 'release', 'feedback', 'slop'],
  dev: ['sync', 'schema', 'submit', 'register', 'refactor', 'analyze', 'skill', 'theme', 'build:tokens', 'compile', 'list'],
  ci: ['init'],
  skill: ['install'],
};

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
  init: { bool: ['--tailwind', '--no-tailwind', '--yes', '--no-browser', '--no-ui', '--force', '--overwrite', '--mcp', '--json'], eq: ['--port', '--preset', '--components', '--cwd'], space: ['--preset', '--components'] },
  add: { bool: ['--force', '--overwrite', '--json'], eq: ['--cwd'], space: [] },
  list: { bool: ['--json'], eq: [], space: [] },
  recipe: { bool: ['--apply', '--json', '--force', '--overwrite'], eq: ['--cwd'], space: [] },
  studio: { bool: ['--onboarding', '--no-browser'], eq: ['--port', '--cwd'], space: [] },
  mcp: { bool: ['--print-config', '--write-config', '--json'], eq: ['--cwd'], space: [] },
  editor: { bool: ['--onboarding', '--no-browser'], eq: ['--port', '--cwd'], space: [] },
  theme: { bool: ['--list', '--cli', '--no-open', '--json'], eq: ['--set', '--port', '--cwd'], space: [] },
  submit: { bool: ['--json'], eq: ['--cwd'], space: [] },
  register: { bool: ['--json'], eq: ['--cwd'], space: [] },
  sync: { bool: ['--json'], eq: ['--cwd'], space: [] },
  manifest: { bool: ['--check', '--json'], eq: ['--cwd'], space: [] },
  plan: { bool: ['--check', '--code', '--figma', '--fix', '--diff', '--json', '--homepage'], eq: ['--manifest', '--out', '--synced', '--format', '--cwd'], space: [] },
  tokens: { bool: ['--audit', '--cleanup', '--contrast', '--contrast-options', '--export-figma', '--json'], eq: ['--rename', '--out', '--manifest', '--cwd'], space: [] },
  bundle: { bool: ['--json'], eq: ['--manifest', '--budget', '--cwd'], space: [] },
  release: { bool: ['--check', '--json'], eq: ['--migration', '--out', '--cwd'], space: [] },
  feedback: { bool: ['--json'], eq: ['--threshold', '--report', '--cwd'], space: ['--report'] },
  instructions: { bool: ['--write', '--check', '--json'], eq: ['--target', '--manifest', '--cwd'], space: [] },
  schema: { bool: ['--prompt', '--json'], eq: ['--prompt'], space: [] },
  'build:tokens': { bool: ['--json'], eq: ['--cwd'], space: [] },
  compile: { bool: ['--json'], eq: ['--cwd'], space: [] },
  refactor: { bool: ['--fix', '--check', '--suggest', '--json'], eq: ['--cwd'], space: [] },
  slop: { bool: ['--json'], eq: ['--cwd'], space: [] },
  analyze: { bool: ['--json', '--import', '--write', '--prompt'], eq: ['--cwd'], space: [] },
  skill: { bool: ['--force', '--overwrite', '--json'], eq: ['--cwd'], space: [] },
  doctor: { bool: ['--fix', '--json'], eq: ['--cwd'], space: [] },
  ci: { bool: ['--force', '--overwrite', '--json'], eq: ['--cwd', '--budget'], space: [] },
  help: { bool: ['--all', '--json'], eq: [], space: [] },
  version: { bool: ['--json'], eq: [], space: [] },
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
  list: { max: 0, usage: 'npx atomsystem list [--json]' },
  recipe: { max: 1, usage: 'npx atomsystem recipe [id] [--apply] [--json]' },
  studio: { max: 0, usage: 'npx atomsystem studio [--port=<port>]' },
  mcp: { max: 0, usage: 'npx atomsystem mcp [--cwd=<path>] [--print-config|--write-config [--json]]' },
  editor: { max: 0, usage: 'npx atomsystem editor [--port=<port>]' },
  theme: { max: 1, usage: 'npx atomsystem theme [id]' },
  submit: { max: 1, usage: 'npx atomsystem submit <file|-> [--json]' },
  register: { max: 1, usage: 'npx atomsystem register <file|-> [--json]' },
  sync: { max: 0, usage: 'npx atomsystem sync [--json]' },
  manifest: { max: 0, usage: 'npx atomsystem manifest [--check] [--json]' },
  tokens: { max: 0, usage: 'npx atomsystem tokens --audit|--cleanup|--contrast|--export-figma' },
  bundle: { max: 0, usage: 'npx atomsystem bundle [--json]' },
  release: { max: 0, usage: 'npx atomsystem release --check' },
  feedback: { max: 0, usage: 'npx atomsystem feedback --report <judgments.json|->' },
  instructions: { max: 0, usage: 'npx atomsystem instructions [--write [--json]|--check [--json]]' },
  schema: { max: Number.MAX_SAFE_INTEGER, usage: 'npx atomsystem schema [--json] [--prompt [request...] [--json]]' },
  'build:tokens': { max: 0, usage: 'npx atomsystem build:tokens [--json]' },
  compile: { max: 0, usage: 'npx atomsystem compile [--json]' },
  analyze: { max: 0, usage: 'npx atomsystem analyze [--import [--json]|--json|--prompt [--json]]' },
  skill: { max: 1, usage: 'npx atomsystem skill install [--json]' },
  doctor: { max: 0, usage: 'npx atomsystem doctor [--fix] [--json] [--cwd=<path>]' },
  ci: { max: 1, usage: 'npx atomsystem ci init [--force] [--budget=<gzipKB>]' },
  help: { max: 2, usage: 'npx atomsystem help [command]' },
  version: { max: 0, usage: 'npx atomsystem version [--json]' },
};

/** Non-flag arguments, skipping values consumed by space-separated flags. */
export function positionalArgs(effectiveCommand: string, rest: string[]): string[] {
  const spec = COMMAND_FLAGS[effectiveCommand];
  const out: string[] = [];
  for (let i = 0; i < rest.length; i++) {
    const arg = rest[i];
    if (spec?.space.includes(arg)) { i++; continue; }
    // A bare '-' is the stdin positional (`plan --check -`), not a flag.
    if (arg === '-' || !arg.startsWith('-')) out.push(arg);
  }
  return out;
}

/** Returns false (and sets exit 2) when a positional argument would be ignored. */
export function validateCommandPositionals(effectiveCommand: string, rest: string[], displayCommand: string): boolean {
  const positionals = positionalArgs(effectiveCommand, rest);
  const fail = (message: string, usage: string) => {
    console.error(`\n❌ ${message}`);
    console.error(`  ↳ ${usage}\n`);
    emitJsonCliError(message);
    process.exitCode = 2;
    return false;
  };

  // `schema --prompt <request...>` names the component in the printed AI
  // prompt; without --prompt the words would be silently dropped from the
  // JSON template, and with --prompt=<request> they are ambiguous.
  if (effectiveCommand === 'schema' && positionals.length > 0) {
    if (rest.some((a) => a.startsWith('--prompt='))) {
      return fail(
        `Unexpected argument "${positionals[0]}" for "schema" with --prompt=<request>.`,
        '사용법: npx atomsystem schema [--json] [--prompt [request...] [--json]]'
      );
    }
    if (!rest.includes('--prompt')) {
      return fail(
        `Unexpected argument "${positionals[0]}" for "schema". Did you mean "--prompt ${positionals.join(' ')}"?`,
        '사용법: npx atomsystem schema [--json] [--prompt [request...] [--json]]'
      );
    }
    return true;
  }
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
  if (effectiveCommand === 'help' && positionals.length === 2 && !GROUPED_SUBCOMMANDS[positionals[0]]) {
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

/**
 * Numeric value flags and the range each handler can actually use.
 * Without this, `studio --port=abc` crashed listen(NaN) with a raw stack,
 * `init --port=4000abc` silently used 4000 (parseInt) after writing every
 * file, `--port=0` bound a random port while printing localhost:0, and
 * `feedback --threshold=abc` printed an empty report with exit 0
 * (Math.max(1, NaN) is NaN, so no signal reached the threshold).
 */
const NUMERIC_FLAGS: Record<string, { min: number; max?: number; integer: boolean; example: string; describe: string }> = {
  '--port': { min: 1, max: 65535, integer: true, example: '--port=4000', describe: '1~65535 사이의 정수' },
  '--threshold': { min: 1, integer: true, example: '--threshold=2', describe: '1 이상의 정수' },
  '--budget': { min: 0, integer: false, example: '--budget=50', describe: '0보다 큰 숫자(KB)' },
};

/**
 * Enum value flags and the values each handler can actually use, keyed by
 * command so same-named flags cannot collide. Without this, `init
 * --preset=mobil --yes` printed "Unknown preset" with exit 2 yet still
 * wrote every init file (the handler never stopped), `plan --check
 * <file> --format=vuee` silently ignored the bad format (only --code
 * checked it, after plan validation), and `init --preset` with no value
 * silently fell through to the default selection. `theme --set=` is the
 * open-registry sibling: an empty id fell through to launching the
 * floating server instead of reporting the missing theme.
 */
const ENUM_FLAGS: Record<string, Record<string, string[]>> = {
  init: { '--preset': INIT_PRESETS.map((p) => p.id) },
  plan: { '--format': [...PLAN_CODE_FORMATS] },
  instructions: { '--target': [...Object.keys(AI_INSTRUCTION_TARGETS), 'all'] },
};
// --preset names a registered id, so it resolves trim + case-fold like
// add/recipe/theme ids (the handler stores the canonical id). The true
// enums (--format/--target) stay exact.
const ID_ENUM_FLAGS: Record<string, string[]> = { init: ['--preset'] };

/**
 * Mode flags that select one mutually exclusive behavior per command.
 * Handlers dispatch by if-chain order, so giving two silently dropped
 * one — dangerously when the dropped one was the read-only mode:
 * `plan --check --fix <file>` rewrote the plan, `refactor --check --fix`
 * fixed files and bypassed the CI gate, `instructions --write --check`
 * never wrote, and `init --tailwind --no-tailwind` recorded no-tailwind
 * regardless of order. Aliases of one mode (--import/--write) count once.
 */
const CONFLICTING_FLAGS: Record<string, string[][]> = {
  init: [['--tailwind', '--no-tailwind']],
  plan: [['--check', '--code', '--figma', '--fix', '--diff']],
  tokens: [['--audit', '--cleanup', '--contrast', '--contrast-options', '--export-figma', '--rename']],
  instructions: [['--write', '--check']],
  mcp: [['--print-config', '--write-config']],
  theme: [['--list', '--cli', '--set']],
  refactor: [['--fix', '--check']],
  // --json is the report format for --import/--prompt, not a mode of
  // its own; --prompt stays exclusive with importing.
  analyze: [['--prompt', '--import', '--write']],
  release: [['--check', '--migration']],
};
const FLAG_ALIASES: Record<string, Record<string, string>> = {
  analyze: { '--write': '--import' },
};

/**
 * Flags only one mode branch of the handler reads. Used without that
 * mode they were silently ignored with exit 0: `plan --check <file>
 * --out=fixed.json` wrote no fixed plan, `tokens --audit
 * --out=report.md` wrote no report, `release --out=guide.md` ran the
 * readiness check instead of writing a guide, `recipe login --force`
 * only printed the detail, and `theme --list --port=4011` never bound
 * that port. `requiresAny` names the modes that read the flag;
 * `forbids` names modes that never do (the flag is fine in the
 * command's other modes, including its default).
 */
const MODE_ONLY_FLAGS: Record<string, Record<string, { requiresAny?: string[]; forbids?: string[]; forbidPositional?: boolean; orPositional?: boolean }>> = {
  plan: {
    '--out': { requiresAny: ['--fix'] },
    '--synced': { requiresAny: ['--figma'] },
    '--format': { requiresAny: ['--code'] },
    '--manifest': { forbids: ['--diff'] },
    // --json wraps --code output as {ok, format, code, warnings},
    // same contract as schema --prompt --json.
    '--homepage': { requiresAny: ['--check'] },
  },
  tokens: {
    '--out': { requiresAny: ['--cleanup', '--export-figma'] },
    '--manifest': { requiresAny: ['--audit', '--cleanup', '--rename'] },
    // --json reports the --export-figma --out result as one object
    // (bare --export-figma --json prints the DTCG document itself),
    // same contract as tokens --cleanup --json.
  },
  release: {
    '--out': { requiresAny: ['--migration'] },
    // --json reports the migration guide (or the --out result) as one
    // object, same contract as tokens --cleanup --json.
  },
  recipe: {
    '--force': { requiresAny: ['--apply'] },
    '--overwrite': { requiresAny: ['--apply'] },
  },
  instructions: {
    // `instructions --json` alone would print the block and drop the
    // flag; the JSON reports are `instructions --check --json` and
    // `instructions --write --json`.
    '--json': { requiresAny: ['--check', '--write'] },
  },
  theme: {
    '--port': { forbids: ['--list', '--cli', '--set'], forbidPositional: true },
    '--no-open': { forbids: ['--list', '--cli', '--set'], forbidPositional: true },
    // `theme bogus-id --list` listed themes with exit 0 (id never
    // checked) and `theme ocean-blue --cli` applied the theme instead
    // of opening the interactive picker --cli asks for.
    '--list': { forbidPositional: true },
    // `theme --json` alone would launch the floating server and drop
    // the flag; the JSON forms are `theme --list --json`,
    // `theme --set=<id> --json`, `theme <id> --json`, and
    // `theme --cli --json` (picker result / non-TTY refusal object).
    '--json': { requiresAny: ['--list', '--set', '--cli'], orPositional: true },
    '--cli': { forbidPositional: true },
  },
};

/** Returns false (and sets exit 2) when an argument is a flag the command does not read. */
export function validateCommandFlags(effectiveCommand: string, rest: string[], displayCommand = effectiveCommand): boolean {
  const spec = COMMAND_FLAGS[effectiveCommand];
  if (!spec) return true;
  for (const group of CONFLICTING_FLAGS[effectiveCommand] ?? []) {
    const present = group.filter((flag) => rest.some((a) => a === flag || a.startsWith(`${flag}=`)));
    const modes = new Set(present.map((flag) => FLAG_ALIASES[effectiveCommand]?.[flag] ?? flag));
    if (modes.size > 1) {
      console.error(`\n❌ Conflicting flags for "${displayCommand}": ${present.join(' ')} — use only one of ${group.join('|')}.`);
      console.error(`  ↳ Run "npx atomsystem ${displayCommand} --help" for usage.\n`);
      emitJsonCliError(`Conflicting flags for "${displayCommand}": ${present.join(' ')} — use only one of ${group.join('|')}.`);
      process.exitCode = 2;
      return false;
    }
  }
  const known = [...new Set([...spec.bool, ...spec.eq, ...spec.space])];
  const enumFlags = ENUM_FLAGS[effectiveCommand] ?? {};
  const enumValueOk = (flag: string, raw: string) =>
    enumFlags[flag].includes(
      (ID_ENUM_FLAGS[effectiveCommand] ?? []).includes(flag) ? raw.trim().toLowerCase() : raw,
    );
  const failEnum = (flag: string, raw: string) => {
    const allowed = enumFlags[flag];
    const near = nearestName(raw, allowed);
    console.error(`\n❌ Flag "${flag}" needs one of ${allowed.join('|')}: ${flag}=${raw}${near ? ` Did you mean "${flag}=${near}"?` : ''}`);
    console.error(`  ↳ Run "npx atomsystem ${displayCommand} --help" for usage.\n`);
    emitJsonCliError(`Flag "${flag}" needs one of ${allowed.join('|')}: ${flag}=${raw}${near ? ` Did you mean "${flag}=${near}"?` : ''}`, near ? { suggestion: `${flag}=${near}` } : {});
    process.exitCode = 2;
    return false;
  };
  // Repeated value flags used to be first-wins (`--port=4000 --port=5000`
  // silently bound 4000; handlers read them with find/indexOf). Bool flags
  // stay idempotent, but a second value is a contradiction, not a repeat.
  const seenValueFlags = new Set<string>();
  const duplicateValueFlag = (flag: string): boolean => {
    if (!seenValueFlags.has(flag)) { seenValueFlags.add(flag); return false; }
    console.error(`\n❌ Flag "${flag}" was given more than once for "${displayCommand}" — use only one ${flag}=<value>.`);
    console.error(`  ↳ Run "npx atomsystem ${displayCommand} --help" for usage.\n`);
    emitJsonCliError(`Flag "${flag}" was given more than once for "${displayCommand}" — use only one ${flag}=<value>.`);
    process.exitCode = 2;
    return true;
  };
  for (let i = 0; i < rest.length; i++) {
    const arg = rest[i];
    if (arg === '-' || !arg.startsWith('-')) continue;
    if (spec.bool.includes(arg)) continue;
    if (spec.space.includes(arg)) {
      if (duplicateValueFlag(arg)) return false;
      const raw = rest[i + 1];
      if (enumFlags[arg]) {
        if (raw === undefined || raw.startsWith('-') || !enumValueOk(arg, raw)) {
          return failEnum(arg, raw === undefined || raw.startsWith('-') ? '' : raw);
        }
      } else if (raw === undefined || (raw.startsWith('-') && !(arg === '--report' && raw === '-')) || raw.trim() === '') {
        // `feedback --report --json` read "--json" as the report path and
        // `init --components --yes` fell through to the default selection.
        // A bare '-' is a real value here: `feedback --report -` reads
        // the judgments JSON from stdin, like `plan --check -`.
        console.error(`\n❌ Flag "${arg}" needs a value: ${arg} <value>`);
        console.error(`  ↳ Run "npx atomsystem ${displayCommand} --help" for usage.\n`);
        emitJsonCliError(`Flag "${arg}" needs a value: ${arg} <value>`);
        process.exitCode = 2;
        return false;
      }
      i++;
      continue;
    }
    const eqName = arg.includes('=') ? arg.slice(0, arg.indexOf('=')) : null;
    if (eqName && (spec.eq.includes(eqName) || spec.space.includes(eqName))) {
      if (duplicateValueFlag(eqName)) return false;
      const numeric = NUMERIC_FLAGS[eqName];
      if (numeric) {
        const raw = arg.slice(arg.indexOf('=') + 1);
        const value = Number(raw);
        // Integer handlers parseInt the value, so only plain decimal
        // digits are safe: Number('0x10') is 16 but parseInt reads 0,
        // and Number('4e3') is 4000 but parseInt reads 4.
        const valid = raw.trim() !== '' && Number.isFinite(value)
          && (!numeric.integer || /^\d+$/.test(raw))
          && (numeric.min === 0 ? value > 0 : value >= numeric.min)
          && (numeric.max === undefined || value <= numeric.max);
        if (!valid) {
          console.error(`\n❌ Flag "${eqName}" needs ${numeric.describe}: ${arg} (예: ${numeric.example})`);
          console.error(`  ↳ Run "npx atomsystem ${displayCommand} --help" for usage.\n`);
          emitJsonCliError(`Flag "${eqName}" needs ${numeric.describe}: ${arg} (예: ${numeric.example})`);
          process.exitCode = 2;
          return false;
        }
      }
      const raw = arg.slice(arg.indexOf('=') + 1);
      if (enumFlags[eqName] && !enumValueOk(eqName, raw)) {
        return failEnum(eqName, raw);
      }
      if (raw.trim() === '') {
        // Empty path/list values resolve to the cwd directory itself
        // (path.resolve(cwd, '') === cwd): `ci init --cwd=` silently
        // wrote into the current directory, `bundle --manifest=`
        // reported the directory as an unreadable manifest, and
        // `theme --set=` launched the floating server.
        const hint = effectiveCommand === 'theme' && eqName === '--set' ? ' (npx atomsystem theme --list)' : '';
        console.error(`\n❌ Flag "${eqName}" needs a value: ${eqName}=<value>${hint}`);
        console.error(`  ↳ Run "npx atomsystem ${displayCommand} --help" for usage.\n`);
        emitJsonCliError(`Flag "${eqName}" needs a value: ${eqName}=<value>${hint}`);
        process.exitCode = 2;
        return false;
      }
      continue;
    }
    if (spec.eq.includes(arg)) {
      console.error(`\n❌ Flag "${arg}" needs its value attached: ${arg}=<value> (e.g. ${arg}=${arg === '--port' ? '4000' : '...'})`);
      console.error(`  ↳ Run "npx atomsystem ${displayCommand} --help" for usage.\n`);
      emitJsonCliError(`Flag "${arg}" needs its value attached: ${arg}=<value> (e.g. ${arg}=${arg === '--port' ? '4000' : '...'})`);
      process.exitCode = 2;
      return false;
    }
    const near = nearestName(eqName ?? arg, known);
    console.error(`\n❌ Unknown flag "${arg}" for "${displayCommand}".${near ? ` Did you mean "${near}"?` : ''}`);
    console.error(`  ↳ ${known.length > 0 ? `Known flags: ${known.join(' ')}` : `"${displayCommand}" takes no flags.`} Run "npx atomsystem ${displayCommand} --help" for usage.\n`);
    emitJsonCliError(`Unknown flag "${arg}" for "${displayCommand}".${near ? ` Did you mean "${near}"?` : ''}`, near ? { suggestion: near } : {});
    process.exitCode = 2;
    return false;
  }
  const hasFlag = (flag: string) => rest.some((a) => a === flag || a.startsWith(`${flag}=`));
  for (const [flag, rule] of Object.entries(MODE_ONLY_FLAGS[effectiveCommand] ?? {})) {
    if (!hasFlag(flag)) continue;
    const forbidden = (rule.forbids ?? []).filter(hasFlag);
    const missing = rule.requiresAny && !rule.requiresAny.some(hasFlag)
      && !(rule.orPositional && positionalArgs(effectiveCommand, rest).length > 0);
    const positional = rule.forbidPositional ? positionalArgs(effectiveCommand, rest)[0] : undefined;
    if (!missing && forbidden.length === 0 && !positional) continue;
    const need = rule.requiresAny
      ? `only works with ${rule.requiresAny.join('|')}`
      : `does not work with ${[...forbidden, ...(positional ? [`"${positional}"`] : [])].join(' ')}`;
    console.error(`\n❌ Flag "${flag}" ${need} for "${displayCommand}" — it would be silently ignored.`);
    console.error(`  ↳ Run "npx atomsystem ${displayCommand} --help" for usage.\n`);
    emitJsonCliError(`Flag "${flag}" ${need} for "${displayCommand}" — it would be silently ignored.`);
    process.exitCode = 2;
    return false;
  }
  return validateCommandPositionals(effectiveCommand, rest, displayCommand);
}

/** Resolve check/dev grouping so flags are checked against the real handler. */
function validateArgs(cmd: string, argv: string[]): boolean {
  if (cmd === '-v' || cmd === '--version') {
    return validateCommandFlags('version', argv.slice(1), cmd);
  }
  if (cmd === '-h' || cmd === '--help') {
    // Only --all/--json are read; `-h init` used to show full help and drop "init".
    const extra = argv.slice(1).find((a) => a !== '--all' && a !== '--json');
    if (extra) {
      console.error(`\n❌ Unexpected argument "${extra}" for "${cmd}".`);
      console.error('  ↳ 사용법: npx atomsystem help [command] [--all] [--json]\n');
      emitJsonCliError(`Unexpected argument "${extra}" for "${cmd}".`);
      process.exitCode = 2;
      return false;
    }
    return true;
  }
  if (cmd === 'check') {
    // `check --slop [dir...] [--json]` is the brief's spelling of
    // `check slop`; validate it against the slop flag spec first, so a
    // target directory literally named "slop" is a positional, not the
    // subcommand (which made --slop an unknown flag for "check slop").
    const firstPositional = argv.slice(1).find((a) => !a.startsWith('-'));
    if (argv.includes('--slop') && (firstPositional === undefined || firstPositional === 'slop')) {
      return validateCommandFlags('slop', argv.slice(1).filter((a) => a !== '--slop'), 'check --slop');
    }
    const sub = firstPositional;
    if (sub && GROUPED_SUBCOMMANDS.check.includes(sub)) {
      // `check instructions` implies --check (the handler pushes it), so
      // `check instructions --write` is the --write/--check conflict, not
      // a write that silently becomes a check.
      const rest = argv.slice(1); rest.splice(rest.indexOf(sub), 1);
      return validateCommandFlags(sub, sub === 'instructions' ? [...rest, '--check'] : rest, `check ${sub}`);
    }
    if (sub && !sub.startsWith('-')) return true; // handleCheck reports the unknown target
    return validateCommandFlags('manifest', argv.slice(1), 'check');
  }
  if (cmd === 'dev') {
    const sub = argv.slice(1).find((a) => !a.startsWith('-'));
    if (sub && COMMAND_FLAGS[sub]) { const rest = argv.slice(1); rest.splice(rest.indexOf(sub), 1); return validateCommandFlags(sub, rest, `dev ${sub}`); }
    return true; // handleDev reports the unknown/missing subcommand
  }
  return validateCommandFlags(cmd, argv.slice(1));
}

export function flagsAreValid(): boolean {
  return validateArgs(command, args);
}

/**
 * `<command> ... --help` used to short-circuit before any validation, so
 * help laundered invalid arguments into exit 0: `init bogus --help`,
 * `init --bogus --help`, and `plan --check --fix x.json --help` printed
 * usage and silently dropped the bad argument, while the same arguments
 * without --help exit 2. Validate the remaining arguments exactly like
 * execution would before showing help. Unknown commands keep their
 * unknown-command error from the dispatch, so they pass here.
 */
export function helpArgsAreValid(): boolean {
  if (!KNOWN_COMMANDS.includes(command)) return true;
  // --json is help's report format here, not the command's execution
  // mode, so it is not validated against the command (studio has no
  // --json mode, but `studio --help --json` is still valid help).
  const argv = [command, ...args.slice(1).filter((a) => a !== '-h' && a !== '--help' && a !== '--json')];
  return validateArgs(command, argv);
}

/**
 * `atomsystem <command> --help` (or `-h`, or `help <command>`) prints only
 * that command's usage lines from the help text above and runs nothing.
 * Without this, `init --help` / `manifest --help` wrote files and
 * `add --help` reported an error instead of showing help.
 */
function commandUsageLines(target: string): string[] {
  const lines = `${CORE_HELP}\n${ADVANCED_HELP}`.split('\n');
  const matches = (prefix: string) =>
    lines.filter((line) => line.startsWith(`  ${prefix}`) && /[\s|]/.test(line[2 + prefix.length] ?? ' '));
  let usage = matches(target);
  // Grouped spellings without their own line (`dev schema`, `ci init`)
  // fall back to the handler's line, then the parent's.
  if (usage.length === 0 && target.includes(' ')) usage = matches(target.split(' ')[1]);
  if (usage.length === 0 && target.includes(' ')) usage = matches(target.split(' ')[0]);
  return [...new Set(usage)].map((line) => line.trim());
}

export function showCommandHelp(target: string): boolean {
  const [parent, sub] = target.split(' ');
  const grouped = sub ? GROUPED_SUBCOMMANDS[parent] : undefined;
  if (grouped && !grouped.includes(sub)) {
    unknownNameError(parent === 'check' ? 'check target' : `${parent} command`, sub, grouped,
      `사용법: npx atomsystem help ${parent} <${grouped.join('|')}>`);
    return true;
  }
  const usage = commandUsageLines(target);
  if (usage.length === 0) return false;
  console.log(`\nUsage:\n${usage.map((line) => `  ${line}`).join('\n')}\n\nRun "npx atomsystem help --all" for every command.\n`);
  return true;
}

/**
 * Machine-readable help. Every other command accepts a uniform --json,
 * but the discovery entry point itself exited 2 (`help --json`,
 * `--help --json`) or printed plain text (`init --help --json`), so an
 * agent learning the command surface had to parse padded help text.
 * `help --json` prints the whole catalog (usage lines + the exact flag
 * spec validation enforces + grouped subcommands); `help <command>
 * --json` prints one entry. Unknown targets are one {ok:false,error}
 * object on stdout with exit 2, like the other --json reports.
 */
function commandHelpEntry(target: string) {
  const [parent, sub] = target.split(' ');
  const handler = sub && GROUPED_SUBCOMMANDS[parent]?.includes(sub) ? sub : parent;
  const flags = COMMAND_FLAGS[handler]
    ?? (parent === 'check' ? { bool: ['--json', '--slop'], eq: ['--cwd'], space: [] } : { bool: [], eq: [], space: [] });
  return {
    name: target,
    usage: commandUsageLines(target),
    flags,
    ...(GROUPED_SUBCOMMANDS[parent] && !sub ? { subcommands: GROUPED_SUBCOMMANDS[parent] } : {}),
  };
}

function cliVersion(): string {
  const pkgPath = path.join(PKG_ROOT, 'package.json');
  return fs.existsSync(pkgPath)
    ? JSON.parse(decodeAuthoredText(fs.readFileSync(pkgPath))).version
    : ATOM_VERSION;
}

export function showHelpJson(target?: string) {
  if (!target) {
    console.log(JSON.stringify({
      ok: true,
      name: 'atomsystem',
      version: cliVersion(),
      commands: KNOWN_COMMANDS.map((name) => commandHelpEntry(name)),
    }, null, 2));
    return;
  }
  const [parent, sub] = target.split(' ');
  const grouped = sub ? GROUPED_SUBCOMMANDS[parent] : undefined;
  if (!KNOWN_COMMANDS.includes(parent) || (grouped && !grouped.includes(sub))) {
    const bad = grouped && !grouped.includes(sub) ? sub : parent;
    const candidates = grouped && !grouped.includes(sub) ? grouped : KNOWN_COMMANDS;
    const near = nearestName(bad, candidates);
    console.log(JSON.stringify({
      ok: false,
      error: `Unknown command "${target}".${near ? ` Did you mean "${near}"?` : ''}`,
      ...(near ? { suggestion: near } : {}),
    }, null, 2));
    process.exitCode = 2;
    return;
  }
  console.log(JSON.stringify({ ok: true, ...commandHelpEntry(target) }, null, 2));
}

export function showVersion(json = false) {
  const version = cliVersion();
  if (json) console.log(JSON.stringify({ name: 'atomsystem', version }, null, 2));
  else console.log(`atomsystem v${version}`);
}
