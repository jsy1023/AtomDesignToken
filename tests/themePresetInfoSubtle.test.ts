import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { compileTokensToCss } from '../src/tokenCompiler';
import { exportFigmaVariables } from '../lib/services/figmaVariablesExport';
import { auditTokenContrast, contrastRatio, mixHex } from '../lib/services/tokenContrast';
import { generateThemeCSS } from '../lib/services/themeEngine';
import { DEFAULT_THEME_CONFIG } from '../lib/data/themeEditorDefaults';

const REPO = path.resolve(__dirname, '..');
const ssot = JSON.parse(fs.readFileSync(path.join(REPO, 'tokens', 'tokens.json'), 'utf-8'));

// Alert info (soft) paints background var(--atom-color-info-subtle) with
// text var(--atom-text-info-accent). Preset blocks emitted the accent
// adjusted for a 12% tint over the preset surface — like success/danger/
// warning — but never emitted the info subtle itself, so the base
// blue-50 (#eff6ff) stayed: in the 16 dark presets the lightened accent
// sat on near-white at 2.33–3.70:1, below AA, while theme --set
// reported success. Info subtle must follow the other status colors.
describe('theme preset info subtle follows the status tint pattern', () => {
  it.each(['dark-cyber', 'midnight-black', 'warp'])(
    '%s: compiled CSS emits the 12%% info tint and Figma carries it',
    (presetId) => {
      const doc = JSON.parse(JSON.stringify(ssot));
      doc.theme.activeThemeId = presetId;
      const css = compileTokensToCss(doc);
      const block = css.split(`[data-atom-theme="${presetId}"]`)[1]?.split('}')[0] ?? '';
      expect(block).toMatch(/--atom-color-info-subtle:\s*color-mix\(in srgb, .+ 12%, transparent\);/);

      const figma = exportFigmaVariables(doc).tokens;
      const subtle = figma['--atom-color-info-subtle'].$value as string;
      expect(subtle).toMatch(/^#[0-9a-f]{6}1f$/i);
      // Accent text on the tint over the preset surface stays AA.
      const accent = figma['--atom-text-info-accent'].$value as string;
      const bg = figma['--atom-bg-primary'].$value as string;
      const info = subtle.slice(0, 7);
      expect(contrastRatio(accent, mixHex(bg, info, 0.12))).toBeGreaterThanOrEqual(4.5);
    },
  );

  it('contrast audit judges info accent on its subtle tint, not only surfaces', () => {
    const doc = JSON.parse(JSON.stringify(ssot));
    doc.theme.activeThemeId = 'dark-cyber';
    const pair = auditTokenContrast(doc).find(
      (p) => p.foreground === 'text.infoAccent' && p.background === 'info.subtle',
    );
    expect(pair).toBeTruthy();
    expect(pair!.aa).toBe(true);
  });

  it('live theme CSS emits every status subtle as a 12% tint', () => {
    const theme = structuredClone(DEFAULT_THEME_CONFIG);
    theme.color.bgPrimary = '#0f172a';
    theme.color.bgSecondary = '#1e293b';
    const css = generateThemeCSS(theme);
    for (const name of ['success', 'danger', 'warning', 'info']) {
      expect(css, name).toMatch(
        new RegExp(`--atom-color-${name}-subtle:\\s*color-mix\\(in srgb, .+ 12%, transparent\\);`),
      );
    }
  });
});
