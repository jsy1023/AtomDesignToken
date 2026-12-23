import path from 'path';
import { describe, expect, it } from 'vitest';
import { readTextFileSync } from './helpers/readText';

/**
 * Theme swap step of the prototype flow: applying a dark preset
 * (dark-cyber) to the mobile booking prototype left the BottomNav
 * active tab unreadable — activeText mapped to --atom-text-primary
 * (near-white in dark) while activeBackground stayed palette
 * gray-200 (near-white always), a 1.18:1 pair. Inactive tabs kept
 * palette gray-600 on the dark background (2.36:1). Component color
 * props bound to neutral palette steps must compile to the semantic
 * role tokens that follow the active theme, like gray-900/700/500
 * already did.
 */
const REPO = process.cwd();

describe('bottom-nav / nav colors follow the active theme', () => {
  const tokensCss = readTextFileSync(path.join(REPO, 'css/tokens.css'));
  const bundle = readTextFileSync(path.join(REPO, 'css/atom-ui.css'));

  it('maps the default active background to a theme-aware surface', () => {
    for (const css of [tokensCss, bundle]) {
      expect(css).toContain(
        '--atom-bottom-nav-default-activeBackground: var(--atom-border-subtle);',
      );
      expect(css).toContain(
        '--atom-nav-default-activeBackground: var(--atom-border-subtle);',
      );
    }
  });

  it('maps inactive tab text to the theme-aware secondary text role', () => {
    for (const css of [tokensCss, bundle]) {
      for (const variant of ['pills', 'segmented', 'default', 'tabs']) {
        expect(css).toContain(
          `--atom-bottom-nav-${variant}-textColor: var(--atom-text-secondary);`,
        );
        expect(css).toContain(
          `--atom-nav-${variant}-textColor: var(--atom-text-secondary);`,
        );
      }
    }
  });
});
