import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const REPO = path.resolve(__dirname, '..');
const run = (argv: string[]) =>
  runCli(['src/cli.ts', ...argv], { cwd: REPO, encoding: 'utf-8', timeout: 60_000 });

// Pattern audit (2026-12-22): every read-only report command accepts
// --json (recipe, doctor, bundle, tokens, plan, analyze, check slop,
// release, feedback, ci init) except the three catalog listings an
// agent/CI reaches for first: `list`, `version`, and `theme --list`
// rejected --json as an unknown flag (exit 2), forcing callers to parse
// padded columns, a star marker, and the `atomsystem vX.Y.Z` line.
describe('catalog listings accept --json', () => {
  it('list --json emits parseable components and blocks', () => {
    const r = run(['list', '--json']);
    expect(r.status).toBe(0);
    const parsed = JSON.parse(r.stdout);
    expect(parsed.components).toContain('button');
    expect(parsed.components.length).toBeGreaterThan(40);
    expect([...parsed.components].sort()).toEqual(parsed.components);
    const blockIds = parsed.blocks.map((b: { id: string }) => b.id);
    expect(blockIds).toContain('pricing-table');
    for (const block of parsed.blocks) {
      expect(block.description.length).toBeGreaterThan(0);
    }
  }, 60_000);

  it('dev list --json emits the same JSON', () => {
    const r = run(['dev', 'list', '--json']);
    expect(r.status).toBe(0);
    expect(JSON.parse(r.stdout).components).toContain('button');
  }, 60_000);

  it('version --json and -v --json emit name and version', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(REPO, 'package.json'), 'utf-8'));
    for (const argv of [['version', '--json'], ['-v', '--json'], ['--version', '--json']]) {
      const r = run(argv);
      expect(r.status, argv.join(' ')).toBe(0);
      expect(JSON.parse(r.stdout)).toEqual({ name: 'atomsystem', version: pkg.version });
    }
  }, 60_000);

  it('theme --list --json emits themes with the active one marked', () => {
    const r = run(['theme', '--list', '--json']);
    expect(r.status).toBe(0);
    const parsed = JSON.parse(r.stdout);
    expect(parsed.themes.length).toBeGreaterThan(0);
    const active = parsed.themes.filter((t: { active: boolean }) => t.active);
    expect(active).toHaveLength(1);
    expect(active[0].id).toBe(parsed.activeThemeId);
    for (const theme of parsed.themes) {
      expect(theme.name.length).toBeGreaterThan(0);
      expect(['light', 'dark']).toContain(theme.mode);
    }
  }, 60_000);

  it('theme --json without --list is rejected instead of ignored', () => {
    const r = run(['theme', '--json']);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('--json');
  }, 60_000);

  it('plain list/version/theme --list output is unchanged', () => {
    expect(run(['list']).stdout).toContain('Available UI Components');
    expect(run(['version']).stdout).toMatch(/^atomsystem v\d+\.\d+\.\d+\n$/);
    expect(run(['theme', '--list']).stdout).toContain('Available AtomSystem Themes');
  }, 60_000);
});

