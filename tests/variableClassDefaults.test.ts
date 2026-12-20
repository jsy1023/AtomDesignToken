import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const REPO = process.cwd();
const read = (p: string) => fs.readFileSync(path.join(REPO, p), 'utf8');

/**
 * Pattern audit (2026-12-19): Badge emits `atom-badge--${variable}` and
 * Input emits `atom-input--${variable}`, but the shipped CSS only styled
 * those classes through the studio engine's injected stylesheet. In a
 * consumer project (atom-ui.css only) `<Badge variable="success" />` —
 * the exact spelling the docs stage previews — rendered neutral, and
 * `<Input variable="error" />` set aria-invalid with no error border
 * (criteria 1, 2). The shipped CSS must carry default rules for every
 * documented variable value; studio-injected rules use higher
 * specificity (.atom-badge.atom-badge--x) so they still override.
 */
const BADGE_VARIABLES: Record<string, string> = {
  primary: '--atom-color-primary',
  active: '--atom-color-primary',
  secondary: '--atom-bg-secondary',
  neutral: '--atom-bg-secondary',
  success: '--atom-color-success',
  warning: '--atom-color-warning',
  destructive: '--atom-color-danger',
  danger: '--atom-color-danger',
  'sharp-neutral': '--atom-radius-sm',
};

function ruleBodies(css: string, selector: string): string[] {
  const bodies: string[] = [];
  const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of stripped.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
    const selectors = m[1].split(',').map((s) => s.trim());
    if (selectors.some((s) => s === selector || s.startsWith(`${selector}:`))) {
      bodies.push(m[2]);
    }
  }
  return bodies;
}

describe('variable class shipped defaults', () => {
  const surfaces = read('css/base/surfaces.css');
  const forms = read('css/base/forms.css');
  const bundle = read('css/atom-ui.css');

  for (const [variable, token] of Object.entries(BADGE_VARIABLES)) {
    it(`.atom-badge--${variable} is styled in css/base and the bundle`, () => {
      for (const css of [surfaces, bundle]) {
        const bodies = ruleBodies(css, `.atom-badge--${variable}`);
        expect(bodies.length, `.atom-badge--${variable} rule missing`).toBeGreaterThan(0);
        expect(bodies.join('\n')).toContain(token);
      }
    });
  }

  it('badge variable rules come after variant rules so variable wins', () => {
    const variantAt = surfaces.indexOf('.atom-badge-warning {');
    const variableAt = surfaces.indexOf('.atom-badge--primary');
    expect(variantAt).toBeGreaterThan(-1);
    expect(variableAt).toBeGreaterThan(variantAt);
  });

  it('.atom-input--error carries the error border in css/base and the bundle', () => {
    for (const css of [forms, bundle]) {
      const bodies = ruleBodies(css, '.atom-input--error');
      expect(bodies.length, '.atom-input--error rule missing').toBeGreaterThan(0);
      expect(bodies.join('\n')).toContain('border-color: var(--atom-destructive)');
    }
  });
});

/**
 * Same pattern, remaining surfaces (2026-12-19): Card surface-muted /
 * accent-brand, Navbar floating, and Sidebar pills/bordered/floating
 * variable classes were only styled by the studio engine's injected CSS.
 * The scoped token vars (--atom-card-surface-muted-*, ...) already ship
 * in tokens.css/atom-ui.css, but no shipped rule consumed them, so in a
 * consumer project the floating navbar had no pill radius, sidebar
 * variants kept the default tint with no active-item fill, and the two
 * card variables rendered as plain elevated cards. Rules mirror the
 * studio declarations at the same double-class specificity (utilities
 * later in the bundle must not override the variable background).
 */
const VARIABLE_SURFACES: Record<string, string[]> = {
  '.atom-card.atom-card--surface-muted': [
    'background-color: var(--atom-card-surface-muted-background)',
    'border-color: var(--atom-card-surface-muted-borderColor)',
    'border-radius: var(--atom-card-surface-muted-borderRadius)',
    'padding: var(--atom-card-surface-muted-padding)',
  ],
  '.atom-card.atom-card--accent-brand': [
    'background-color: var(--atom-card-accent-brand-background)',
    'border-color: var(--atom-card-accent-brand-borderColor)',
    'border-radius: var(--atom-card-accent-brand-borderRadius)',
    'padding: var(--atom-card-accent-brand-padding)',
  ],
  '.atom-navbar.atom-navbar--floating': [
    'background-color: var(--atom-navbar-floating-background)',
    'border-color: var(--atom-navbar-floating-borderColor)',
    'border-radius: var(--atom-navbar-floating-borderRadius)',
    'color: var(--atom-navbar-floating-textColor)',
  ],
  '.atom-sidebar.atom-sidebar--pills': [
    'background-color: var(--atom-sidebar-pills-background)',
    'border-color: var(--atom-sidebar-pills-borderColor)',
    'color: var(--atom-sidebar-pills-textColor)',
  ],
  '.atom-sidebar.atom-sidebar--bordered': [
    'background-color: var(--atom-sidebar-bordered-background)',
    'border-color: var(--atom-sidebar-bordered-borderColor)',
    'color: var(--atom-sidebar-bordered-textColor)',
  ],
  '.atom-sidebar.atom-sidebar--floating': [
    'background-color: var(--atom-sidebar-floating-background)',
    'border-color: var(--atom-sidebar-floating-borderColor)',
    'color: var(--atom-sidebar-floating-textColor)',
  ],
};

describe('card/navbar/sidebar variable class shipped defaults', () => {
  const surfaces = read('css/base/surfaces.css');
  const bundle = read('css/atom-ui.css');

  for (const [selector, declarations] of Object.entries(VARIABLE_SURFACES)) {
    it(`${selector} is styled in css/base and the bundle`, () => {
      for (const css of [surfaces, bundle]) {
        const bodies = ruleBodies(css, selector);
        expect(bodies.length, `${selector} rule missing`).toBeGreaterThan(0);
        for (const declaration of declarations) {
          expect(bodies.join('\n')).toContain(declaration);
        }
      }
    });
  }

  for (const variant of ['pills', 'bordered', 'floating']) {
    it(`sidebar ${variant} active item fill ships in css/base and the bundle`, () => {
      const selector = `.atom-sidebar.atom-sidebar--${variant} [aria-current="page"]`;
      for (const css of [surfaces, bundle]) {
        const bodies = ruleBodies(css, selector);
        expect(bodies.length, `${selector} rule missing`).toBeGreaterThan(0);
        expect(bodies.join('\n')).toContain(
          `background-color: var(--atom-sidebar-${variant}-activeBackground)`,
        );
        expect(bodies.join('\n')).toContain(
          `color: var(--atom-sidebar-${variant}-activeText)`,
        );
      }
    });
  }
});
