import path from 'path';
import { describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const cli = path.join(process.cwd(), 'src', 'cli.ts');
const run = (args: string[]) => runCli([cli, ...args], { encoding: 'utf-8' });

// `schema --prompt` printed a prompt for the literal placeholder
// "요청한 신규 UI 컴포넌트" and there was no way to name the component:
// `schema --prompt "별점 칩"` exited 2 as an unexpected argument, even
// though buildAiComponentSubmissionPrompt takes the request (the studio
// modal passes the user's text). The copied prompt therefore asked the
// AI to design a placeholder instead of the requested component.
describe('schema --prompt component request', () => {
  it('puts the positional request into the printed prompt', () => {
    const r = run(['schema', '--prompt', '별점', '칩']);
    expect(r.status).toBe(0);
    expect(r.stdout).toContain('"별점 칩" 컴포넌트');
    expect(r.stdout).not.toContain('요청한 신규 UI 컴포넌트');
  });

  it('accepts --prompt=<request> and the dev alias', () => {
    const eq = run(['schema', '--prompt=rating chip']);
    expect(eq.status).toBe(0);
    expect(eq.stdout).toContain('"rating chip" 컴포넌트');

    const dev = run(['dev', 'schema', '--prompt', '별점 칩']);
    expect(dev.status).toBe(0);
    expect(dev.stdout).toContain('"별점 칩" 컴포넌트');
  });

  it('keeps the placeholder prompt when no request is given', () => {
    const r = run(['schema', '--prompt']);
    expect(r.status).toBe(0);
    expect(r.stdout).toContain('요청한 신규 UI 컴포넌트');
  });

  it('rejects a request without --prompt instead of ignoring it', () => {
    const r = run(['schema', '별점 칩']);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('--prompt');
  });

  it('rejects --prompt=<request> plus positional words as ambiguous', () => {
    const r = run(['schema', '--prompt=별점 칩', '추가']);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('--prompt');
  });

  it('rejects an empty --prompt= value', () => {
    const r = run(['schema', '--prompt=']);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('--prompt');
  });

  it('plain schema still prints only the JSON template', () => {
    const r = run(['schema']);
    expect(r.status).toBe(0);
    expect(JSON.parse(r.stdout).id).toBe('rating-chip');
  });
});
