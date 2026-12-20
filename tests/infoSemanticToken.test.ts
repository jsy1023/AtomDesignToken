import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { compileTokensToCss } from '../src/tokenCompiler';
import { auditTokenContrast } from '../lib/services/tokenContrast';

// Button/Alert/Toast all ship an `info` variant, but theme.semantic had no
// info token: buttons.css referenced the undefined --atom-color-info (and
// .atom-btn-info used palette blue-500 directly, white text below AA), and
// Alert borrowed the primary color. Info must be a real semantic token like
// success/danger/warning so themes can restyle it independently.
const root = path.resolve(__dirname, '..');
const tokens = JSON.parse(fs.readFileSync(path.join(root, 'tokens/tokens.json'), 'utf-8'));
const css = compileTokensToCss(tokens);
const read = (f: string) => fs.readFileSync(path.join(root, f), 'utf-8');

describe('info semantic token', () => {
  it('defines info/hover/subtle in the SSOT at AA-safe blue steps', () => {
    const info = tokens.theme.semantic.info;
    expect(info?.$value).toBe('{palette.color.blue.600}');
    expect(info?.hover?.$value).toBe('{palette.color.blue.700}');
    expect(info?.subtle?.$value).toBe('{palette.color.blue.50}');
    expect(info?.variable).toBe('--atom-color-info');
  });

  it('emits info variables and aliases in compiled and shipped CSS', () => {
    for (const decl of [
      '--atom-color-info: var(--atom-palette-blue-600);',
      '--atom-color-info-hover: var(--atom-palette-blue-700);',
      '--atom-color-info-subtle: var(--atom-palette-blue-50);',
      '--atom-info: var(--atom-color-info);',
      '--atom-status-info: var(--atom-color-info);',
    ]) {
      expect(css, decl).toContain(decl);
      expect(read('css/tokens.css'), decl).toContain(decl);
      expect(read('css/atom-ui.css'), decl).toContain(decl);
    }
  });

  it('button info consumes the semantic token, not palette blue-500', () => {
    const buttons = read('css/base/buttons.css');
    expect(buttons).not.toContain('--atom-palette-blue-500');
    expect(buttons).toContain('var(--atom-color-info');
    expect(buttons).toContain('var(--atom-color-info-hover');
  });

  it('alert and toast info consume the semantic token', () => {
    expect(read('components/ui/Alert.tsx')).toContain('var(--atom-color-info');
    expect(read('components/ui/Alert.tsx')).toContain('var(--atom-color-info-subtle');
    const surfaces = read('css/base/surfaces.css');
    expect(surfaces).toMatch(/\.atom-toast-info \{[^}]*--atom-color-info/);
  });

  it('white text on info passes AA in the contrast audit', () => {
    const pair = auditTokenContrast(tokens).find(
      (p) => p.foreground === 'text.onPrimary' && p.background === 'info',
    );
    expect(pair).toBeTruthy();
    expect(pair!.aa).toBe(true);
  });
});
