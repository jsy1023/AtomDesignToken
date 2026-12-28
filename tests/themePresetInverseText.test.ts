import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { compileTokensToCss } from '../src/tokenCompiler';
import { exportFigmaVariables } from '../lib/services/figmaVariablesExport';
import { auditTokenContrast, contrastRatio } from '../lib/services/tokenContrast';

const REPO = path.resolve(__dirname, '..');
const ssot = JSON.parse(fs.readFileSync(path.join(REPO, 'tokens', 'tokens.json'), 'utf-8'));

// Inverse surfaces (.atom-section-surface-inverse, heading/text
// tone="inverse" in the landing recipes) paint background
// var(--atom-text-primary) with color var(--atom-text-inverse). The
// base inverse is white, and preset blocks never overrode it: in the
// 16 dark presets textPrimary is near-white, so the landing CTA
// heading rendered white-on-white (1.0:1) after a theme swap while
// theme --set reported success. Inverse must follow the preset
// background (the color opposite textPrimary in every preset).
describe('theme preset inverse text follows the preset background', () => {
  it.each(['dark-cyber', 'midnight-black', 'warp'])(
    '%s: compiled CSS and Figma export carry a readable inverse',
    (presetId) => {
      const doc = JSON.parse(JSON.stringify(ssot));
      doc.theme.activeThemeId = presetId;
      const figma = exportFigmaVariables(doc).tokens;
      const inverse = figma['--atom-text-inverse'].$value as string;
      const textPrimary = figma['--atom-text-primary'].$value as string;
      expect(contrastRatio(inverse, textPrimary)).toBeGreaterThanOrEqual(4.5);

      const css = compileTokensToCss(doc);
      const block = css.split(`[data-atom-theme="${presetId}"]`)[1]?.split('}')[0] ?? '';
      expect(block).toContain('--atom-text-inverse:');
      const root = css.split('[data-atom-theme')[0];
      const decls = [...root.matchAll(/--atom-text-inverse:\s*([^;]+);/g)].map((m) => m[1].trim());
      expect(decls[decls.length - 1]).not.toBe('var(--atom-palette-white)');
    },
  );

  it('every shipped preset keeps inverse readable on textPrimary', () => {
    for (const presetId of Object.keys(ssot.theme.presets)) {
      const doc = JSON.parse(JSON.stringify(ssot));
      doc.theme.activeThemeId = presetId;
      const figma = exportFigmaVariables(doc).tokens;
      const inverse = figma['--atom-text-inverse'].$value as string;
      const textPrimary = figma['--atom-text-primary'].$value as string;
      expect(contrastRatio(inverse, textPrimary), presetId).toBeGreaterThanOrEqual(4.5);
      const pair = auditTokenContrast(doc).find(
        (p) => p.foreground === 'text.inverse' && p.background === 'text.primary',
      );
      expect(pair?.aa, presetId).toBe(true);
    }
  });

  it('inverse-as-white misuses no longer read the flipping token', () => {
    // Switch thumb, bottom-nav badge and the text-white utility meant
    // literal white / on-danger, not the inverse role: once inverse
    // flips dark in dark presets they would turn dark on colored fills.
    const forms = fs.readFileSync(path.join(REPO, 'css/base/forms.css'), 'utf-8');
    const surfaces = fs.readFileSync(path.join(REPO, 'css/base/surfaces.css'), 'utf-8');
    expect(forms).not.toContain('var(--atom-text-inverse)');
    expect(surfaces).toContain('.atom-bottom-nav-badge');
    const badge = surfaces.split('.atom-bottom-nav-badge')[1].split('}')[0];
    expect(badge).toContain('var(--atom-text-on-danger)');
    const white = surfaces.split('.atom-u-text-white')[1].split('}')[0];
    expect(white).toContain('var(--atom-color-white)');
    // Tooltip default bubble background falls back to text-primary, so
    // its text fallback is the inverse role, not on-primary.
    const tooltip = surfaces.split('.atom-tooltip--default .atom-tooltip-bubble')[1].split('}')[0];
    expect(tooltip).toContain('var(--atom-text-inverse)');
  });
});
