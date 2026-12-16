import { execFileSync } from 'child_process';
import { readFileSync } from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

// Internal lifecycle hook, not a user command.
const INTERNAL = new Set(['postinstall']);

describe('cli help completeness', () => {
  it('every switch command appears in --help --all; default help is core-only', () => {
    const cli = readFileSync(path.join(process.cwd(), 'src/cli.ts'), 'utf-8');
    const switchStart = cli.indexOf('switch (command)');
    const cases = [...cli.slice(switchStart).matchAll(/case '([^']+)':/g)].map((m) => m[1]);
    expect(cases.length).toBeGreaterThan(15);

    const help = execFileSync('npx', ['tsx', 'src/cli.ts', '--help', '--all'], {
      cwd: process.cwd(),
      encoding: 'utf-8',
    });
    for (const command of cases) {
      if (INTERNAL.has(command)) continue;
      expect(help, `command "${command}" missing from --help --all`).toContain(command);
    }
    const core = execFileSync('npx', ['tsx', 'src/cli.ts', '--help'], {
      cwd: process.cwd(), encoding: 'utf-8',
    });
    for (const cmd of ['init', 'add', 'studio', 'plan', 'check']) expect(core).toContain(cmd);
    expect(core).not.toContain('tokens --cleanup');
    expect(core).toContain('help --all');
  });
});
