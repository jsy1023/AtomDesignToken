import { describe, expect, it } from 'vitest';
import fs from 'fs';
import path from 'path';
import { BLOCKS_COLLECTION } from '../lib/data/blocks';
import { COMPONENT_TOKEN_MAPPINGS } from '../lib/data/componentTokens';
import { DURATION_TOKENS, EASING_TOKENS, MOTION_PATTERNS } from '../lib/data/motion';
import { PaletteTokenLayer } from '../lib/tokens/PaletteTokens';

/**
 * Block cards and component detail pages display token variable names
 * users copy into their project. Init's default is atom-CSS-only, so a
 * displayed name must resolve in the shipped css/atom-ui.css: either
 * defined there, or consumed as a var(--x, fallback) override hook.
 * Names like --atom-status-success / --atom-font-display / --accent-hover
 * existed only in site data, so copying them rendered nothing.
 */
describe('displayed token references', () => {
  const css = fs.readFileSync(path.join(process.cwd(), 'css/atom-ui.css'), 'utf-8');
  const defined = new Set([...css.matchAll(/(--[a-zA-Z0-9-]+)\s*:/g)].map((m) => m[1]));
  const hooks = new Set([...css.matchAll(/var\((--[a-zA-Z0-9-]+)\s*,/g)].map((m) => m[1]));

  it('every block tokensUsed name is defined in css/atom-ui.css', () => {
    const missing: string[] = [];
    for (const block of BLOCKS_COLLECTION) {
      for (const token of block.tokensUsed) {
        if (!defined.has(token)) missing.push(`${block.id}: ${token}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it('every component token mapping variable resolves in css/atom-ui.css', () => {
    const missing: string[] = [];
    for (const [id, mappings] of Object.entries(COMPONENT_TOKEN_MAPPINGS)) {
      for (const mapping of mappings) {
        const name = mapping.variable.match(/var\((--[a-zA-Z0-9-]+)\)/)?.[1];
        if (!name || (!defined.has(name) && !hooks.has(name))) {
          missing.push(`${id}: ${mapping.variable}`);
        }
      }
    }
    expect(missing).toEqual([]);
  });

  it('status token defaults match the approved AA fill colors', () => {
    // Fill contrast decision: success emerald.700, warning amber.700,
    // danger rose.600. The pre-decision 500-level hexes must not be
    // shown as current defaults.
    const stale = ['#10b981', '#f59e0b', '#f43f5e'];
    const shown: string[] = [];
    for (const [id, mappings] of Object.entries(COMPONENT_TOKEN_MAPPINGS)) {
      for (const mapping of mappings) {
        if (mapping.defaultValue && stale.includes(mapping.defaultValue)) {
          shown.push(`${id}: ${mapping.variable} ${mapping.defaultValue}`);
        }
      }
    }
    expect(shown).toEqual([]);
  });

  it('every /motion token is defined in css/atom-ui.css with the shown value', () => {
    // The /motion page displays --atom-duration-*/--atom-ease-* names and
    // values users copy; they must exist in the shipped CSS, not only in
    // site data, or copied transitions silently do nothing.
    const missing: string[] = [];
    for (const token of [...DURATION_TOKENS, ...EASING_TOKENS]) {
      const definedValue = css.match(
        new RegExp(`${token.variable.replace(/-/g, '\\-')}\\s*:\\s*([^;]+);`)
      )?.[1]?.trim();
      if (definedValue !== token.value) {
        missing.push(`${token.variable}: shown ${token.value}, css ${definedValue ?? 'missing'}`);
      }
    }
    for (const pattern of MOTION_PATTERNS) {
      for (const variable of [pattern.durationToken, pattern.easingToken]) {
        if (!defined.has(variable)) missing.push(`${pattern.id}: ${variable}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it('motion tokens live in the SSOT and survive registry regeneration', () => {
    const doc = JSON.parse(
      fs.readFileSync(path.join(process.cwd(), 'tokens/tokens.json'), 'utf-8')
    );
    const leaves = {
      ...doc.palette?.motion?.duration,
      ...doc.palette?.motion?.easing,
    };
    const shown = [...DURATION_TOKENS, ...EASING_TOKENS];
    expect(Object.values(leaves).map((leaf: any) => leaf.variable).sort()).toEqual(
      shown.map((token) => token.variable).sort()
    );
    // Regeneration from palette variables (studio save / build) must not
    // drop the motion section, and a base document without one is seeded.
    const preserved = PaletteTokenLayer.fromPaletteVariables([], doc.palette);
    expect(Object.keys(preserved.motion?.duration ?? {})).toHaveLength(DURATION_TOKENS.length);
    expect(Object.keys(preserved.motion?.easing ?? {})).toHaveLength(EASING_TOKENS.length);
    const seeded = PaletteTokenLayer.fromPaletteVariables([]);
    expect(seeded.motion?.duration?.normal?.variable).toBe('--atom-duration-normal');
    expect(seeded.motion?.easing?.standard?.variable).toBe('--atom-ease-standard');
  });
});
