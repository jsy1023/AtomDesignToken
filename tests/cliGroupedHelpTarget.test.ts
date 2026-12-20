import path from 'path';
import { describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const cli = path.join(process.cwd(), 'src', 'cli.ts');
const run = (args: string[]) =>
  runCli([cli, ...args], { cwd: process.cwd(), encoding: 'utf-8', timeout: 20000 });

// Pattern audit (2026-12-19): grouped commands reject an unknown
// subcommand when run (`check bogus`, `dev bogus` exit 2), but asking for
// help silently dropped it: `help check bogus` and `check bogus --help`
// printed the parent usage with exit 0, so a typo'd subcommand looked
// like a real one to users, scripts, and AI agents. showCommandHelp fell
// back from "check bogus" to the "check" lines without checking the
// subcommand against the grouped registry.
describe('CLI grouped help target is validated', () => {
  it('rejects an unknown grouped subcommand in help', () => {
    for (const argv of [
      ['help', 'check', 'bogus'],
      ['check', 'bogus', '--help'],
      ['help', 'dev', 'bogus'],
      ['dev', 'bogus', '--help'],
      ['help', 'ci', 'bogus'],
      ['ci', 'bogus', '--help'],
      ['help', 'skill', 'bogus'],
      ['skill', 'bogus', '--help'],
    ]) {
      const r = run(argv);
      expect(r.status, argv.join(' ')).toBe(2);
      expect(r.stderr, argv.join(' ')).toContain('bogus');
    }
  });

  it('suggests the closest real subcommand', () => {
    const r = run(['help', 'check', 'tokns']);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('Did you mean "tokens"?');
  });

  it('valid grouped subcommand help still works', () => {
    for (const argv of [
      ['help', 'check', 'tokens'],
      ['check', 'tokens', '--help'],
      ['help', 'dev', 'sync'],
      ['help', 'ci', 'init'],
      ['help', 'skill', 'install'],
      ['help', 'check'],
    ]) {
      const r = run(argv);
      expect(r.status, argv.join(' ')).toBe(0);
      expect(r.stdout, argv.join(' ')).toContain('Usage:');
    }
  });
});