// Pattern audit (2026-12-22, follow-up): the CI gate itself was the
// remaining read-only report without --json. `check`, `manifest
// --check`, and `instructions --check` rejected --json as unknown
// (exit 2), so an agent/CI fixing drift had to parse human lines to
// learn which paths changed or which guide file is stale.
describe('sync gate commands accept --json', () => {
  it('manifest --check --json and check manifest --json emit drift fields', () => {
    for (const argv of [['manifest', '--check', '--json'], ['check', 'manifest', '--json']]) {
      const r = run(argv);
      expect(r.status, argv.join(' ')).toBe(0);
      const parsed = JSON.parse(r.stdout);
      expect(parsed.ok).toBe(true);
      expect(parsed.manifestExists).toBe(true);
      expect(parsed.changedPaths).toEqual([]);
      expect(parsed.missingPaths).toEqual([]);
      expect(parsed.templateErrors).toEqual([]);
      expect(parsed.specErrors).toEqual([]);
    }
  }, 60_000);

  it('instructions --check --json and check instructions --json emit per-file results', () => {
    for (const argv of [['instructions', '--check', '--json'], ['check', 'instructions', '--json']]) {
      const r = run(argv);
      expect(r.status, argv.join(' ')).toBe(0);
      const parsed = JSON.parse(r.stdout);
      expect(parsed.ok).toBe(true);
      expect(parsed.targets.length).toBeGreaterThan(0);
      for (const t of parsed.targets) {
        expect(t.file.length).toBeGreaterThan(0);
        expect(t.ok).toBe(true);
      }
    }
  }, 60_000);

  it('check --json emits one object covering manifest and instructions', () => {
    const r = run(['check', '--json']);
    expect(r.status).toBe(0);
    const parsed = JSON.parse(r.stdout);
    expect(parsed.ok).toBe(true);
    expect(parsed.manifest.ok).toBe(true);
    expect(parsed.instructions.ok).toBe(true);
    expect(parsed.instructions.targets.length).toBeGreaterThan(0);
  }, 60_000);

  it('instructions --json without --write/--check is rejected instead of ignored', () => {
    const r = run(['instructions', '--json']);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('--json');
  }, 60_000);

  it('drift still exits 1 with parseable JSON naming the missing manifest', () => {
    // Outside the repo: a temp dir inside it is a subdirectory of an
    // initialized project, so root discovery (correctly) checks the
    // repo's own manifest instead of reporting this dir's missing one.
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-check-json-'));
    try {
      const r = runCli([path.join(REPO, 'src/cli.ts'), 'manifest', '--check', '--json'], { cwd: dir, encoding: 'utf-8', timeout: 60_000 });
      expect(r.status).toBe(1);
      const parsed = JSON.parse(r.stdout);
      expect(parsed.ok).toBe(false);
      expect(parsed.manifestExists).toBe(false);
      expect(parsed.missingPaths).toContain('atom.manifest.json');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }, 60_000);
});

// Pattern audit (2026-12-22, follow-up): refactor was the last gate
// without --json. `refactor --check` is the CI hardcoding gate the
// ci-init workflow runs, yet an agent fixing its failures had to parse
// the emoji summary and the 15-match preview (matches past 15 were
// hidden entirely) to learn which file/line/original to change.
describe('refactor accepts --json in every mode', () => {
  const setup = (content: string, withTokens = false) => {
    const dir = fs.mkdtempSync(path.join(REPO, '.tmp-refactor-json-'));
    fs.mkdirSync(path.join(dir, 'app'));
    if (withTokens) {
      fs.mkdirSync(path.join(dir, 'tokens'));
      fs.copyFileSync(path.join(REPO, 'tokens', 'tokens.json'), path.join(dir, 'tokens', 'tokens.json'));
    }
    const file = path.join(dir, 'app', 'page.tsx');
    fs.writeFileSync(file, content);
    return { dir, file };
  };
  const runIn = (argv: string[], cwd: string) =>
    runCli([path.join(REPO, 'src/cli.ts'), ...argv], { cwd, encoding: 'utf-8', timeout: 60_000 });

  it('check --json exits 1 with every match named', () => {
    const { dir } = setup('export const s = { color: "#3182f6" };\n');
    try {
      const r = runIn(['refactor', 'app', '--check', '--json'], dir);
      expect(r.status).toBe(1);
      const parsed = JSON.parse(r.stdout);
      expect(parsed.ok).toBe(false);
      expect(parsed.mode).toBe('check');
      expect(parsed.targets).toEqual(['app']);
      expect(parsed.scannedFiles).toBe(1);
      expect(parsed.totalMatches).toBe(parsed.matches.length);
      expect(parsed.matches[0].file).toBe(path.join('app', 'page.tsx'));
      expect(parsed.matches[0].line).toBe(1);
      expect(parsed.matches[0].original).toContain('#3182f6');
      expect(parsed.errors).toEqual([]);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }, 60_000);

  it('check --json on a clean tree exits 0 with no matches (also via dev)', () => {
    const { dir } = setup('export const s = { color: "var(--accent-primary)" };\n');
    try {
      for (const argv of [['refactor', 'app', '--check', '--json'], ['dev', 'refactor', 'app', '--check', '--json']]) {
        const r = runIn(argv, dir);
        expect(r.status, argv.join(' ')).toBe(0);
        const parsed = JSON.parse(r.stdout);
        expect(parsed.ok).toBe(true);
        expect(parsed.totalMatches).toBe(0);
        expect(parsed.matches).toEqual([]);
      }
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }, 60_000);

  it('dry run --json reports suggest/raw-html matches without touching the file', () => {
    const original = 'export default function P(){return <div style={{color:"#2563eb"}}><button>hi</button></div>}\n';
    const { dir, file } = setup(original, true);
    try {
      const r = runIn(['refactor', 'app', '--json'], dir);
      expect(r.status).toBe(0);
      const parsed = JSON.parse(r.stdout);
      expect(parsed.ok).toBe(true);
      expect(parsed.mode).toBe('dry-run');
      expect(parsed.matches.some((m: { type: string }) => m.type === 'raw-html')).toBe(true);
      expect(fs.readFileSync(file, 'utf-8')).toBe(original);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }, 60_000);

  it('fix --json reports fixedFiles and rewrites the file', () => {
    const { dir, file } = setup('export const s = { color: "#3182f6" };\n', true);
    try {
      const r = runIn(['refactor', 'app', '--fix', '--json'], dir);
      expect(r.status).toBe(0);
      const parsed = JSON.parse(r.stdout);
      expect(parsed.ok).toBe(true);
      expect(parsed.mode).toBe('fix');
      expect(parsed.fixedFiles).toBe(1);
      expect(fs.readFileSync(file, 'utf-8')).not.toContain('#3182f6');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }, 60_000);

  it('a refused run still emits parseable JSON with the error, exit 2', () => {
    const { dir } = setup('export const s = 1;\n');
    try {
      const r = runIn(['refactor', 'srcc', '--check', '--json'], dir);
      expect(r.status).toBe(2);
      const parsed = JSON.parse(r.stdout);
      expect(parsed.ok).toBe(false);
      expect(parsed.error).toContain('srcc');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }, 60_000);

  it('plain refactor output is unchanged', () => {
    const { dir } = setup('export const s = { color: "#3182f6" };\n');
    try {
      const r = runIn(['refactor', 'app', '--check'], dir);
      expect(r.status).toBe(1);
      expect(r.stdout).toContain('Refactor Summary');
      expect(r.stdout).toContain('Hardcoding Patterns Found:');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }, 60_000);
});
