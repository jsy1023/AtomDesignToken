import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const cli = path.join(process.cwd(), 'src', 'cli.ts');
const run = (args: string[], cwd = process.cwd()) =>
  runCli([cli, ...args], { cwd, encoding: 'utf-8' });

describe('CLI error messages are actionable', () => {
  it('unknown add item suggests the closest name and exits 2', () => {
    const r = run(['add', 'buton']);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('Did you mean "button"?');
    expect(r.stderr).toContain('npx atomsystem add button');
  });

  it('add without a name exits 2 with an example', () => {
    const r = run(['add']);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('add button');
  });

  it('missing manifest suggests generating it first', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-err-'));
    const r = run(['tokens', '--audit'], dir);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('npx atomsystem manifest');
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('invalid bundle budget explains the expected form', () => {
    const r = run(['bundle', '--budget=abc']);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('--budget=50');
  });

  // A typo'd command used to print help and exit 0, so users, scripts,
  // and AI agents all read it as success.
  it('unknown command suggests the closest name and exits 2', () => {
    const r = run(['chek']);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('Unknown command "chek"');
    expect(r.stderr).toContain('Did you mean "check"?');
  });

  it('unknown command with --help still fails instead of showing help', () => {
    const r = run(['ad', '--help']);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('Did you mean "add"?');
  });

  it('help for an unknown command exits 2 with a suggestion', () => {
    const r = run(['help', 'manifes']);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('Did you mean "manifest"?');
  });

  it('plain help and --help still exit 0', () => {
    expect(run(['help']).status).toBe(0);
    expect(run(['--help']).status).toBe(0);
    expect(run(['help', 'check']).status).toBe(0);
  });

  it('unknown check/dev targets suggest the closest name', () => {
    const check = run(['check', 'manifes']);
    expect(check.status).toBe(2);
    expect(check.stderr).toContain('Did you mean "manifest"?');
    const dev = run(['dev', 'syn']);
    expect(dev.status).toBe(2);
    expect(dev.stderr).toContain('Did you mean "sync"?');
  });

  it('theme before init exits 2 instead of reporting success', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-err-'));
    const r = run(['theme', '--set=ocean-blue'], dir);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('atomsystem init');
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('unknown theme id exits 2 and lists available themes', () => {
    const r = run(['theme', '--set=ocean-blu']);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('Did you mean "ocean-blue"?');
    expect(r.stderr).toContain('theme --list');
  });

  // A typo'd flag used to be silently ignored with exit 0, so
  // `manifest --chek` wrote the manifest it was meant to check and
  // `init --no-tailwnd` initialized with the opposite styling choice.
  it('unknown flags exit 2 with a suggestion and run nothing', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-err-'));
    const manifest = run(['manifest', '--chek'], dir);
    expect(manifest.status).toBe(2);
    expect(manifest.stderr).toContain('Unknown flag "--chek"');
    expect(manifest.stderr).toContain('Did you mean "--check"?');
    expect(fs.existsSync(path.join(dir, 'atom.manifest.json'))).toBe(false);

    const init = run(['init', '--no-tailwnd', '--yes'], dir);
    expect(init.status).toBe(2);
    expect(init.stderr).toContain('Did you mean "--no-tailwind"?');
    expect(fs.readdirSync(dir)).toEqual([]);

    const add = run(['add', 'button', '--forc'], dir);
    expect(add.status).toBe(2);
    expect(add.stderr).toContain('Did you mean "--force"?');
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('unknown flags are caught through check/dev grouping too', () => {
    expect(run(['check', '--bogus']).status).toBe(2);
    expect(run(['check', 'manifest', '--bogus']).status).toBe(2);
    expect(run(['dev', 'list', '--bogus']).status).toBe(2);
    expect(run(['list', '--bogus']).stderr).toContain('Known flags: --json');
  });

  it('a value flag without = explains the attached form', () => {
    const r = run(['studio', '--port', '4001']);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('--port=<value>');
  });

  // Excess positional arguments used to be silently ignored with exit 0:
  // `init mobile --yes` initialized without the mobile preset, `skill bogus`
  // installed the skill anyway, and `list button` / `sync extra` looked
  // successful while doing something other than what was typed.
  it('unexpected positional arguments exit 2 and run nothing', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-err-'));
    const init = run(['init', 'mobile', '--yes'], dir);
    expect(init.status).toBe(2);
    expect(init.stderr).toContain('Unexpected argument "mobile" for "init"');
    expect(init.stderr).toContain('--preset=mobile');
    expect(fs.readdirSync(dir)).toEqual([]);

    const skill = run(['skill', 'bogus'], dir);
    expect(skill.status).toBe(2);
    expect(skill.stderr).toContain('Unknown skill command "bogus"');
    expect(fs.readdirSync(dir)).toEqual([]);

    for (const argv of [
      ['list', 'button'],
      ['sync', 'extra'],
      ['manifest', 'extra', '--check'],
      ['version', 'extra'],
      ['-v', 'extra'],
      ['-h', 'init'],
      ['help', 'init', 'extra'],
      ['submit', 'a.json', 'b.json'],
      ['theme', 'ocean-blue', 'extra'],
      ['theme', '--set=ocean-blue', 'extra'],
      ['plan', '--check', 'a.json', 'b.json'],
      ['check', 'manifest', 'extra'],
      ['dev', 'sync', 'extra'],
      ['dev', 'skill', 'bogus'],
    ]) {
      const r = run(argv, dir);
      expect(r.status, argv.join(' ')).toBe(2);
      expect(r.stderr, argv.join(' ')).toMatch(/Unexpected argument|Unknown skill command/);
    }
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('legitimate positional arguments still work', () => {
    expect(run(['help', 'check', 'manifest']).status).toBe(0);
    expect(run(['-h', '--all']).status).toBe(0);
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-err-'));
    expect(run(['skill', 'install'], dir).status).toBe(0);
    // refactor target directories are real positionals, not excess.
    fs.mkdirSync(path.join(dir, 'components'));
    fs.writeFileSync(path.join(dir, 'components', 'a.tsx'), 'export const c = 1;\n');
    // Plain refactor is the suggest dry run and needs loadable tokens.
    fs.mkdirSync(path.join(dir, 'tokens'));
    fs.copyFileSync(
      path.join(process.cwd(), 'tokens', 'tokens.json'),
      path.join(dir, 'tokens', 'tokens.json'),
    );
    expect(run(['refactor', 'components'], dir).status).toBe(0);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('known flags still work, including space-separated values', () => {
    expect(run(['schema', '--prompt']).status).toBe(0);
    expect(run(['list']).status).toBe(0);
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-err-'));
    const init = run(['init', '--yes', '--no-browser', '--preset', 'minimal'], dir);
    expect(init.status).toBe(0);
    expect(fs.existsSync(path.join(dir, 'atom.manifest.json'))).toBe(true);
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
