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

  it('names CSS-variable reference cycles, not only DTCG alias cycles', () => {
    // The raw var() form bypassed cycle detection entirely: setting
    // primary to var(--atom-color-primary) compiled and checked clean
    // while the declaration is invalid at computed-value time, so every
    // primary surface silently lost its color.
    const selfRef = JSON.parse(JSON.stringify(ssot));
    selfRef.theme.semantic.primary.$value = 'var(--atom-color-primary)';
    expect(findUnresolvedTokenReferences(selfRef)).toContainEqual({
      location: 'theme.semantic.primary.$value',
      alias: '--atom-color-primary',
      reason: 'cycle',
    });

    const twoCycle = JSON.parse(JSON.stringify(ssot));
    twoCycle.theme.semantic.primary.$value = 'var(--atom-color-secondary)';
    twoCycle.theme.semantic.secondary.$value = 'var(--atom-color-primary)';
    const twoIssues = findUnresolvedTokenReferences(twoCycle);
    expect(twoIssues.some((i) => i.reason === 'cycle' && i.location === 'theme.semantic.primary.$value')).toBe(true);
    expect(twoIssues.some((i) => i.reason === 'cycle' && i.location === 'theme.semantic.secondary.$value')).toBe(true);

    // Mixed forms compile to the same cycle: A = var(--atom-b),
    // B = {theme.semantic.a} -> --atom-a: var(--atom-b);
    // --atom-b: var(--atom-a).
    const mixed = JSON.parse(JSON.stringify(ssot));
    mixed.theme.semantic.primary.$value = 'var(--atom-color-secondary)';
    mixed.theme.semantic.secondary.$value = '{theme.semantic.primary}';
    const mixedIssues = findUnresolvedTokenReferences(mixed);
    expect(mixedIssues.some((i) => i.reason === 'cycle' && i.location === 'theme.semantic.primary.$value')).toBe(true);
    expect(mixedIssues.some((i) => i.reason === 'cycle' && i.location === 'theme.semantic.secondary.$value')).toBe(true);

    // Through a compiler-generated alias: --atom-primary is emitted as
    // var(--atom-color-primary), so primary = var(--atom-primary) cycles.
    const viaAlias = JSON.parse(JSON.stringify(ssot));
    viaAlias.theme.semantic.primary.$value = 'var(--atom-primary)';
    expect(findUnresolvedTokenReferences(viaAlias).some(
      (i) => i.reason === 'cycle' && i.location === 'theme.semantic.primary.$value',
    )).toBe(true);
  });

  it('names reference cycles inside a theme preset block, not only in semantic leaves', () => {
    // Preset tokens carry no `variable` leaf — the compiler emits them
    // into a [data-atom-theme] block under fixed semantic names — so a
    // preset primary of var(--atom-color-primary) compiled and checked
    // clean while the block declared --atom-color-primary:
    // var(--atom-color-primary), invalid at computed-value time. Every
    // primary surface silently lost its color once the theme applied.
    const cases: Array<[string, (doc: any) => void, string]> = [
      ['raw var self-reference', (d) => {
        d.theme.presets['warm-orange'].tokens.primary.$value = 'var(--atom-color-primary)';
      }, 'theme.presets.warm-orange.tokens.primary.$value'],
      ['alias to the semantic token it overrides', (d) => {
        d.theme.presets['warm-orange'].tokens.primary.$value = '{theme.semantic.primary}';
      }, 'theme.presets.warm-orange.tokens.primary.$value'],
      ['generated alias self-reference', (d) => {
        d.theme.presets['warm-orange'].tokens.primary.$value = 'var(--atom-primary)';
      }, 'theme.presets.warm-orange.tokens.primary.$value'],
      ['non-atom alias the block also emits', (d) => {
        d.theme.presets['warm-orange'].tokens.primary.$value = 'var(--accent-primary)';
      }, 'theme.presets.warm-orange.tokens.primary.$value'],
      ['derived status hover referencing itself', (d) => {
        d.theme.presets['warm-orange'].tokens.statusSuccess.$value = 'var(--atom-color-success-hover)';
      }, 'theme.presets.warm-orange.tokens.statusSuccess.$value'],
      ['brandColor fallback self-reference', (d) => {
        delete d.theme.presets['warm-orange'].tokens.primary;
        d.theme.presets['warm-orange'].brandColor = 'var(--atom-color-primary)';
      }, 'theme.presets.warm-orange.brandColor'],
      ['borderRadius raw var self-reference', (d) => {
        d.theme.presets['warm-orange'].borderRadius = 'var(--atom-radius-md)';
      }, 'theme.presets.warm-orange.borderRadius'],
      ['fontFamily raw var self-reference', (d) => {
        d.theme.presets['warm-orange'].fontFamily = 'var(--atom-font-sans)';
      }, 'theme.presets.warm-orange.fontFamily'],
      ['bgSecondary feeding the secondary fallback', (d) => {
        d.theme.presets['warm-orange'].tokens.bgSecondary.$value = 'var(--atom-color-secondary)';
      }, 'theme.presets.warm-orange.tokens.bgSecondary.$value'],
    ];
    for (const [name, mutate, location] of cases) {
      const broken = JSON.parse(JSON.stringify(ssot));
      mutate(broken);
      const issues = findUnresolvedTokenReferences(broken);
      expect(
        issues.some((i) => i.reason === 'cycle' && i.location === location),
        name,
      ).toBe(true);
    }

    // Cross-token cycle within one block: primary <-> primaryHover.
    const cross = JSON.parse(JSON.stringify(ssot));
    cross.theme.presets['warm-orange'].tokens.primary.$value = 'var(--atom-color-primary-hover)';
    cross.theme.presets['warm-orange'].tokens.primaryHover.$value = 'var(--atom-color-primary)';
    const crossIssues = findUnresolvedTokenReferences(cross);
    expect(crossIssues.some((i) => i.reason === 'cycle'
      && i.location === 'theme.presets.warm-orange.tokens.primary.$value')).toBe(true);
    expect(crossIssues.some((i) => i.reason === 'cycle'
      && i.location === 'theme.presets.warm-orange.tokens.primaryHover.$value')).toBe(true);

    // Acceptance side: an external consumer variable, a reference to a
    // base token the block does not override, and the shipped
    // borderRadius alias to palette.radius.md (the compiler emits the
    // resolved literal for --atom-radius-md) must stay clean.
    const ok = JSON.parse(JSON.stringify(ssot));
    ok.theme.presets['warm-orange'].tokens.primary.$value = 'var(--brand-external)';
    ok.theme.presets['warm-orange'].tokens.primaryHover.$value = 'var(--atom-palette-amber-800)';
    expect(findUnresolvedTokenReferences(ok)).toEqual([]);
  });

  it('build:tokens refuses a cyclic document and writes no CSS', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-ref-cycle-'));
    fs.mkdirSync(path.join(dir, 'tokens'));
    const broken = JSON.parse(JSON.stringify(ssot));
    broken.theme.semantic.primary.$value = 'var(--atom-color-primary)';
    fs.writeFileSync(path.join(dir, 'tokens', 'tokens.json'), JSON.stringify(broken));
    const r = runCli(['src/cli.ts', 'build:tokens', `--cwd=${dir}`], { cwd: REPO });
    expect(r.status).not.toBe(0);
    expect(fs.existsSync(path.join(dir, 'css', 'atom-ui.css'))).toBe(false);
    expect(`${r.stdout}\n${r.stderr}`).toContain('theme.semantic.primary.$value');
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
  it('does not normalize away a trailing hyphen in a variable reference', () => {
    // var(--atom-color-primary-) is a different (unset) custom property
    // than --atom-color-primary; stripping the trailing hyphen let the
    // typo pass the broken-reference gate (Codex PR #26 P2).
    const broken = JSON.parse(JSON.stringify(ssot));
    broken.theme.semantic.info.$value = 'var(--atom-color-primary-)';
    const issues = findUnresolvedTokenReferences(broken);
    expect(issues).toContainEqual({
      location: 'theme.semantic.info.$value',
      alias: '--atom-color-primary-',
      reason: 'missing',
    });
  });

});
