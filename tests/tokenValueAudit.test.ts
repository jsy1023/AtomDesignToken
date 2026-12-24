import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { findInvalidTokenValues } from '../lib/services/tokenValueAudit';
import { compileTokensToCss } from '../src/tokenCompiler';
import { runCli } from './helpers/runCli';

const REPO = path.resolve(__dirname, '..');
const ssot = JSON.parse(fs.readFileSync(path.join(REPO, 'tokens', 'tokens.json'), 'utf-8'));
const clone = () => JSON.parse(JSON.stringify(ssot));

describe('SSOT token value audit', () => {
  it('the shipped SSOT has no invalid token values', () => {
    expect(findInvalidTokenValues(ssot)).toEqual([]);
  });

  it('names a color token holding a length and a spacing token holding a color', () => {
    // A designer typo in tokens.json (blue.600 = "12px", space.4 =
    // "#ff0000") used to compile, pass `check`, and export to Figma as a
    // color variable whose value is "12px" — every gate green while the
    // primary button and all spacing silently broke.
    const broken = clone();
    broken.palette.color.blue['600'].$value = '12px';
    broken.palette.spacing['4'].$value = '#ff0000';
    const issues = findInvalidTokenValues(broken);
    expect(issues).toContainEqual(expect.objectContaining({
      location: 'palette.color.blue.600.$value', type: 'color', value: '12px',
    }));
    expect(issues).toContainEqual(expect.objectContaining({
      location: 'palette.spacing.4.$value', type: 'dimension', value: '#ff0000',
    }));
    expect(() => compileTokensToCss(broken)).toThrow(/palette\.color\.blue\.600/);
  });

  it('resolves aliases before judging: a color role pointing at spacing is invalid', () => {
    const broken = clone();
    broken.theme.semantic.primary.$value = '{palette.spacing.4}';
    const presetId = Object.keys(broken.theme.presets)[0];
    broken.theme.presets[presetId].tokens.primary = '12px';
    const issues = findInvalidTokenValues(broken);
    expect(issues).toContainEqual(expect.objectContaining({
      location: 'theme.semantic.primary.$value', type: 'color',
    }));
    expect(issues).toContainEqual(expect.objectContaining({
      location: `theme.presets.${presetId}.tokens.primary`, type: 'color', value: '12px',
    }));
  });

  it('accepts legitimate CSS value forms', () => {
    const ok = clone();
    ok.palette.color.blue['600'].$value = 'oklch(0.55 0.2 260)';
    ok.palette.color.blue['700'].$value = 'color-mix(in srgb, #1d4ed8 80%, black)';
    ok.palette.color.blue['50'].$value = 'transparent';
    ok.palette.spacing['4'].$value = 'calc(var(--atom-space-2) * 2)';
    ok.palette.motion.duration.instant.$value = '0.1s';
    ok.palette.typography.weight.regular.$value = 'bold';
    ok.palette.motion.easing.standard.$value = [0.2, 0, 0, 1];
    expect(findInvalidTokenValues(ok)).toEqual([]);
  });

  it('accepts every CSS named color and rejects malformed channel functions', () => {
    // Codex P2 on PR #25: the hand-maintained named-color set omitted
    // valid colors like crimson (rejecting valid projects), while the
    // permissive function regex accepted rgb(nope).
    const ok = clone();
    ok.palette.color.blue['600'].$value = 'crimson';
    ok.palette.color.blue['700'].$value = 'rgb(29 78 216)';
    ok.palette.color.blue['50'].$value = 'hsl(217 91% 60% / 0.5)';
    expect(findInvalidTokenValues(ok)).toEqual([]);
    const broken = clone();
    broken.palette.color.blue['600'].$value = 'rgb(nope)';
    expect(findInvalidTokenValues(broken)).toContainEqual(expect.objectContaining({
      location: 'palette.color.blue.600.$value', type: 'color', value: 'rgb(nope)',
    }));
  });

  it('export-figma refuses to write invalid token values', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-value-audit-'));
    fs.mkdirSync(path.join(dir, 'tokens'));
    const broken = clone();
    broken.palette.color.blue['600'].$value = '12px';
    fs.writeFileSync(path.join(dir, 'tokens', 'tokens.json'), JSON.stringify(broken));
    const out = path.join(dir, 'figma.json');
    const r = runCli(['src/cli.ts', 'tokens', '--export-figma', `--out=${out}`, `--cwd=${dir}`], { cwd: REPO });
    expect(r.status).toBe(1);
    expect(fs.existsSync(out)).toBe(false);
    expect(`${r.stdout}\n${r.stderr}`).toContain('palette.color.blue.600.$value');
  });
});
