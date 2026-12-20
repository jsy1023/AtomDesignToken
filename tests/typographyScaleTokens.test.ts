import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { compileTokensToCss } from '../src/tokenCompiler';

// Typography scale tokens (display/title/body) are composite $value objects.
// Docs tell consumers to use them as `font: var(--atom-font-body-1)`, so the
// compiler must emit them as CSS font shorthand custom properties. Before
// this, collectPalette skipped typography.scale entirely and the documented
// variable did not exist, silently invalidating the declaration.
const root = path.resolve(__dirname, '..');
const tokens = JSON.parse(fs.readFileSync(path.join(root, 'tokens/tokens.json'), 'utf-8'));
const css = compileTokensToCss(tokens);

describe('typography scale composite tokens', () => {
  it('emits every scale token as a font shorthand variable', () => {
    expect(css).toContain('--atom-font-display: 800 var(--atom-typography-4xl)/1.25 var(--atom-font-sans);');
    expect(css).toContain('--atom-font-title-1: var(--atom-font-weight-bold) 28px/1.3 var(--atom-font-sans);');
    expect(css).toContain('--atom-font-title-2: var(--atom-font-weight-bold) var(--atom-typography-xl)/1.35 var(--atom-font-sans);');
    expect(css).toContain('--atom-font-title-3: var(--atom-font-weight-semibold) var(--atom-typography-base)/1.4 var(--atom-font-sans);');
    expect(css).toContain('--atom-font-body-1: var(--atom-font-weight-regular) var(--atom-typography-sm)/1.5 var(--atom-font-sans);');
    expect(css).toContain('--atom-font-body-2: var(--atom-font-weight-medium) var(--atom-typography-xs)/1.5 var(--atom-font-sans);');
  });

  it('keeps --atom-font-mono as the font family and emits scale mono separately', () => {
    const monoLines = css.split('\n').filter((l) => l.trim().startsWith('--atom-font-mono:'));
    expect(monoLines).toHaveLength(1);
    expect(monoLines[0]).toContain('JetBrains Mono');
    // scale.mono used to share --atom-font-mono, so its shorthand was
    // dropped and `font: var(--atom-font-mono)` was invalid (family only).
    expect(css).toContain(
      '--atom-font-mono-scale: var(--atom-font-weight-medium) 11px/1.6 var(--atom-font-mono);',
    );
  });

  it('ships the scale variables in css/tokens.css and css/atom-ui.css', () => {
    for (const file of ['css/tokens.css', 'css/atom-ui.css']) {
      const shipped = fs.readFileSync(path.join(root, file), 'utf-8');
      expect(shipped, file).toContain('--atom-font-body-1:');
      expect(shipped, file).toContain('--atom-font-display:');
    }
  });
});
