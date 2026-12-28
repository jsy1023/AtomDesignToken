import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const cli = path.join(process.cwd(), 'src', 'cli.ts');
const tmp = (prefix: string) => fs.mkdtempSync(path.join(os.tmpdir(), prefix));

// Pattern audit (2026-12-27): studio save/sync, MCP apply_theme and
// refactor --fix refuse destinations that resolve through a symlink to
// outside the project, but the regenerating CLI writers did not:
// `compile` with css/atom-ui.css -> /elsewhere/shared.css overwrote the
// outside file and exited 0. Same class: manifest, instructions
// --write, theme --set, ci init --force, mcp --write-config, and the
// manifest/guides refreshManifest rewrites behind add/recipe/init.
function projectWithOutsideLink(rel: string, sentinel = 'SENTINEL\n') {
  const project = tmp('atom-regen-project-');
  const outside = tmp('atom-regen-outside-');
  fs.mkdirSync(path.join(project, 'tokens'), { recursive: true });
  fs.copyFileSync(
    path.resolve(process.cwd(), 'tokens', 'tokens.json'),
    path.join(project, 'tokens', 'tokens.json'),
  );
  const outsideFile = path.join(outside, 'shared.txt');
  fs.writeFileSync(outsideFile, sentinel);
  const dest = path.join(project, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.symlinkSync(outsideFile, dest);
  return { project, outside, outsideFile };
}

function cleanup(...dirs: string[]) {
  dirs.forEach((dir) => fs.rmSync(dir, { recursive: true, force: true }));
}

describe('regenerating CLI writers do not follow symlinks out of the project', () => {
  it('compile refuses css/atom-ui.css linked outside', () => {
    const { project, outside, outsideFile } = projectWithOutsideLink('css/atom-ui.css');
    const r = runCli([cli, 'compile', '--json'], { cwd: project, encoding: 'utf-8', timeout: 20000 });
    expect(r.status).toBe(2);
    expect(fs.readFileSync(outsideFile, 'utf-8')).toBe('SENTINEL\n');
    expect(r.stdout + r.stderr).toContain('outside the project');
    cleanup(project, outside);
  });

  it('manifest refuses atom.manifest.json linked outside, --check still reads', () => {
    const { project, outside, outsideFile } = projectWithOutsideLink('atom.manifest.json', '{}\n');
    const write = runCli([cli, 'manifest'], { cwd: project, encoding: 'utf-8', timeout: 20000 });
    expect(write.status).toBe(2);
    expect(fs.readFileSync(outsideFile, 'utf-8')).toBe('{}\n');
    const check = runCli([cli, 'manifest', '--check'], { cwd: project, encoding: 'utf-8', timeout: 20000 });
    expect(check.status).not.toBe(2);
    cleanup(project, outside);
  });

  it('instructions --write refuses AGENTS.md linked outside', () => {
    const { project, outside, outsideFile } = projectWithOutsideLink('AGENTS.md', '# mine\n');
    // A real manifest is required before instructions can render.
    fs.rmSync(path.join(project, 'AGENTS.md'));
    const setup = runCli([cli, 'manifest'], { cwd: project, encoding: 'utf-8', timeout: 20000 });
    expect(setup.status).toBe(0);
    fs.symlinkSync(outsideFile, path.join(project, 'AGENTS.md'));
    const r = runCli([cli, 'instructions', '--target=agents', '--write'], {
      cwd: project, encoding: 'utf-8', timeout: 20000,
    });
    expect(r.status).toBe(2);
    expect(fs.readFileSync(outsideFile, 'utf-8')).toBe('# mine\n');
    cleanup(project, outside);
  });

  it('theme --set refuses css/atom-ui.css linked outside', () => {
    const { project, outside, outsideFile } = projectWithOutsideLink('css/atom-ui.css');
    const before = fs.readFileSync(path.join(project, 'tokens', 'tokens.json'), 'utf-8');
    const r = runCli([cli, 'theme', '--set=warm-orange'], { cwd: project, encoding: 'utf-8', timeout: 20000 });
    expect(r.status).toBe(2);
    expect(fs.readFileSync(outsideFile, 'utf-8')).toBe('SENTINEL\n');
    expect(fs.readFileSync(path.join(project, 'tokens', 'tokens.json'), 'utf-8')).toBe(before);
    cleanup(project, outside);
  });

  it('ci init --force refuses workflow linked outside', () => {
    const { project, outside, outsideFile } = projectWithOutsideLink('.github/workflows/atomsystem-guard.yml');
    const r = runCli([cli, 'ci', 'init', '--force'], { cwd: project, encoding: 'utf-8', timeout: 20000 });
    expect(r.status).toBe(2);
    expect(fs.readFileSync(outsideFile, 'utf-8')).toBe('SENTINEL\n');
    cleanup(project, outside);
  });

  it('mcp --write-config refuses .mcp.json linked outside', () => {
    const { project, outside, outsideFile } = projectWithOutsideLink('.mcp.json', '{}\n');
    const r = runCli([cli, 'mcp', '--write-config'], { cwd: project, encoding: 'utf-8', timeout: 20000 });
    expect(r.status).toBe(2);
    expect(fs.readFileSync(outsideFile, 'utf-8')).toBe('{}\n');
    cleanup(project, outside);
  });

  it('add refuses when a guide refreshManifest rewrites is linked outside', () => {
    const { project, outside, outsideFile } = projectWithOutsideLink('AGENTS.md', '# mine\n');
    const r = runCli([cli, 'add', 'button'], { cwd: project, encoding: 'utf-8', timeout: 20000 });
    expect(r.status).toBe(2);
    expect(fs.readFileSync(outsideFile, 'utf-8')).toBe('# mine\n');
    expect(fs.existsSync(path.join(project, 'components', 'ui', 'Button.tsx'))).toBe(false);
    cleanup(project, outside);
  });
});
