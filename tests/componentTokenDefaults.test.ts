import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { compileTokensToCss } from '../src/tokenCompiler';

const REPO = path.resolve(__dirname, '..');

// Component token tables (lib/data/componentTokens.ts) document variables
// consumers can copy, e.g. var(--atom-btn-px). Those variables were only
// emitted by the studio theme engine, never by the shipped token CSS, so a
// consumer using the documented variable got an invalid declaration. The
// shipped CSS must define every documented component variable, with the
// same default the component CSS fallbacks already use (no visual change).
const DEFAULTS: Record<string, string> = {
  '--atom-btn-py': '0.55rem',
  '--atom-btn-px': '1rem',
  '--atom-btn-py-sm': '4px',
  '--atom-btn-px-sm': '10px',
  '--atom-btn-py-lg': '12px',
  '--atom-btn-px-lg': '24px',
  '--atom-overlay-backdrop': 'rgb(0 0 0 / 0.5)',
};

function compiledCss(): string {
  const tokens = JSON.parse(fs.readFileSync(path.join(REPO, 'tokens/tokens.json'), 'utf-8'));
  return compileTokensToCss(tokens);
}

describe('documented component token defaults in shipped token CSS', () => {
  it('defines every variable documented in componentTokens.ts', () => {
    const css = compiledCss();
    const defined = new Set(
      [...css.matchAll(/(--atom-[\w-]+)\s*:/g)].map((m) => m[1])
    );
    const table = fs.readFileSync(path.join(REPO, 'lib/data/componentTokens.ts'), 'utf-8');
    const documented = [...new Set([...table.matchAll(/var\((--atom-[\w-]+)\)/g)].map((m) => m[1]))];
    expect(documented.length).toBeGreaterThan(0);
    for (const variable of documented) {
      expect(defined.has(variable), `${variable} defined in shipped token CSS`).toBe(true);
    }
  });

  it('emits component defaults equal to the existing CSS fallbacks', () => {
    const css = compiledCss();
    for (const [variable, value] of Object.entries(DEFAULTS)) {
      expect(css, `${variable}: ${value}`).toContain(`  ${variable}: ${value};`);
    }
  });
});
