import path from 'path';
import { describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const cli = path.join(process.cwd(), 'src', 'cli.ts');
const run = (args: string[]) =>
  runCli([cli, ...args], { cwd: process.cwd(), encoding: 'utf-8', timeout: 20000 });

// Pattern audit (2026-12-19): the `--help` short-circuit in cli.ts ran
// before any flag/positional validation, so help laundered invalid
// arguments into exit 0: `init bogus --help`, `doctor extra --help`,
// `init --bogus --help`, and even the conflicting `plan --check --fix
// x.json --help` printed usage and dropped the bad argument silently,
// while the same arguments without --help exit 2. Help must validate
// the remaining arguments exactly like execution would.
describe('CLI --help does not launder invalid arguments', () => {
  it('rejects invalid arguments even when --help is present', () => {
    for (const argv of [
      ['init', 'bogus', '--help'],
      ['doctor', 'extra', '-h'],
      ['init', '--bogus', '--help'],
      ['plan', '--check', '--fix', 'x.json', '--help'],
      ['check', 'manifest', 'extra', '--help'],
      ['version', 'extra', '--help'],
    ]) {
      const r = run(argv);
      expect(r.status, argv.join(' ')).toBe(2);
      expect(r.stderr, argv.join(' ')).toContain('❌');
    }
  });

  it('valid arguments with --help still show usage', () => {
    for (const argv of [
      ['init', '--preset=mobile', '--help'],
      ['plan', '--check', 'x.json', '--help'],
      ['add', 'button', '--help'],
      ['theme', 'ocean-blue', '--help'],
    ]) {
      const r = run(argv);
      expect(r.status, argv.join(' ')).toBe(0);
      expect(r.stdout, argv.join(' ')).toContain('Usage:');
    }
  });
});
