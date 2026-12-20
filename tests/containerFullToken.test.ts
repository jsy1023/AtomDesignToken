import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const REPO = process.cwd();
const read = (p: string) => fs.readFileSync(path.join(REPO, p), 'utf8');

/**
 * Pattern audit (2026-12-19): every container size class
 * (.atom-container-sm..2xl, .atom-u-max-w-container-sm..2xl) reads its
 * --atom-container-* token, but `full` hardcoded `max-width: 100%` in
 * css/base/layout.css, the .atom-u-max-w-container-full utility did not
 * exist, and Container size="full" fell back to the generic
 * .atom-u-max-w-full. So --atom-container-full had zero var() references
 * (tokens --cleanup "truly unused") and editing it in the studio changed
 * nothing (SSOT violation, criteria 1-2). The generic .atom-u-max-w-full
 * utility keeps its literal 100% definition, like .atom-u-w-full.
 */
const SIZES = ['sm', 'md', 'lg', 'xl', '2xl', 'full'];

describe('container sizes are driven by --atom-container-* tokens', () => {
  const layout = read('css/base/layout.css');
  const surfaces = read('css/base/surfaces.css');
  const bundle = read('css/atom-ui.css');

  it('wires every .atom-container-<size> class to its token', () => {
    for (const size of SIZES) {
      expect(layout).toContain(
        `.atom-container-${size} { max-width: var(--atom-container-${size}); }`,
      );
    }
  });

  it('wires every .atom-u-max-w-container-<size> utility to its token', () => {
    for (const size of SIZES) {
      expect(surfaces).toContain(
        `.atom-u-max-w-container-${size} { max-width:var(--atom-container-${size}); }`,
      );
    }
  });

  it('Container size="full" uses the container token utility', () => {
    expect(read('components/ui/Container.tsx')).toContain(
      "full: 'atom-u-max-w-container-full'",
    );
  });

  it('ships the full token reference in the bundle, value unchanged', () => {
    expect(bundle).toContain('var(--atom-container-full)');
    expect(read('css/tokens.css')).toContain('--atom-container-full: 100%;');
  });
});
