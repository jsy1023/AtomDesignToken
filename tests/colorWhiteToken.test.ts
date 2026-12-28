import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { compileTokensToCss } from '../src/tokenCompiler';
import { exportFigmaVariables } from '../lib/services/figmaVariablesExport';

const REPO = path.resolve(__dirname, '..');
const ssot = JSON.parse(fs.readFileSync(path.join(REPO, 'tokens', 'tokens.json'), 'utf-8'));

// The switch thumb and the atom-u-text-white utility are white in every
// theme (a knob on a colored/muted track; a literal white utility), so
// they cannot use text.inverse — preset compile now emits the preset
// background there, which is near-black in dark presets. Binding them
// to var(--atom-palette-white) instead broke the base-CSS semantic-only
// gate and made refactor suggest replacing them. Always-white needs
// its own semantic token that presets never override.
describe('--atom-color-white is a registered semantic token', () => {
  it('SSOT defines theme.semantic.white and :root emits it', () => {
    expect(ssot.theme.semantic.surface.white?.variable).toBe('--atom-color-white');
    const root = compileTokensToCss(ssot).split('[data-atom-theme')[0];
    expect(root).toMatch(/--atom-color-white:\s*var\(--atom-palette-white\);/);
  });

  it('dark preset: white stays white in CSS and the Figma export', () => {
    const doc = JSON.parse(JSON.stringify(ssot));
    doc.theme.activeThemeId = 'dark-cyber';
    const css = compileTokensToCss(doc);
    const block = css.match(/\[data-atom-theme="dark-cyber"\]\s*\{([^}]*)\}/)?.[1] ?? '';
    expect(block).not.toContain('--atom-color-white');
    expect(exportFigmaVariables(doc).tokens['--atom-color-white']?.$value).toBe('#ffffff');
  });

  it('switch thumb and text-white utility consume the semantic token', () => {
    const forms = fs.readFileSync(path.join(REPO, 'css/base/forms.css'), 'utf-8');
    const surfaces = fs.readFileSync(path.join(REPO, 'css/base/surfaces.css'), 'utf-8');
    expect(forms).not.toContain('var(--atom-palette-white)');
    expect(forms).toContain('background: var(--atom-color-white)');
    expect(surfaces).toContain('.atom-u-text-white { color:var(--atom-color-white); }');
  });

  it('manifest registers --atom-color-white for AI/Figma consumers', () => {
    const manifest = JSON.parse(fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'));
    expect(manifest.tokens.ids).toContain('--atom-color-white');
  });
});
