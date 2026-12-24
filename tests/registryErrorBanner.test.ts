import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

/**
 * A broken template in the project makes refreshManifest drop it and
 * failOnRegistryErrors flip the exit code to 1 — but recipe/add/
 * build:tokens still printed their ✅/✨ success banner (and recipe
 * pointed at `plan --code <broken template>` as the next step). A
 * designer reading the banner, or an agent scanning stdout, concluded
 * the flow succeeded while the template had vanished from the manifest.
 */
const cli = path.join(process.cwd(), 'src', 'cli.ts');
const dirs: string[] = [];
const run = (args: string[], cwd: string) =>
  runCli([cli, ...args], { cwd, encoding: 'utf-8', timeout: 60_000 });
const brokenProject = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-registry-banner-'));
  dirs.push(dir);
  const r = run(['init', '--yes', '--no-browser', '--no-tailwind', '--preset=none'], dir);
  expect(r.status, r.stdout + r.stderr).toBe(0);
  fs.writeFileSync(path.join(dir, 'templates', 'login.template.json'), '{"user":"edit"}\n');
  return dir;
};

afterEach(() => {
  while (dirs.length) fs.rmSync(dirs.pop()!, { recursive: true, force: true });
});

describe('registry errors must not hide behind a success banner', () => {
  it('recipe --apply warns instead of claiming completion', () => {
    const dir = brokenProject();
    const r = run(['recipe', 'login', '--apply'], dir);
    expect(r.status, r.stdout + r.stderr).toBe(1);
    expect(r.stdout).not.toContain('✅ 레시피 "login" 적용 완료');
    expect(r.stdout).toContain('검증 오류');
    expect(r.stdout).not.toContain('plan --code templates/login.template.json');
  }, 60_000);

  it('add warns instead of claiming success', () => {
    const dir = brokenProject();
    const r = run(['add', 'button'], dir);
    expect(r.status, r.stdout + r.stderr).toBe(1);
    expect(r.stdout).not.toContain('✅ Added button');
    expect(r.stdout).toContain('검증 오류');
  }, 60_000);

  it('build:tokens warns instead of claiming success', () => {
    const dir = brokenProject();
    const r = run(['build:tokens'], dir);
    expect(r.status, r.stdout + r.stderr).toBe(1);
    expect(r.stdout).not.toContain('✨ Successfully compiled');
    expect(r.stdout).toContain('검증 오류');
  }, 60_000);
});
