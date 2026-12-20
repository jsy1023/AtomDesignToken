import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { applyDoctorFixes, runDoctorChecks, type DoctorFixers } from '../lib/services/doctor';
import { ensureLocalCssLinked } from '../src/cssLinker';
import { runCli } from './helpers/runCli';

const dirs: string[] = [];
const tmp = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-doctor-shape-'));
  dirs.push(dir);
  return dir;
};
afterEach(() => {
  while (dirs.length) fs.rmSync(dirs.pop()!, { recursive: true, force: true });
});

const checks = (dir: string) => Object.fromEntries(runDoctorChecks(dir).map((c) => [c.id, c]));
const fixers: DoctorFixers = {
  pkgRoot: path.resolve(__dirname, '..'),
  linkCss: ensureLocalCssLinked,
  writeMcpConfig: () => ({ path: '', created: false }),
  installComponent: () => undefined,
};

// doctor is the command users run when a project is already broken, but
// a directory (or file) sitting where a project file belongs crashed
// even the read-only checks with a raw EISDIR/ENOTDIR stack, and --fix
// crashed midway after writing earlier repairs. Shape-wrong paths must
// be reported as unfixable failures, never overwritten or claimed fixed.
describe('doctor destination shape', () => {
  it('reports tokens/tokens.json as a directory instead of crashing', () => {
    const dir = tmp();
    fs.mkdirSync(path.join(dir, 'tokens', 'tokens.json'), { recursive: true });
    const result = checks(dir);
    expect(result['tokens-css'].status).toBe('fail');
    expect(result['tokens-css'].detail).toContain('tokens/tokens.json');
    expect(result['contrast'].status).toBe('fail');
    const fixed = applyDoctorFixes(dir, runDoctorChecks(dir), fixers);
    expect(fixed.join('\n')).not.toContain('tokens/tokens.json 복사');
    expect(fs.statSync(path.join(dir, 'tokens', 'tokens.json')).isDirectory()).toBe(true);
  });

  it('does not crash --fix when tokens is a regular file', () => {
    const dir = tmp();
    fs.writeFileSync(path.join(dir, 'tokens'), 'not a directory\n');
    const result = checks(dir);
    expect(result['tokens-css'].status).toBe('fail');
    expect(result['tokens-css'].detail).toContain('tokens');
    const fixed = applyDoctorFixes(dir, runDoctorChecks(dir), fixers);
    expect(fixed.join('\n')).not.toContain('tokens/tokens.json 복사');
  });

  it('reports css/atom-ui.css as a directory and does not claim the copy', () => {
    const dir = tmp();
    fs.mkdirSync(path.join(dir, 'css', 'atom-ui.css'), { recursive: true });
    const result = checks(dir);
    expect(result['tokens-css'].status).toBe('fail');
    expect(result['tokens-css'].detail).toContain('css/atom-ui.css');
    const fixed = applyDoctorFixes(dir, runDoctorChecks(dir), fixers);
    expect(fixed.join('\n')).not.toContain('css/atom-ui.css 복사');
  });

  it('reports tsconfig.json and .mcp.json directories as unfixable', () => {
    const dir = tmp();
    fs.mkdirSync(path.join(dir, 'tsconfig.json'));
    fs.mkdirSync(path.join(dir, '.mcp.json'));
    const result = checks(dir);
    expect(result['tsconfig-alias'].status).toBe('fail');
    expect(result['tsconfig-alias'].fixable).toBe(false);
    expect(result['mcp-config'].status).toBe('fail');
    expect(result['mcp-config'].fixable).toBe(false);
    expect(() => applyDoctorFixes(dir, runDoctorChecks(dir), fixers)).not.toThrow();
  });

  it('reports components/ui as a file and a component destination as a directory', () => {
    const fileDir = tmp();
    fs.mkdirSync(path.join(fileDir, 'components'));
    fs.writeFileSync(path.join(fileDir, 'components', 'ui'), 'not a directory\n');
    expect(checks(fileDir)['component-deps'].status).toBe('fail');
    expect(checks(fileDir)['component-deps'].fixable).toBe(false);

    const compDir = tmp();
    fs.mkdirSync(path.join(compDir, 'components', 'ui', 'Button.tsx'), { recursive: true });
    const result = checks(compDir)['component-deps'];
    expect(result.status).toBe('fail');
    expect(result.detail).toContain('Button.tsx');
    expect(result.fixable).toBe(false);
  });

  it('does not crash --fix when AGENTS.md is a directory or atom.manifest.json is a directory', () => {
    const agentsDir = tmp();
    fs.mkdirSync(path.join(agentsDir, 'AGENTS.md'));
    expect(checks(agentsDir)['manifest-drift'].status).toBe('fail');
    expect(checks(agentsDir)['manifest-drift'].detail).toContain('AGENTS.md');
    const fixedAgents = applyDoctorFixes(agentsDir, runDoctorChecks(agentsDir), fixers);
    expect(fixedAgents.join('\n')).not.toContain('AGENTS.md 생성');
    expect(fs.statSync(path.join(agentsDir, 'AGENTS.md')).isDirectory()).toBe(true);

    const manifestDir = tmp();
    fs.mkdirSync(path.join(manifestDir, 'atom.manifest.json'));
    expect(checks(manifestDir)['manifest-drift'].status).toBe('fail');
    expect(checks(manifestDir)['manifest-drift'].fixable).toBe(false);
    const fixedManifest = applyDoctorFixes(manifestDir, runDoctorChecks(manifestDir), fixers);
    expect(fixedManifest.join('\n')).not.toContain('atom.manifest.json 재생성');
  });

  it('treats a global CSS candidate directory as not found instead of crashing', () => {
    const dir = tmp();
    fs.mkdirSync(path.join(dir, 'app', 'globals.css'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'css'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'css', 'atom-ui.css'), ':root {}\n');
    expect(() => checks(dir)).not.toThrow();
    expect(() => ensureLocalCssLinked(dir)).not.toThrow();
    expect(ensureLocalCssLinked(dir).foundCssFiles).toEqual([]);
  });

  it('CLI doctor exits 1 with a report, not a stack, when tokens.json is a directory', () => {
    const dir = tmp();
    fs.mkdirSync(path.join(dir, 'tokens', 'tokens.json'), { recursive: true });
    const r = runCli([path.join(process.cwd(), 'src', 'cli.ts'), 'doctor', `--cwd=${dir}`], {
      cwd: dir,
      encoding: 'utf-8',
    });
    expect(r.status, r.stdout + r.stderr).toBe(1);
    expect(r.stdout + r.stderr).toContain('tokens/tokens.json');
    expect(r.stdout + r.stderr).not.toContain('EISDIR');
  });
});
