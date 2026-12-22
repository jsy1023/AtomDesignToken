import path from 'path';
import { describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const cli = path.join(process.cwd(), 'src', 'cli.ts');
const run = (args: string[]) => runCli([cli, ...args], { encoding: 'utf-8' });

// Pattern audit (2026-12-22): every other command accepts a uniform
// --json, but the discovery entry point itself did not: `help --json`
// and `--help --json` exited 2 as an unknown flag, and
// `init --help --json` printed plain text. An agent that appends
// --json uniformly to learn the command surface had to parse the
// padded help text instead.
describe('help --json machine-readable output', () => {
  it('help --json prints one catalog object covering every command', () => {
    const r = run(['help', '--json']);
    expect(r.status).toBe(0);
    const out = JSON.parse(r.stdout);
    expect(out.ok).toBe(true);
    expect(out.name).toBe('atomsystem');
    expect(typeof out.version).toBe('string');
    const names = out.commands.map((c: any) => c.name);
    for (const cmd of ['init', 'add', 'plan', 'check', 'dev', 'help', 'version']) {
      expect(names).toContain(cmd);
    }
    const init = out.commands.find((c: any) => c.name === 'init');
    expect(init.flags.bool).toContain('--json');
    expect(init.flags.eq).toContain('--preset');
    expect(init.usage.join('\n')).toContain('init');
    const check = out.commands.find((c: any) => c.name === 'check');
    expect(check.subcommands).toContain('slop');
  });

  it('--help --json and -h --json print the same catalog', () => {
    for (const flag of ['--help', '-h']) {
      const r = run([flag, '--json']);
      expect(r.status).toBe(0);
      const out = JSON.parse(r.stdout);
      expect(out.ok).toBe(true);
      expect(out.commands.length).toBeGreaterThan(15);
    }
  });

  it('help <command> --json prints that command only', () => {
    const r = run(['help', 'init', '--json']);
    expect(r.status).toBe(0);
    const out = JSON.parse(r.stdout);
    expect(out.ok).toBe(true);
    expect(out.name).toBe('init');
    expect(out.flags.bool).toContain('--json');
    expect(out.usage.join('\n')).toContain('init');
  });

  it('help <group> <sub> --json resolves the grouped handler flags', () => {
    const r = run(['help', 'check', 'slop', '--json']);
    expect(r.status).toBe(0);
    const out = JSON.parse(r.stdout);
    expect(out.ok).toBe(true);
    expect(out.name).toBe('check slop');
    expect(out.flags.bool).toContain('--json');
  });

  it('<command> --help --json prints JSON, even without a --json mode', () => {
    const init = run(['init', '--help', '--json']);
    expect(init.status).toBe(0);
    expect(JSON.parse(init.stdout).name).toBe('init');

    // studio has no --json execution mode; here --json belongs to help.
    const studio = run(['studio', '--help', '--json']);
    expect(studio.status).toBe(0);
    expect(JSON.parse(studio.stdout).name).toBe('studio');
  });

  it('unknown help target with --json is one {ok:false} object, exit 2', () => {
    const r = run(['help', 'bogus', '--json']);
    expect(r.status).toBe(2);
    const out = JSON.parse(r.stdout);
    expect(out.ok).toBe(false);
    expect(out.error).toContain('bogus');
  });

  it('plain help output is unchanged', () => {
    const r = run(['help']);
    expect(r.status).toBe(0);
    expect(r.stdout).toContain('Core commands:');
    expect(() => JSON.parse(r.stdout)).toThrow();
  });
});
