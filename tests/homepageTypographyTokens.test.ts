import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { PaletteTokenLayer } from '../lib/tokens/PaletteTokens';

const REPO = process.cwd();
const read = (p: string) => fs.readFileSync(path.join(REPO, p), 'utf-8');

/**
 * Homepage noslop brief Task 1: display type scale, readable measure and
 * section rhythm must be SSOT tokens (not per-page clamp/px hardcoding),
 * and heading/body classes carry Korean word-break + text-wrap defaults.
 */
describe('homepage typography / measure / section tokens', () => {
  const ssot = JSON.parse(read('tokens/tokens.json'));
  const bundle = read('css/atom-ui.css');
  const layout = read('css/base/layout.css');
  const surfaces = read('css/base/surfaces.css');

  it('registers fluid display scale tokens in the SSOT and bundle', () => {
    const display = ssot.palette.typography.display;
    for (const size of ['sm', 'md', 'lg']) {
      expect(display?.[size]?.$value, `display.${size}`).toMatch(/^clamp\(/);
      expect(display[size].variable).toBe(`--atom-typography-display-${size}`);
      expect(bundle).toContain(`--atom-typography-display-${size}: clamp(`);
    }
  });

  it('registers measure tokens (45ch / 65ch / 75ch)', () => {
    const measure = ssot.palette.layout.measure;
    expect(measure?.narrow?.$value).toBe('45ch');
    expect(measure?.base?.$value).toBe('65ch');
    expect(measure?.wide?.$value).toBe('75ch');
    for (const key of ['narrow', 'base', 'wide']) {
      expect(measure[key].variable).toBe(`--atom-measure-${key}`);
      expect(bundle).toContain(`--atom-measure-${key}:`);
    }
  });

  it('registers section rhythm tokens (48 / 80 / 112px)', () => {
    const section = ssot.palette.layout.section;
    expect(section?.sm?.$value).toBe('48px');
    expect(section?.md?.$value).toBe('80px');
    expect(section?.lg?.$value).toBe('112px');
    for (const key of ['sm', 'md', 'lg']) {
      expect(section[key].variable).toBe(`--atom-space-section-${key}`);
      expect(bundle).toContain(`--atom-space-section-${key}:`);
    }
  });

  it('display classes use the tokens with tight leading and keep-all/balance', () => {
    for (const size of ['sm', 'md', 'lg']) {
      const rule = layout.match(
        new RegExp(`\\.atom-display-${size}\\s*\\{([^}]*)\\}`),
      );
      expect(rule, `.atom-display-${size}`).not.toBeNull();
      expect(rule![1]).toContain(`font-size: var(--atom-typography-display-${size})`);
      expect(rule![1]).toContain('word-break: keep-all');
      expect(rule![1]).toContain('text-wrap: balance');
    }
  });

  it('heading classes keep Korean words whole; body classes wrap pretty', () => {
    for (const cls of ['atom-h1', 'atom-h2', 'atom-h3']) {
      const rule = layout.match(new RegExp(`\\.${cls}[^{]*\\{([^}]*)\\}`));
      expect(rule, cls).not.toBeNull();
      expect(rule![1]).toContain('word-break: keep-all');
      expect(rule![1]).toContain('text-wrap: balance');
    }
    for (const cls of ['atom-body-1', 'atom-body-2']) {
      const rule = layout.match(new RegExp(`\\.${cls}\\s*\\{([^}]*)\\}`));
      expect(rule, cls).not.toBeNull();
      expect(rule![1]).toContain('text-wrap: pretty');
    }
  });

  it('measure classes cap line length with the measure tokens', () => {
    for (const key of ['narrow', 'base', 'wide']) {
      expect(layout).toContain(
        `.atom-measure-${key} { max-width: var(--atom-measure-${key}); }`,
      );
    }
  });

  it('studio registry round-trip preserves the homepage token groups', () => {
    // A studio save rebuilds the palette from palette variables; groups
    // the studio does not edit must survive instead of being dropped.
    const preserved = PaletteTokenLayer.fromPaletteVariables([], ssot.palette);
    expect(preserved.typography.display?.md?.$value).toMatch(/^clamp\(/);
    expect(preserved.layout.measure?.base?.$value).toBe('65ch');
    expect(preserved.layout.section?.lg?.$value).toBe('112px');
  });

  it('section spacing classes reach the section rhythm tokens on desktop', () => {
    for (const key of ['sm', 'md', 'lg']) {
      expect(surfaces).toContain(
        `.atom-section-${key} { padding-top: var(--atom-space-section-${key}); padding-bottom: var(--atom-space-section-${key}); }`,
      );
    }
  });
});
