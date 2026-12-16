import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { compileTokensToCss } from '../src/tokenCompiler';

const REPO = path.resolve(__dirname, '..');
const SEMANTIC = [
  '--atom-bg-muted', '--atom-bg-primary', '--atom-bg-secondary', '--atom-bg-surface',
  '--atom-border-strong', '--atom-border-subtle',
  '--atom-color-danger', '--atom-color-danger-hover', '--atom-color-danger-subtle',
  '--atom-color-destructive',
  '--atom-color-primary', '--atom-color-primary-hover', '--atom-color-primary-subtle',
  '--atom-color-secondary', '--atom-color-secondary-hover', '--atom-color-secondary-subtle',
  '--atom-color-success', '--atom-color-success-hover', '--atom-color-success-subtle',
  '--atom-color-warning', '--atom-color-warning-hover', '--atom-color-warning-subtle',
  '--atom-text-muted', '--atom-text-primary', '--atom-text-secondary',
];

function themeBlocks(css: string): Map<string, Set<string>> {
  const blocks = new Map<string, Set<string>>();
  for (const match of css.matchAll(/\[data-atom-theme="([^"]+)"\]\s*\{([^}]*)\}/g)) {
    blocks.set(match[1], new Set([...match[2].matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1])));
  }
  return blocks;
}

describe('dark mode semantic token completeness', () => {
  it('every theme preset (incl. dark) defines every semantic color token', () => {
    const tokens = JSON.parse(fs.readFileSync(path.join(REPO, 'tokens/tokens.json'), 'utf-8'));
    const css = compileTokensToCss(tokens);
    const blocks = themeBlocks(css);
    expect(blocks.size).toBeGreaterThan(0);
    const darkIds = Object.values(tokens.theme.presets as Record<string, { id: string; mode?: string }>)
      .filter((p) => p.mode === 'dark').map((p) => p.id);
    expect(darkIds.length).toBeGreaterThan(0);
    for (const [id, vars] of blocks) {
      for (const token of SEMANTIC) {
        expect(vars.has(token), `${id} missing ${token}`).toBe(true);
      }
    }
    for (const id of darkIds) expect(blocks.has(id), `dark theme ${id} compiled`).toBe(true);
  });
});
