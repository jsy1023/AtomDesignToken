import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { findUnresolvedTokenReferences } from '../lib/services/tokenReferenceAudit';
import { runCli } from './helpers/runCli';

const REPO = path.resolve(__dirname, '..');
const ssot = JSON.parse(fs.readFileSync(path.join(REPO, 'tokens', 'tokens.json'), 'utf-8'));

describe('SSOT token reference audit', () => {
  it('the shipped SSOT has no unresolved references', () => {
    expect(findUnresolvedTokenReferences(ssot)).toEqual([]);
  });

  it('names a dangling semantic reference instead of passing silently', () => {
    // A typo'd alias ({palette.color.blue.999}) used to sail through
    // manifest + instructions regeneration: `check` exited 0, doctor
    // passed (contrast pairs silently dropped), and the Figma export
    // emitted the literal "{palette.color.blue.999}" as the info color.
    const broken = JSON.parse(JSON.stringify(ssot));
    broken.theme.semantic.info.$value = '{palette.color.blue.999}';
    const issues = findUnresolvedTokenReferences(broken);
    expect(issues).toContainEqual({
      location: 'theme.semantic.info.$value',
      alias: '{palette.color.blue.999}',
      reason: 'missing',
    });
  });

  it('names reference cycles and dangling composite fields', () => {
    const broken = JSON.parse(JSON.stringify(ssot));
    broken.theme.semantic.info.$value = '{theme.semantic.success}';
    broken.theme.semantic.success.$value = '{theme.semantic.info}';
    const scale = broken.palette.typography.scale;
    const firstKey = Object.keys(scale)[0];
    scale[firstKey].$value.fontSize = '{palette.typography.size.999}';
    const issues = findUnresolvedTokenReferences(broken);
    expect(issues.some((i) => i.reason === 'cycle' && i.location === 'theme.semantic.info.$value')).toBe(true);
    expect(issues).toContainEqual({
      location: `palette.typography.scale.${firstKey}.$value.fontSize`,
      alias: '{palette.typography.size.999}',
      reason: 'missing',
    });
  });

  it('names raw --atom-* variable typos in $value, targetVariable and defaultPaletteId', () => {
    // Raw CSS-variable form bypassed the alias audit: a consumer setting
    // the button background to "--atom-color-nope" compiled to
    // var(--atom-color-nope) while check/doctor/export all exited 0.
    const broken = JSON.parse(JSON.stringify(ssot));
    broken.components.button.variables.primary.tokens.background.$value = '--atom-color-nope';
    broken.theme.presets['ocean-blue'].tokens.primary.targetVariable = '--atom-palette-nope-999';
    broken.components.button.properties[0].defaultPaletteId = '--atom-palette-nope-999';
    const issues = findUnresolvedTokenReferences(broken);
    expect(issues).toContainEqual({
      location: 'components.button.variables.primary.tokens.background.$value',
      alias: '--atom-color-nope',
      reason: 'missing',
    });
    expect(issues).toContainEqual({
      location: 'theme.presets.ocean-blue.tokens.primary.targetVariable',
      alias: '--atom-palette-nope-999',
      reason: 'missing',
    });
    expect(issues).toContainEqual({
      location: 'components.button.properties.0.defaultPaletteId',
      alias: '--atom-palette-nope-999',
      reason: 'missing',
    });
  });

  it('accepts declared, generated-component and external variables in calc/var values', () => {
    const ok = JSON.parse(JSON.stringify(ssot));
    ok.components.button.variables.primary.tokens.background.$value =
      'calc(var(--atom-space-4) + var(--brand-gap, 2px))';
    ok.components.button.variables.primary.tokens.textColor.$value =
      'var(--atom-button-primary-background)';
    expect(findUnresolvedTokenReferences(ok)).toEqual([]);
  });

  it('export-figma refuses to write a document with unresolved references', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-ref-audit-'));
    fs.mkdirSync(path.join(dir, 'tokens'));
    const broken = JSON.parse(JSON.stringify(ssot));
    broken.theme.semantic.info.$value = '{palette.color.blue.999}';
    fs.writeFileSync(path.join(dir, 'tokens', 'tokens.json'), JSON.stringify(broken));
    const out = path.join(dir, 'figma.json');
    const r = runCli(['src/cli.ts', 'tokens', '--export-figma', `--out=${out}`, `--cwd=${dir}`], { cwd: REPO });
    expect(r.status).toBe(1);
    expect(fs.existsSync(out)).toBe(false);
    expect(`${r.stdout}\n${r.stderr}`).toContain('theme.semantic.info.$value');
    expect(`${r.stdout}\n${r.stderr}`).toContain('{palette.color.blue.999}');
  });
});
