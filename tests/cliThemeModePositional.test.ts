import path from 'path';
import { describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const cli = path.join(process.cwd(), 'src', 'cli.ts');
const run = (args: string[]) =>
  runCli([cli, ...args], { cwd: process.cwd(), encoding: 'utf-8', timeout: 20000 });

// Pattern audit (2026-12-19): mode-only flags are rejected without their
// mode, but a theme id positional combined with a mode flag was still
// silently dropped. `theme bogus-id --list` listed themes with exit 0
// (the bogus id never checked), and `theme ocean-blue --cli` applied the
// theme immediately instead of opening the interactive picker --cli asks
// for. The handler checks --list first and directId before --cli, so the
// validator must reject the combination before anything runs.
describe('CLI theme id with --list/--cli is rejected', () => {
  it('rejects a theme id positional with --list or --cli', () => {
    for (const argv of [
      ['theme', 'bogus-id', '--list'],
      ['theme', 'ocean-blue', '--list'],
      ['theme', 'ocean-blue', '--cli'],
    ]) {
      const r = run(argv);
      expect(r.status, argv.join(' ')).toBe(2);
      expect(r.stderr, argv.join(' ')).toContain(argv[1]);
    }
  });

  it('theme --list without an id still works', () => {
    expect(run(['theme', '--list']).status).toBe(0);
  });
});
