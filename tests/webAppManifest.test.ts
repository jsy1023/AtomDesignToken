import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import manifest from '../app/manifest';
import { SITE_THEME_COLORS } from '../lib/i18n/appIdentity';
import {
  DARK_SURFACE_COLORS,
  DEFAULT_THEME_CONFIG,
} from '../lib/data/themeEditorDefaults';

const root = process.cwd();

// Social/SEO metadata exists, but there is no web app manifest, no
// theme-color, and only a 16px favicon: mobile browsers and
// add-to-home-screen fall back to defaults that ignore the site's
// light/dark surfaces and brand mark.
describe('web app manifest and theme color', () => {
  it('manifest names the app and starts at the default locale', () => {
    const value = manifest();
    expect(value.name).toBe('AtomDesignToken');
    expect(value.short_name).toBe('AtomDesignToken');
    expect(value.start_url).toBe('/ko');
    expect(value.scope).toBe('/');
    expect(value.display).toBe('standalone');
    expect(value.lang).toBe('ko');
    expect(value.description).toBeTruthy();
  });

  it('manifest colors match the default light/dark surfaces', () => {
    expect(SITE_THEME_COLORS.light).toBe(DEFAULT_THEME_CONFIG.color.bgPrimary);
    expect(SITE_THEME_COLORS.dark).toBe(DARK_SURFACE_COLORS.bgPrimary);
    const value = manifest();
    expect(value.background_color).toBe(SITE_THEME_COLORS.light);
    expect(value.theme_color).toBe(SITE_THEME_COLORS.light);
  });

  it('manifest icons cover 192 and 512 maskable sizes', () => {
    const icons = manifest().icons ?? [];
    expect(icons).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ src: '/icons/192', sizes: '192x192', type: 'image/png' }),
        expect.objectContaining({ src: '/icons/512', sizes: '512x512', type: 'image/png' }),
      ]),
    );
    for (const size of [192, 512]) {
      const purposes = icons
        .filter((icon) => icon.src === `/icons/${size}`)
        .map((icon) => icon.purpose);
      expect(purposes).toEqual(expect.arrayContaining(['any', 'maskable']));
    }
  });

  it('icon routes render the shared brand mark at each size', () => {
    for (const file of [
      'app/icon.tsx',
      'app/apple-icon.tsx',
      'app/icons/[size]/route.tsx',
    ]) {
      const source = fs.readFileSync(path.join(root, file), 'utf8');
      expect(source, file).toContain('renderAppIcon');
    }
    const helper = fs.readFileSync(
      path.join(root, 'lib/i18n/appIdentity.tsx'),
      'utf8',
    );
    expect(helper).toContain('ImageResponse');
    expect(helper).not.toMatch(/linear-gradient|boxShadow/);
    // Accent mirrors the palette token satori cannot read as a CSS var.
    const css = fs.readFileSync(path.join(root, 'css/atom-ui.css'), 'utf8');
    const blue600 = css.match(/--atom-palette-blue-600:\s*(#[0-9a-f]+)/)?.[1];
    expect(helper).toContain(blue600);
  });

  it('locale layout exports light/dark theme-color viewport', () => {
    const layout = fs.readFileSync(
      path.join(root, 'app/[locale]/layout.tsx'),
      'utf8',
    );
    expect(layout).toContain('export const viewport');
    expect(layout).toContain('SITE_THEME_COLORS.light');
    expect(layout).toContain('SITE_THEME_COLORS.dark');
    expect(layout).toContain('prefers-color-scheme: dark');
  });
});
