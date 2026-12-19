import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const REPO = process.cwd();
const read = (p: string) => fs.readFileSync(path.join(REPO, p), 'utf8');

/**
 * Pattern audit (2026-12-19): spacing utilities (.atom-u-p-4, -gap-1-5,
 * -mb-10, -space-y-3-5 ...) hardcoded the rem equivalent of the
 * --atom-space-* tokens, so --atom-space-1-5/3-5/10 had zero var()
 * references and changing any space token in the studio left every
 * utility-driven layout unchanged (SSOT violation, criteria 1-2).
 * A utility whose suffix names a space token must use that token;
 * size utilities (w/h) and non-token steps (0-5, 7, 9, 11...) stay.
 */
const TOKEN_PX: Record<string, number> = {
  '1': 4, '1-5': 6, '2': 8, '2-5': 10, '3': 12, '3-5': 14, '4': 16,
  '5': 20, '6': 24, '8': 32, '10': 40, '12': 48, '16': 64,
};
const SPACING = '(?:p|px|py|pt|pb|pl|pr|m|mx|my|mt|mb|ml|mr|gap|space-y|space-x)';

function spacingUtilities(css: string) {
  const out: { cls: string; step: string; body: string }[] = [];
  const re = new RegExp(
    `\\.(atom-u-(?:(?:sm|md|lg|xl)-)?${SPACING}-(${Object.keys(TOKEN_PX).sort((a, b) => b.length - a.length).join('|')}))(?![0-9-])[^{]*\\{([^}]*)\\}`,
    'g',
  );
  for (const m of css.matchAll(re)) out.push({ cls: m[1], step: m[2], body: m[3] });
  return out;
}

describe('spacing utilities are driven by --atom-space-* tokens', () => {
  const baseFiles = fs.readdirSync(path.join(REPO, 'css/base')).filter((f) => f.endsWith('.css')).sort();
  const baseCss = baseFiles.map((f) => read(`css/base/${f}`)).join('\n');
  const utils = spacingUtilities(baseCss);

  it('finds the spacing utility surface', () => {
    expect(utils.length).toBeGreaterThanOrEqual(60);
  });

  it('uses var(--atom-space-<step>) with no hardcoded rem/px equivalent', () => {
    const bad = utils.filter((u) => !u.body.includes(`var(--atom-space-${u.step})`) || /[0-9.]+(?:rem|px)/.test(u.body));
    expect(bad.map((u) => u.cls)).toEqual([]);
    // -var(--x) is invalid CSS; negatives must go through calc().
    expect(baseCss).not.toContain('-var(--atom-space-');
  });

  it('wires the previously unused space-1-5/3-5/10 tokens', () => {
    for (const step of ['1-5', '3-5', '10']) {
      expect(baseCss).toContain(`var(--atom-space-${step})`);
      expect(read('css/atom-ui.css')).toContain(`var(--atom-space-${step})`);
    }
  });

  it('keeps token values equal to the old hardcoded lengths (no visual change)', () => {
    const tokens = read('css/tokens.css');
    for (const [step, px] of Object.entries(TOKEN_PX)) {
      expect(tokens).toContain(`--atom-space-${step}: ${px}px;`);
    }
  });
});
