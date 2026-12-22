import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const cli = path.join(process.cwd(), 'src', 'cli.ts');
const run = (args: string[], cwd: string) =>
  runCli([cli, ...args], { cwd, encoding: 'utf-8', timeout: 60000 });

// Pattern audit (2026-12-21): MCP id arguments were normalized
// (trim/case-fold/alias) last cycle, and CLI `add`/`recipe`/
// `--components` already resolve ids case-insensitively, but the two
// remaining CLI id arguments did not: `theme --set=Ocean-Blue` was an
// unknown preset and `init --preset=Mobile` an unknown preset, even
// though both name registered ids. Enum flags (--format/--target)
// stay strict; these are ids, like the MCP apply_theme argument.
describe('CLI id arguments resolve case-insensitively like add/recipe/MCP', () => {
  it('init accepts --preset with different casing and surrounding space', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-preset-case-'));
    const r = run(['init', '--preset= Mobile ', '--yes', '--no-tailwind', '--no-browser'], dir);
    expect(r.status, r.stderr).toBe(0);
    expect(fs.existsSync(path.join(dir, 'components', 'ui', 'BottomNav.tsx'))).toBe(true);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('theme --set accepts a preset id with different casing', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-theme-case-'));
    const init = run(['init', '--preset=none', '--yes', '--no-tailwind', '--no-browser'], dir);
    expect(init.status, init.stderr).toBe(0);
    const r = run(['theme', '--set=Ocean-Blue'], dir);
    expect(r.status, r.stderr).toBe(0);
    const doc = JSON.parse(fs.readFileSync(path.join(dir, 'tokens', 'tokens.json'), 'utf-8'));
    expect(doc.theme.activeThemeId).toBe('ocean-blue');
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('genuinely unknown ids still exit 2 with a suggestion', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-id-unknown-'));
    const preset = run(['init', '--preset=Mobil', '--yes', '--no-tailwind', '--no-browser'], dir);
    expect(preset.status).toBe(2);
    expect(preset.stderr).toContain('mobile');
    expect(fs.readdirSync(dir)).toEqual([]);
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
