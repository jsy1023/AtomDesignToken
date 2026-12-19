import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { compileTokensToCss } from '../src/tokenCompiler';

const REPO = path.resolve(__dirname, '..');

// Universal semantic aliases the studio engine emits (lib/services/studioEngine.ts).
// Component CSS references some of them (e.g. --atom-primary-light for focus
// rings), so the shipped token CSS must define them too — otherwise those
// declarations are invalid and silently dropped in consumer projects.
const ALIASES: Record<string, string> = {
  '--atom-primary': '--atom-color-primary',
  '--atom-primary-hover': '--atom-color-primary-hover',
  '--atom-primary-light': '--atom-color-primary-subtle',
  '--atom-secondary': '--atom-color-secondary',
  '--atom-secondary-hover': '--atom-color-secondary-hover',
  '--atom-secondary-light': '--atom-color-secondary-subtle',
  '--atom-success': '--atom-color-success',
  '--atom-success-hover': '--atom-color-success-hover',
  '--atom-success-light': '--atom-color-success-subtle',
  '--atom-destructive': '--atom-color-danger',
  '--atom-destructive-hover': '--atom-color-danger-hover',
  '--atom-destructive-light': '--atom-color-danger-subtle',
  '--atom-warning': '--atom-color-warning',
  '--atom-warning-hover': '--atom-color-warning-hover',
  '--atom-warning-light': '--atom-color-warning-subtle',
  '--atom-status-success': '--atom-color-success',
  '--atom-status-danger': '--atom-color-danger',
  '--atom-status-warning': '--atom-color-warning',
};

function compiledCss(): string {
  const tokens = JSON.parse(fs.readFileSync(path.join(REPO, 'tokens/tokens.json'), 'utf-8'));
  return compileTokensToCss(tokens);
}

function blockVars(css: string, header: RegExp): Map<string, string> {
  const vars = new Map<string, string>();
  const match = css.match(header);
  if (!match) return vars;
  for (const decl of match[1].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
    vars.set(decl[1], decl[2].trim());
  }
  return vars;
}

describe('semantic alias variables in shipped token CSS', () => {
  it('defines every universal alias in :root pointing at its canonical token', () => {
    const root = blockVars(compiledCss(), /:root\s*\{([\s\S]*?)\n\}/);
    for (const [alias, canonical] of Object.entries(ALIASES)) {
      // --atom-primary may carry the active preset value directly instead.
      if (alias === '--atom-primary') {
        expect(root.has(alias), `${alias} defined in :root`).toBe(true);
      } else {
        expect(root.get(alias), `${alias} in :root`).toBe(`var(${canonical})`);
      }
    }
  });

  it('re-emits an alias in each theme preset that overrides its canonical token', () => {
    // A :root alias resolves against :root values and is inherited computed,
    // so a preset overriding the canonical token must also override the alias
    // or themed subtrees keep the default theme's alias color.
    const css = compiledCss();
    let checked = 0;
    for (const match of css.matchAll(/\[data-atom-theme="([^"]+)"\]\s*\{([^}]*)\}/g)) {
      const vars = new Map(
        [...match[2].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()])
      );
      for (const [alias, canonical] of Object.entries(ALIASES)) {
        if (vars.has(canonical)) {
          checked += 1;
          expect(vars.has(alias), `${match[1]} overrides ${canonical} but not ${alias}`).toBe(true);
        }
      }
    }
    expect(checked).toBeGreaterThan(0);
  });

  it('every fallback-less var() in css/base is defined in the shipped CSS', () => {
    const css = compiledCss();
    const defined = new Set([...css.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]));
    const baseDir = path.join(REPO, 'css/base');
    for (const file of fs.readdirSync(baseDir).filter((f) => f.endsWith('.css'))) {
      const source = fs.readFileSync(path.join(baseDir, file), 'utf-8');
      // Definitions inside base itself (e.g. scoped component vars) count.
      for (const decl of source.matchAll(/(--[\w-]+)\s*:/g)) defined.add(decl[1]);
    }
    const missing: string[] = [];
    for (const file of fs.readdirSync(baseDir).filter((f) => f.endsWith('.css'))) {
      const source = fs.readFileSync(path.join(baseDir, file), 'utf-8');
      for (const use of source.matchAll(/var\(\s*(--[\w-]+)\s*\)/g)) {
        if (!defined.has(use[1])) missing.push(`${file}: ${use[1]}`);
      }
    }
    expect(missing).toEqual([]);
  });
});
