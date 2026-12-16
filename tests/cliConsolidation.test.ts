import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const run = (...argv: string[]) =>
  execFileSync('npx', ['tsx', 'src/cli.ts', ...argv], { cwd: process.cwd(), encoding: 'utf-8' });

describe('cli consolidation', () => {
  it('default help shows only core commands; --all shows advanced grouped', () => {
    const core = run('--help');
    for (const cmd of ['init', 'add', 'studio', 'plan', 'check']) expect(core).toContain(cmd);
    expect(core).not.toContain('feedback --report');
    const all = run('--help', '--all');
    expect(all).toContain('check manifest|instructions|tokens|bundle|release|feedback');
    expect(all).toContain('dev sync|schema|submit');
    expect(all).toContain('tokens --cleanup');
  }, 60000);

  it('check gate passes in this repo; grouped + legacy aliases both work', () => {
    expect(run('check')).toContain('check 통과');
    expect(run('check', 'manifest')).toContain('in sync');
    expect(run('manifest', '--check')).toContain('in sync');
    expect(run('dev', 'list')).toContain('button');
    expect(run('list')).toContain('button');
  }, 120000);
});
