import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { findDuplicateTokenVariables, findInvalidTokenVariables } from '../lib/services/tokenVariableAudit';
import { compileTokensToCss } from '../src/tokenCompiler';
import { runCli } from './helpers/runCli';

const REPO = path.resolve(__dirname, '..');
const ssot = JSON.parse(fs.readFileSync(path.join(REPO, 'tokens', 'tokens.json'), 'utf-8'));
const clone = () => JSON.parse(JSON.stringify(ssot));

describe('SSOT token variable audit', () => {
  it('the shipped SSOT declares each CSS variable once', () => {
    expect(findDuplicateTokenVariables(ssot)).toEqual([]);
  });

  it('names two palette tokens declaring the same CSS variable', () => {
    // Copy-pasting a token leaf and forgetting to rename `variable`
    // used to compile, pass `check`, and export to Figma while the
    // later declaration silently won in :root — blue.700's value
    // replaced --atom-palette-blue-600, so the primary color changed
    // everywhere with every gate green.
    const broken = clone();
    broken.palette.color.blue['700'].variable = '--atom-palette-blue-600';
    const issues = findDuplicateTokenVariables(broken);
    expect(issues).toEqual([{
      variable: '--atom-palette-blue-600',
      locations: ['palette.color.blue.600', 'palette.color.blue.700'],
    }]);
    expect(() => compileTokensToCss(broken)).toThrow(/--atom-palette-blue-600/);
  });

  it('names a semantic token colliding with a palette variable', () => {
    const broken = clone();
    broken.theme.semantic.primary.variable = '--atom-palette-blue-600';
    const issues = findDuplicateTokenVariables(broken);
    expect(issues).toHaveLength(1);
    expect(issues[0].locations).toContain('theme.semantic.primary');
    expect(issues[0].locations).toContain('palette.color.blue.600');
  });

  it('export-figma refuses to write duplicate token variables', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-variable-audit-'));
    fs.mkdirSync(path.join(dir, 'tokens'));
    const broken = clone();
    broken.palette.color.blue['700'].variable = '--atom-palette-blue-600';
    fs.writeFileSync(path.join(dir, 'tokens', 'tokens.json'), JSON.stringify(broken));
    const out = path.join(dir, 'figma.json');
    const r = runCli(['src/cli.ts', 'tokens', '--export-figma', `--out=${out}`, `--cwd=${dir}`], { cwd: REPO });
    expect(r.status).toBe(1);
    expect(fs.existsSync(out)).toBe(false);
    expect(`${r.stdout}\n${r.stderr}`).toContain('--atom-palette-blue-600');
  });

  it('names a palette token whose variable was deleted', () => {
    // Deleting `variable` (or emptying it while hand-editing the SSOT)
    // used to pass every gate: build:tokens compiled CSS without
    // --atom-palette-blue-600, check stayed green after manifest and
    // instructions regenerated, and export-figma silently dropped the
    // token (178 -> 177) the designer then imported into Figma.
    const broken = clone();
    delete broken.palette.color.blue['600'].variable;
    expect(findInvalidTokenVariables(broken)).toEqual([
      { location: 'palette.color.blue.600', variable: null },
    ]);
    expect(() => compileTokensToCss(broken)).toThrow(/palette\.color\.blue\.600/);
  });

  it('names a malformed CSS variable name check and export used to pass', () => {
    const broken = clone();
    broken.palette.color.blue['600'].variable = 'atom-palette-blue-600';
    expect(findInvalidTokenVariables(broken)).toEqual([
      { location: 'palette.color.blue.600', variable: 'atom-palette-blue-600' },
    ]);
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-variable-audit-'));
    fs.mkdirSync(path.join(dir, 'tokens'));
    fs.writeFileSync(path.join(dir, 'tokens', 'tokens.json'), JSON.stringify(broken));
    const out = path.join(dir, 'figma.json');
    const r = runCli(['src/cli.ts', 'tokens', '--export-figma', `--out=${out}`, `--cwd=${dir}`], { cwd: REPO });
    expect(r.status).toBe(1);
    expect(fs.existsSync(out)).toBe(false);
    expect(`${r.stdout}\n${r.stderr}`).toContain('palette.color.blue.600');
  });

  it('the shipped SSOT has no missing or malformed variables', () => {
    expect(findInvalidTokenVariables(ssot)).toEqual([]);
  });
});
