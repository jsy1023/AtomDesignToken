import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { findInvalidTokenValues } from '../lib/services/tokenValueAudit';
import { compileTokensToCss } from '../src/tokenCompiler';
import { exportFigmaVariables } from '../lib/services/figmaVariablesExport';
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

  it('names shadow/fontFamily typos and out-of-range cubic-bezier x values', () => {
    // shadow and fontFamily had no validator, and cubicBezier only
    // checked finiteness: shadow.sm = "banana", font.sans = "12px" and
    // cubic-bezier(2, 0, -1, 1) all compiled and passed `check`, then
    // the browser silently dropped the shadow/font/transition wherever
    // the token was used.
    const broken = clone();
    broken.palette.shadow.sm.$value = 'banana';
    broken.palette.typography.font.sans.$value = '12px';
    broken.palette.motion.easing.standard.$value = 'cubic-bezier(2, 0, -1, 1)';
    const issues = findInvalidTokenValues(broken);
    expect(issues).toContainEqual(expect.objectContaining({
      location: 'palette.shadow.sm.$value', type: 'shadow', value: 'banana',
    }));
    expect(issues).toContainEqual(expect.objectContaining({
      location: 'palette.typography.font.sans.$value', type: 'fontFamily', value: '12px',
    }));
    expect(issues).toContainEqual(expect.objectContaining({
      location: 'palette.motion.easing.standard.$value', type: 'cubicBezier',
    }));
    expect(() => compileTokensToCss(broken)).toThrow(/palette\.shadow\.sm/);
  });

  it('accepts legitimate shadow, fontFamily and easing forms', () => {
    const ok = clone();
    ok.palette.shadow.sm.$value = 'inset 0 1px 0 rgb(255 255 255 / 0.1), 0 4px 12px -2px #00000033';
    ok.palette.shadow.md.$value = 'none';
    ok.palette.typography.font.sans.$value = "'Spoqa Han Sans Neo', -apple-system, sans-serif";
    ok.palette.typography.font.mono.$value = 'var(--brand-mono)';
    // y may overshoot [0, 1] (bounce); only the x coordinates are bound.
    ok.palette.motion.easing.bounce.$value = 'cubic-bezier(0.34, 1.56, 0.64, 1)';
    expect(findInvalidTokenValues(ok)).toEqual([]);
  });

  it('names typography composite typos instead of emitting a broken font shorthand', () => {
    // Typography composites had no validator: fontSize/lineHeight/
    // fontWeight = "banana" compiled to
    // `--atom-font-body-1: banana banana/banana 12px`, passed `check`,
    // and the browser silently dropped `font: var(--atom-font-body-1)`.
    const broken = clone();
    broken.palette.typography.scale['body-1'].$value = {
      fontSize: 'banana', lineHeight: 'banana', fontWeight: 'banana', fontFamily: '12px',
    };
    // An alias field pointing at the wrong kind of token is the same
    // silent breakage once the shorthand resolves through var().
    broken.palette.typography.scale['body-2'].$value.fontSize = '{palette.color.blue.600}';
    const issues = findInvalidTokenValues(broken);
    expect(issues).toContainEqual(expect.objectContaining({
      location: 'palette.typography.scale.body-1.$value', type: 'typography',
    }));
    expect(issues).toContainEqual(expect.objectContaining({
      location: 'palette.typography.scale.body-2.$value', type: 'typography',
    }));
    expect(() => compileTokensToCss(broken)).toThrow(/palette\.typography\.scale\.body-1/);
  });

  it('accepts legitimate typography composite forms and compiles them whole', () => {
    const ok = clone();
    // Human-label literals shipped in the SSOT, a literal family stack,
    // and a calc() size must survive into the font shorthand intact —
    // truncating at the first space broke the stack and the calc().
    ok.palette.typography.scale['body-1'].$value = {
      fontSize: 'calc(0.875rem + 0.1vw)',
      lineHeight: '1.5',
      fontWeight: '800 (ExtraBold)',
      fontFamily: "'Spoqa Han Sans Neo', sans-serif",
      letterSpacing: '-0.01em',
    };
    expect(findInvalidTokenValues(ok)).toEqual([]);
    const css = compileTokensToCss(ok);
    expect(css).toContain(
      "--atom-font-body-1: 800 calc(0.875rem + 0.1vw)/1.5 'Spoqa Han Sans Neo', sans-serif;",
    );
  });

  it('names a missing or typo\'d $type instead of silently dropping the token from Figma', () => {
    // Deleting $type (or typing "colour") used to bypass value
    // validation entirely: compile and `check` stayed green, the
    // Figma export silently skipped the variable leaf (or exported
    // $type: "colour" verbatim), and spacing.4 = "#ff0000" compiled
    // once its $type was gone. Untyped preset/component leaves carry
    // no CSS variable and stay legal — the shipped SSOT test above
    // pins that.
    const missing = clone();
    delete missing.palette.color.blue['600'].$type;
    expect(findInvalidTokenValues(missing)).toContainEqual(expect.objectContaining({
      location: 'palette.color.blue.600.$type', reason: 'missing-type',
    }));
    expect(() => compileTokensToCss(missing)).toThrow(/palette\.color\.blue\.600\.\$type/);

    const bypass = clone();
    delete bypass.palette.spacing['4'].$type;
    bypass.palette.spacing['4'].$value = '#ff0000';
    expect(findInvalidTokenValues(bypass)).toContainEqual(expect.objectContaining({
      location: 'palette.spacing.4.$type', reason: 'missing-type',
    }));

    const typo = clone();
    typo.palette.color.blue['600'].$type = 'colour';
    typo.palette.spacing['4'].$type = 123;
    const issues = findInvalidTokenValues(typo);
    expect(issues).toContainEqual(expect.objectContaining({
      location: 'palette.color.blue.600.$type', reason: 'unknown-type', value: 'colour',
    }));
    expect(issues).toContainEqual(expect.objectContaining({
      location: 'palette.spacing.4.$type', reason: 'unknown-type',
    }));
    expect(() => compileTokensToCss(typo)).toThrow(/palette\.color\.blue\.600\.\$type/);
  });

  it('honours DTCG group $type inheritance in the audit and the Figma export', () => {
    // DTCG lets a group declare $type for its leaves. That valid form
    // used to read as "no type": the value went unvalidated and the
    // Figma export skipped every leaf under the group.
    const ok = clone();
    ok.palette.color.blue.$type = 'color';
    delete ok.palette.color.blue['600'].$type;
    expect(findInvalidTokenValues(ok)).toEqual([]);
    expect(exportFigmaVariables(ok).tokens['--atom-palette-blue-600'].$type).toBe('color');

    const broken = clone();
    broken.palette.color.blue.$type = 'color';
    delete broken.palette.color.blue['600'].$type;
    broken.palette.color.blue['600'].$value = '12px';
    expect(findInvalidTokenValues(broken)).toContainEqual(expect.objectContaining({
      location: 'palette.color.blue.600.$value', type: 'color', value: '12px',
    }));

    // A typo'd group $type is one root cause, reported once at the
    // group — not once per leaf under it.
    const groupTypo = clone();
    for (const leaf of Object.values<any>(groupTypo.palette.color.blue)) delete leaf.$type;
    groupTypo.palette.color.blue.$type = 'colour';
    const groupIssues = findInvalidTokenValues(groupTypo)
      .filter((issue) => issue.reason === 'unknown-type');
    expect(groupIssues).toEqual([expect.objectContaining({
      location: 'palette.color.blue.$type', value: 'colour',
    })]);
  });

  it('names preset role/mode/id typos instead of silently not applying the theme', () => {
    // The compiler reads a fixed preset role set and emits
    // `color-scheme: <mode>` verbatim, and the studio hydrates a preset
    // by its `id` field while the CSS block is keyed by the presets map
    // key. A typo in any of the three compiled and checked clean while
    // that part of the theme silently never applied: textPrimery left
    // the preset with no --atom-text-primary, mode "drak" emitted an
    // invalid color-scheme the browser drops, and id "ocean-blu" had
    // no matching [data-atom-theme] block.
    const broken = clone();
    const preset = broken.theme.presets['ocean-blue'];
    preset.tokens.textPrimery = preset.tokens.textPrimary;
    delete preset.tokens.textPrimary;
    preset.mode = 'drak';
    preset.id = 'ocean-blu';
    const issues = findInvalidTokenValues(broken);
    expect(issues).toContainEqual(expect.objectContaining({
      location: 'theme.presets.ocean-blue.tokens.textPrimery', reason: 'unknown-preset-role',
    }));
    expect(issues).toContainEqual(expect.objectContaining({
      location: 'theme.presets.ocean-blue.mode', reason: 'invalid-preset-mode', value: 'drak',
    }));
    expect(issues).toContainEqual(expect.objectContaining({
      location: 'theme.presets.ocean-blue.id', reason: 'preset-id-mismatch', value: 'ocean-blu',
    }));
    expect(() => compileTokensToCss(broken)).toThrow(/theme\.presets\.ocean-blue/);
    // The secondary roles the compiler also reads stay legal even
    // though no shipped preset carries them.
    const ok = clone();
    ok.theme.presets['ocean-blue'].tokens.secondary = { $value: '{palette.color.gray.100}' };
    ok.theme.presets['ocean-blue'].tokens.secondaryHover = { $value: '{palette.color.gray.200}' };
    ok.theme.presets['ocean-blue'].tokens.secondaryLight = { $value: '{palette.color.gray.50}' };
    expect(findInvalidTokenValues(ok)).toEqual([]);
  });

  it('names a property category pointing at a token of another kind', () => {
    // split/grid/stack declared gap as spacing but defaulted (and
    // bound) to --atom-palette-gray-200: the compiler emitted
    // --atom-split-default-gap: var(--atom-palette-gray-200) and the
    // browser silently dropped the gap. The reference resolved and
    // the leaf was a valid color, so both audits passed.
    const broken = clone();
    broken.components.split.properties[0].defaultPaletteId = '--atom-palette-gray-200';
    broken.components.split.variables.default.tokens.gap = {
      $value: '{palette.color.gray.200}',
      targetVariable: '--atom-palette-gray-200',
    };
    const issues = findInvalidTokenValues(broken);
    expect(issues).toContainEqual(expect.objectContaining({
      location: 'components.split.properties.0.defaultPaletteId',
      reason: 'property-category-mismatch',
      category: 'spacing', type: 'dimension', actualType: 'color',
      value: '--atom-palette-gray-200',
    }));
    expect(issues).toContainEqual(expect.objectContaining({
      location: 'components.split.variables.default.tokens.gap.targetVariable',
      reason: 'property-category-mismatch',
    }));
    expect(() => compileTokensToCss(broken)).toThrow(/components\.split\.properties/);
    // The shipped defaults are spacing tokens, and size/typography
    // categories judge against dimension/typography; generated and
    // consumer-owned variables declare no typed leaf and stay legal.
    const ok = clone();
    expect(ok.components.split.properties[0].defaultPaletteId).toBe('--atom-space-4');
    ok.components.split.properties.push(
      { key: 'minWidth', label: '최소 너비', category: 'size', defaultPaletteId: '--atom-space-4' },
      { key: 'font', label: '폰트', category: 'typography', defaultPaletteId: '--atom-font-body-1' },
      { key: 'background', label: '배경', category: 'color', defaultPaletteId: '--atom-primary' },
      { key: 'brandGap', label: '브랜드 간격', category: 'spacing', defaultPaletteId: '--brand-gap' },
    );
    expect(findInvalidTokenValues(ok)).toEqual([]);
  });

  it('judges functional values by their arguments, not just their shape', () => {
    // calc(banana) as spacing.4 compiled, passed `check` after
    // manifest/instructions regeneration, and exported to Figma —
    // every gate green while the browser dropped every declaration
    // using --atom-space-4. The same shape-only check accepted
    // clamp(1px), var(banana), rgb(1 2 3 4 5), light-dark(banana, blue)
    // and a negative duration.
    const leaf = (type: string, value: unknown) => findInvalidTokenValues({
      palette: { x: { $value: value, $type: type, variable: '--atom-x' } },
    });
    const invalid: Array<[string, string]> = [
      ['dimension', 'calc(banana)'], ['dimension', 'calc(1px +)'],
      ['dimension', 'calc(1px 2px)'], ['dimension', 'calc(1s + 2px)'],
      ['dimension', 'calc(2 * 3)'], ['dimension', 'calc(1rem+2px)'],
      ['dimension', 'clamp(1px)'], ['dimension', 'clamp(1px, 2px)'],
      ['dimension', 'var(--x, banana)'], ['dimension', 'var(banana)'],
      ['duration', 'calc(banana)'], ['duration', 'calc(1px)'],
      ['duration', '-200ms'], ['duration', 'var(--x, 12px)'],
      ['color', 'rgb(1 2 3 4 5)'], ['color', 'rgb(1 2 3 / )'],
      ['color', 'hsl(0 0% 0% / 0.5 0.5)'], ['color', 'rgb(calc(banana) 0 0)'],
      ['color', 'color-mix(in banana, red, blue)'],
      ['color', 'light-dark(banana, blue)'], ['color', 'var(--x, banana)'],
      ['color', 'color(srgb 1 0 0 0 0)'], ['color', 'color(banana 1 0 0)'],
      ['shadow', 'var(banana)'], ['shadow', 'calc(banana) 2px red'],
      ['fontFamily', 'var(banana)'], ['fontFamily', 'var(--x, 12px)'],
      ['fontWeight', 'var(banana)'], ['fontWeight', 'var(--x, heavy)'],
      ['cubicBezier', 'var(banana)'], ['cubicBezier', 'steps(0)'],
      ['cubicBezier', 'steps(4, sideways)'],
    ];
    for (const [type, value] of invalid) {
      expect(leaf(type, value), `${type} ${value}`).toHaveLength(1);
    }
    const valid: Array<[string, string]> = [
      ['dimension', 'calc(var(--atom-space-2) * 2)'],
      ['dimension', 'clamp(1rem, 2vw + 1rem, 2rem)'],
      ['dimension', 'min(50%, 20rem)'],
      ['dimension', 'calc(100% - var(--atom-space-4, 16px))'],
      ['dimension', 'var(--brand-gap, 16px)'],
      ['dimension', 'calc(env(safe-area-inset-bottom) + 16px)'],
      ['dimension', 'calc(-1 * var(--atom-space-4))'],
      ['duration', 'calc(100ms * 2)'], ['duration', 'var(--brand-duration, 200ms)'],
      ['color', 'rgb(29 78 216 / 0.5)'], ['color', 'rgba(29, 78, 216, 0.5)'],
      ['color', 'color-mix(in oklch longer hue, red 30%, blue)'],
      ['color', 'light-dark(white, black)'], ['color', 'var(--brand, #123456)'],
      ['color', 'rgb(from #123456 r g b / 0.5)'],
      ['color', 'color(display-p3 1 0 0)'],
      ['shadow', 'var(--brand-shadow, 0 1px 2px rgb(0 0 0 / 0.1))'],
      ['fontFamily', 'var(--brand-font, Inter, sans-serif)'],
      ['fontWeight', 'var(--brand-weight, 600)'],
      ['cubicBezier', 'var(--brand-ease, ease-out)'],
      ['cubicBezier', 'steps(4, end)'], ['cubicBezier', 'linear(0, 0.5 50%, 1)'],
    ];
    for (const [type, value] of valid) {
      expect(leaf(type, value), `${type} ${value}`).toEqual([]);
    }
    // The consumer path refuses to compile the broken spacing token.
    const broken = clone();
    broken.palette.spacing['4'].$value = 'calc(banana)';
    expect(() => compileTokensToCss(broken)).toThrow(/palette\.spacing\.4/);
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
