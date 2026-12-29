import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { findUnknownActiveTheme } from '../lib/services/tokenReferenceAudit';
import { compileTokensToCss } from '../src/tokenCompiler';
import { runCli } from './helpers/runCli';

const REPO = path.resolve(__dirname, '..');
const ssot = JSON.parse(fs.readFileSync(path.join(REPO, 'tokens', 'tokens.json'), 'utf-8'));

describe('active theme reference audit', () => {
  it('the shipped SSOT active theme exists; an absent one is fine', () => {
    expect(findUnknownActiveTheme(ssot)).toBeNull();
    const none = JSON.parse(JSON.stringify(ssot));
    delete none.theme.activeThemeId;
    expect(findUnknownActiveTheme(none)).toBeNull();
  });

  it('names a typo activeThemeId instead of silently dropping the theme', () => {
    // dark-cyber -> dark-cybr used to compile and check clean while the
    // :root default quietly fell back from the dark preset (gray-900
    // background) to the light semantic base (white), and the Figma
    // export followed the semantic base too.
    const broken = JSON.parse(JSON.stringify(ssot));
    broken.theme.activeThemeId = 'dark-cybr';
    expect(findUnknownActiveTheme(broken)).toEqual({ activeThemeId: 'dark-cybr' });
    expect(() => compileTokensToCss(broken)).toThrow(/dark-cybr/);
  });

  it('check --json and export-figma refuse an unknown active theme', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-active-theme-'));
    fs.mkdirSync(path.join(dir, 'tokens'));
    const broken = JSON.parse(JSON.stringify(ssot));
    broken.theme.activeThemeId = 'dark-cybr';
    fs.writeFileSync(path.join(dir, 'tokens', 'tokens.json'), JSON.stringify(broken));

    const check = runCli(['src/cli.ts', 'check', '--json', `--cwd=${dir}`], { cwd: REPO });
    expect(check.status).toBe(1);
    expect(JSON.parse(check.stdout).activeTheme).toEqual({
      ok: false,
      unknown: { activeThemeId: 'dark-cybr' },
      divergence: [],
    });

    const out = path.join(dir, 'figma.json');
    const exp = runCli(['src/cli.ts', 'tokens', '--export-figma', `--out=${out}`, `--cwd=${dir}`], { cwd: REPO });
    expect(exp.status).toBe(1);
    expect(fs.existsSync(out)).toBe(false);
    expect(`${exp.stdout}\n${exp.stderr}`).toContain('dark-cybr');
  });
});
