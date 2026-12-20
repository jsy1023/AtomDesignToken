import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const cli = path.join(process.cwd(), 'src', 'cli.ts');
const runInit = (extra: string[]) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-init-sel-'));
  const r = runCli([cli, 'init', '--yes', '--no-browser', ...extra], { cwd: dir, encoding: 'utf-8' });
  return { dir, r };
};

// A typo in --components used to be warned about and excluded while init
// exited 0, so scripts/agents read a partial install as success (same
// silent-empty-success pattern fixed for CLI flags, MCP filters, and
// studio queries). --preset + --components silently dropped the preset,
// and --components=,,, installed nothing with exit 0.
describe('init component selection validation', () => {
  it('unknown --components name fails with a suggestion and writes nothing', () => {
    const { dir, r } = runInit(['--components=button,crad']);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('crad');
    expect(r.stderr).toContain('card');
    expect(fs.existsSync(path.join(dir, 'atom.manifest.json'))).toBe(false);
    expect(fs.existsSync(path.join(dir, 'components'))).toBe(false);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('--preset together with --components is a conflict, not a silent drop', () => {
    const { dir, r } = runInit(['--preset=all', '--components=button']);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('--preset');
    expect(r.stderr).toContain('--components');
    expect(fs.existsSync(path.join(dir, 'atom.manifest.json'))).toBe(false);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('--components with no actual ids fails instead of installing nothing', () => {
    const { dir, r } = runInit(['--components=,,,']);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('--components');
    expect(fs.existsSync(path.join(dir, 'atom.manifest.json'))).toBe(false);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('valid --components still initializes and installs', () => {
    const { dir, r } = runInit(['--components=button,card']);
    expect(r.status).toBe(0);
    expect(fs.existsSync(path.join(dir, 'components', 'ui', 'Button.tsx'))).toBe(true);
    expect(fs.existsSync(path.join(dir, 'components', 'ui', 'Card.tsx'))).toBe(true);
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
