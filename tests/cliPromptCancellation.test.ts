import path from 'path';
import { describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';
import { isPromptCancellation } from '../src/commands/context';

const cli = path.join(process.cwd(), 'src', 'cli.ts');

// General inspection (2026-12-20): `theme --cli` was the only prompt
// without the isTTY guard init has, so in an agent/CI shell (stdin not a
// TTY) it rendered the picker and died with a raw ExitPromptError stack.
// Ctrl+C at any prompt (init included) crashed the same way. Non-TTY
// must fail before prompting with the non-interactive alternative, and
// a cancelled prompt must exit cleanly with nothing written.
describe('CLI interactive prompt guard', () => {
  it('theme --cli without a TTY refuses before prompting and names --set', () => {
    const r = runCli([cli, 'theme', '--cli'], {
      cwd: process.cwd(), encoding: 'utf-8', timeout: 20000, input: '',
    });
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('--set=');
    expect(r.stderr).toContain('--list');
    expect(r.stderr).not.toContain('ExitPromptError');
    expect(r.stdout).not.toContain('Select a theme');
  });

  it('recognizes inquirer prompt cancellation, not other errors', () => {
    const cancelled = new Error('User force closed the prompt with 0 null');
    cancelled.name = 'ExitPromptError';
    expect(isPromptCancellation(cancelled)).toBe(true);
    expect(isPromptCancellation(new Error('boom'))).toBe(false);
    expect(isPromptCancellation(null)).toBe(false);
    expect(isPromptCancellation('ExitPromptError')).toBe(false);
  });
});
