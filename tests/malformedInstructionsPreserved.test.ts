import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

/**
 * A guide whose generated-block END marker was lost (merge conflict, manual
 * edit) has hand-written sections after the BEGIN marker. Automatic refresh
 * paths already refuse to touch such files because repair deletes through
 * EOF; only an explicit `instructions --write` may do that. Re-running init
 * or skill install used to bypass that guard and silently truncate the
 * hand-written tail while reporting the file as "kept".
 */
const cli = path.join(process.cwd(), 'src', 'cli.ts');
const run = (args: string[], cwd: string) => runCli([cli, ...args], { cwd, encoding: 'utf-8' });

const dirs: string[] = [];
afterEach(() => {
  while (dirs.length) fs.rmSync(dirs.pop()!, { recursive: true, force: true });
});

function initializedProjectWithDamagedGuide(): { dir: string; damaged: string } {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-malformed-guide-'));
  dirs.push(dir);
  const init = run(['init', '--no-browser', '--no-tailwind', '--preset=minimal'], dir);
  expect(init.status, init.stdout + init.stderr).toBe(0);
  const agents = path.join(dir, 'AGENTS.md');
  const damaged =
    fs.readFileSync(agents, 'utf-8').replace('<!-- END atomsystem:generated -->', '') +
    '\n## 내 프로젝트 규칙\nUSER-NOTE-AFTER\n';
  fs.writeFileSync(agents, damaged);
  return { dir, damaged };
}

describe('damaged instruction markers survive automatic commands', () => {
  it('re-running init keeps the hand-written tail and names the explicit repair', () => {
    const { dir, damaged } = initializedProjectWithDamagedGuide();
    const r = run(['init', '--no-browser', '--no-tailwind', '--preset=minimal'], dir);
    expect(fs.readFileSync(path.join(dir, 'AGENTS.md'), 'utf-8')).toBe(damaged);
    expect(r.stdout + r.stderr).toContain('instructions --target=agents --write');
  });

  it('skill install keeps the hand-written tail and names the explicit repair', () => {
    const { dir, damaged } = initializedProjectWithDamagedGuide();
    const r = run(['skill', 'install'], dir);
    expect(fs.readFileSync(path.join(dir, 'AGENTS.md'), 'utf-8')).toBe(damaged);
    expect(r.stdout + r.stderr).toContain('instructions --target=agents --write');
  });
});
