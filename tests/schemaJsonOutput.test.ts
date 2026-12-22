import path from 'path';
import { describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const cli = path.join(process.cwd(), 'src', 'cli.ts');
const run = (args: string[]) => runCli([cli, ...args], { encoding: 'utf-8' });

// Pattern audit (2026-12-22): every other read/write command accepts a
// uniform --json, but `schema --json` and `schema --prompt <request>
// --json` exited 2 as an unknown flag. An agent that appends --json
// uniformly (or wants the prompt plus the request it was built for in
// one parseable object) had to special-case schema.
describe('schema --json machine-readable output', () => {
  it('schema --json prints the same bare JSON template as plain schema', () => {
    const plain = run(['schema']);
    const r = run(['schema', '--json']);
    expect(r.status).toBe(0);
    expect(JSON.parse(r.stdout)).toEqual(JSON.parse(plain.stdout));
    expect(JSON.parse(r.stdout).id).toBe('rating-chip');
  });

  it('schema --prompt <request> --json prints one {ok, request, prompt} object', () => {
    const r = run(['schema', '--prompt', '별점', '칩', '--json']);
    expect(r.status).toBe(0);
    const out = JSON.parse(r.stdout);
    expect(out.ok).toBe(true);
    expect(out.request).toBe('별점 칩');
    expect(out.prompt).toContain('"별점 칩" 컴포넌트');
    expect(out.prompt).not.toContain('요청한 신규 UI 컴포넌트');
  });

  it('schema --prompt=<request> --json and the dev alias work', () => {
    const eq = run(['schema', '--prompt=rating chip', '--json']);
    expect(eq.status).toBe(0);
    const eqOut = JSON.parse(eq.stdout);
    expect(eqOut.request).toBe('rating chip');
    expect(eqOut.prompt).toContain('"rating chip" 컴포넌트');

    const dev = run(['dev', 'schema', '--prompt', '별점 칩', '--json']);
    expect(dev.status).toBe(0);
    expect(JSON.parse(dev.stdout).request).toBe('별점 칩');
  });

  it('schema --prompt --json without a request keeps the placeholder', () => {
    const r = run(['schema', '--prompt', '--json']);
    expect(r.status).toBe(0);
    const out = JSON.parse(r.stdout);
    expect(out.ok).toBe(true);
    expect(out.request).toBe('요청한 신규 UI 컴포넌트');
    expect(out.prompt).toContain('요청한 신규 UI 컴포넌트');
  });

  it('plain --prompt output is unchanged (bare prompt text)', () => {
    const r = run(['schema', '--prompt', '별점 칩']);
    expect(r.status).toBe(0);
    expect(r.stdout).toContain('"별점 칩" 컴포넌트');
    expect(() => JSON.parse(r.stdout)).toThrow();
  });
});
