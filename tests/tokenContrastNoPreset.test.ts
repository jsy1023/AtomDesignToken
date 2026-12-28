import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { auditTokenContrast } from '../lib/services/tokenContrast';

// The preset compile picks an on-fill foreground and AA-adjusts accent
// text, but only for fills the active preset actually defines. With no
// active preset (activeThemeId: ''), the base semantic on-*/accent tokens
// render verbatim — the audit must judge those, not the picked/adjusted
// colors no compiler emitted. Otherwise a white primary with white
// on-primary text (1:1, invisible button label) passed tokens --contrast
// and doctor as AA.
function loadTokens(): any {
  return JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'tokens/tokens.json'), 'utf-8'),
  );
}

describe('contrast audit without an active preset', () => {
  it('judges the semantic on-primary text that actually renders', () => {
    const tokens = loadTokens();
    tokens.theme.activeThemeId = '';
    tokens.theme.semantic.primary.$value = '#ffffff';
    // semantic text.onPrimary stays white
    const pair = auditTokenContrast(tokens).find(
      (p) => p.foreground === 'text.onPrimary' && p.background === 'primary',
    )!;
    expect(pair.bg).toBe('#ffffff');
    expect(pair.fg.toLowerCase()).toBe('#ffffff');
    expect(pair.ratio).toBe(1);
    expect(pair.aa).toBe(false);
  });

  it('judges semantic status on-fill text verbatim too', () => {
    const tokens = loadTokens();
    tokens.theme.activeThemeId = '';
    tokens.theme.semantic.success.$value = '#ffffff';
    const pair = auditTokenContrast(tokens).find(
      (p) => p.foreground === 'text.onSuccess' && p.background === 'success',
    )!;
    expect(pair.fg.toLowerCase()).toBe('#ffffff');
    expect(pair.aa).toBe(false);
  });

  it('judges the semantic accent text, not an adjusted variant', () => {
    const tokens = loadTokens();
    tokens.theme.activeThemeId = '';
    tokens.theme.semantic.text.primaryAccent.$value = '#ffffff';
    const pair = auditTokenContrast(tokens).find(
      (p) => p.foreground === 'text.primaryAccent' && p.background === 'surface.primary',
    )!;
    expect(pair.fg.toLowerCase()).toBe('#ffffff');
    expect(pair.aa).toBe(false);
  });

  it('follows the preset brandColor fallback the compiler emits', () => {
    const tokens = loadTokens();
    const preset = tokens.theme.presets[tokens.theme.activeThemeId];
    delete preset.tokens.primary;
    preset.brandColor = '#ffffff';
    const pair = auditTokenContrast(tokens).find(
      (p) => p.foreground === 'text.onPrimary' && p.background === 'primary',
    )!;
    // Compiler emits brandColor as primary and picks dark on-primary text.
    expect(pair.bg).toBe('#ffffff');
    expect(pair.fg.toLowerCase()).toBe('#0f172a');
    expect(pair.aa).toBe(true);
  });
});
