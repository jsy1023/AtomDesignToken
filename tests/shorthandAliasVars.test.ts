import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { compileTokensToCss } from '../src/tokenCompiler';

const REPO = path.resolve(__dirname, '..');

// Shorthand (non --atom-*) aliases that shipped code and tooling emit:
// site/guide/pattern components use bg-(--bg-tertiary), bg-[var(--bg-card)]
// and gap-(--space-4), and `atomsystem refactor --fix` rewrites consumer
// code to bg-(--bg-tertiary), p-(--space-4) and rounded-(--radius-xl).
// None of those variables were defined in the shipped token CSS, so every
// such declaration was invalid and silently dropped.
const ALIASES: Record<string, string> = {
  '--bg-primary': '--atom-bg-primary',
  '--bg-secondary': '--atom-bg-secondary',
  '--bg-tertiary': '--atom-bg-muted',
  '--bg-card': '--atom-bg-surface',
  '--text-primary': '--atom-text-primary',
  '--text-secondary': '--atom-text-secondary',
  '--text-muted': '--atom-text-muted',
  '--border-subtle': '--atom-border-subtle',
  '--border-strong': '--atom-border-strong',
  '--space-1': '--atom-space-1',
  '--space-2': '--atom-space-2',
  '--space-3': '--atom-space-3',
  '--space-4': '--atom-space-4',
  '--space-5': '--atom-space-5',
  '--space-6': '--atom-space-6',
  '--space-8': '--atom-space-8',
  '--space-10': '--atom-space-10',
  '--space-12': '--atom-space-12',
  '--space-16': '--atom-space-16',
  '--radius-none': '--atom-radius-none',
  '--radius-xs': '--atom-radius-xs',
  '--radius-sm': '--atom-radius-sm',
  '--radius-md': '--atom-radius-md',
  '--radius-lg': '--atom-radius-lg',
  '--radius-xl': '--atom-radius-xl',
  '--radius-full': '--atom-radius-full',
  '--radius-2xl': '--atom-radius-2xl',
};

function compiledCss(): string {
  const tokens = JSON.parse(fs.readFileSync(path.join(REPO, 'tokens/tokens.json'), 'utf-8'));
  return compileTokensToCss(tokens);
}

function blockVars(body: string): Map<string, string> {
  return new Map(
    [...body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()])
  );
}

describe('shorthand alias variables in shipped token CSS', () => {
  it('defines every shorthand alias in :root', () => {
    const css = compiledCss();
    const root = blockVars(css.match(/:root\s*\{([\s\S]*?)\n\}/)?.[1] ?? '');
    for (const [alias, canonical] of Object.entries(ALIASES)) {
      expect(root.has(alias), `${alias} defined in :root`).toBe(true);
      const value = root.get(alias);
      // Color aliases may carry the active preset's resolved value instead
      // of the var() reference; spacing/radius aliases must reference the
      // canonical token so studio edits flow through.
      if (alias.startsWith('--space-') || alias.startsWith('--radius-')) {
        expect(value, `${alias} in :root`).toBe(`var(${canonical})`);
      }
      // Color aliases: the active preset appended to :root may resolve the
      // value directly (e.g. --bg-primary: var(--atom-palette-white)).
    }
  });

  it('re-emits bg aliases in presets that override their canonical token', () => {
    const css = compiledCss();
    let checked = 0;
    for (const match of css.matchAll(/\[data-atom-theme="([^"]+)"\]\s*\{([^}]*)\}/g)) {
      const vars = blockVars(match[2]);
      for (const alias of ['--bg-tertiary', '--bg-card']) {
        if (vars.has(ALIASES[alias])) {
          checked += 1;
          expect(vars.has(alias), `${match[1]} overrides ${ALIASES[alias]} but not ${alias}`).toBe(true);
        }
      }
    }
    expect(checked).toBeGreaterThan(0);
  });

  it('every variable refactor --fix emits is defined in the shipped CSS', () => {
    const defined = new Set([...compiledCss().matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]));
    const engine = fs.readFileSync(path.join(REPO, 'src/refactorEngine.ts'), 'utf-8');
    const missing: string[] = [];
    for (const replacement of engine.matchAll(/replacement:\s*'([^']+)'/g)) {
      for (const use of replacement[1].matchAll(/\(--[\w-]+\)|var\((--[\w-]+)\)/g)) {
        const variable = use[1] ?? use[0].slice(1, -1);
        if (!defined.has(variable)) missing.push(variable);
      }
    }
    expect([...new Set(missing)]).toEqual([]);
  });
});
