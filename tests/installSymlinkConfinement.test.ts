import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const cli = path.join(process.cwd(), 'src', 'cli.ts');
const tmp = (prefix: string) => fs.mkdtempSync(path.join(os.tmpdir(), prefix));

// Pattern audit (2026-12-28): regenerating writers, studio install and
// MCP install/doctor refuse destinations resolving through a symlink to
// outside the project, but the CLI install writers did not. A cloned
// project can commit components/ui/Button.tsx -> ~/notes.txt; running
// `add button --force` then overwrote that outside file and exited 0.
// Same class: add through a symlinked components/ui directory, recipe
// --apply --force, init --force, skill install's guide upsert, doctor
// --fix regeneration, and ci init through a symlinked .github.
// Keep-existing installs write nothing to the kept file, so a shared
// symlinked component without --force stays kept (CLI policy).
function project() {
  const dir = tmp('atom-install-project-');
  const outside = tmp('atom-install-outside-');
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  fs.copyFileSync(
    path.resolve(process.cwd(), 'tokens', 'tokens.json'),
    path.join(dir, 'tokens', 'tokens.json'),
  );
  const outsideFile = path.join(outside, 'shared.txt');
  fs.writeFileSync(outsideFile, 'SENTINEL\n');
  return { dir, outside, outsideFile };
}

function linkOutside(dir: string, rel: string, outsideFile: string) {
  const dest = path.join(dir, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.symlinkSync(outsideFile, dest);
}

function cleanup(...dirs: string[]) {
  dirs.forEach((dir) => fs.rmSync(dir, { recursive: true, force: true }));
}

const run = (args: string[], cwd: string) =>
  runCli([cli, ...args], { cwd, encoding: 'utf-8', timeout: 30000 });

describe('CLI install writers do not follow symlinks out of the project', () => {
  it('add --force refuses a component file linked outside', () => {
    const { dir, outside, outsideFile } = project();
    linkOutside(dir, 'components/ui/Button.tsx', outsideFile);
    const r = run(['add', 'button', '--force'], dir);
    expect(r.status).toBe(2);
    expect(fs.readFileSync(outsideFile, 'utf-8')).toBe('SENTINEL\n');
    expect(r.stdout + r.stderr).toContain('outside the project');
    cleanup(dir, outside);
  });

  it('add without --force keeps a shared symlinked component untouched', () => {
    const { dir, outside, outsideFile } = project();
    fs.writeFileSync(outsideFile, 'export const Button = () => null;\n');
    linkOutside(dir, 'components/ui/Button.tsx', outsideFile);
    const r = run(['add', 'button'], dir);
    expect(r.status).toBe(0);
    expect(fs.readFileSync(outsideFile, 'utf-8')).toBe('export const Button = () => null;\n');
    cleanup(dir, outside);
  });

  it('add refuses a symlinked components/ui directory pointing outside', () => {
    const { dir, outside } = project();
    fs.mkdirSync(path.join(dir, 'components'), { recursive: true });
    fs.symlinkSync(outside, path.join(dir, 'components', 'ui'));
    const r = run(['add', 'button'], dir);
    expect(r.status).toBe(2);
    expect(fs.existsSync(path.join(outside, 'Button.tsx'))).toBe(false);
    cleanup(dir, outside);
  });

  it('recipe --apply --force refuses a component file linked outside', () => {
    const { dir, outside, outsideFile } = project();
    expect(run(['manifest'], dir).status).toBe(0);
    linkOutside(dir, 'components/ui/Button.tsx', outsideFile);
    const r = run(['recipe', 'login', '--apply', '--force'], dir);
    expect(r.status).toBe(2);
    expect(fs.readFileSync(outsideFile, 'utf-8')).toBe('SENTINEL\n');
    cleanup(dir, outside);
  });

  it('init --force refuses a spec file linked outside, writing nothing', () => {
    const { dir, outside, outsideFile } = project();
    linkOutside(dir, 'atom.design.md', outsideFile);
    const r = run(['init', '--preset=none', '--force', '--json'], dir);
    expect(r.status).toBe(2);
    expect(fs.readFileSync(outsideFile, 'utf-8')).toBe('SENTINEL\n');
    expect(fs.existsSync(path.join(dir, 'AGENTS.md'))).toBe(false);
    cleanup(dir, outside);
  });

  it('skill install refuses a guide linked outside', () => {
    const { dir, outside, outsideFile } = project();
    expect(run(['manifest'], dir).status).toBe(0);
    linkOutside(dir, 'AGENTS.md', outsideFile);
    const r = run(['skill', 'install'], dir);
    expect(r.status).toBe(2);
    expect(fs.readFileSync(outsideFile, 'utf-8')).toBe('SENTINEL\n');
    cleanup(dir, outside);
  });

  it('doctor --fix refuses a guide linked outside, writing nothing', () => {
    const { dir, outside, outsideFile } = project();
    linkOutside(dir, 'AGENTS.md', outsideFile);
    const r = run(['doctor', '--fix'], dir);
    expect(r.status).toBe(2);
    expect(fs.readFileSync(outsideFile, 'utf-8')).toBe('SENTINEL\n');
    expect(fs.existsSync(path.join(dir, 'tsconfig.json'))).toBe(false);
    cleanup(dir, outside);
  });

  it('ci init refuses a symlinked .github directory pointing outside', () => {
    const { dir, outside } = project();
    fs.symlinkSync(outside, path.join(dir, '.github'));
    const r = run(['ci', 'init'], dir);
    expect(r.status).toBe(2);
    expect(fs.existsSync(path.join(outside, 'workflows'))).toBe(false);
    cleanup(dir, outside);
  });
});
