import { ImageResponse } from 'next/og';
import {
  DARK_SURFACE_COLORS,
  DEFAULT_THEME_CONFIG,
} from '../data/themeEditorDefaults';

/**
 * App identity for mobile browsers and add-to-home-screen.
 *
 * SEO/social metadata existed, but there was no web app manifest, no
 * theme-color, and only a 16px favicon, so browser chrome and home
 * screen installs fell back to defaults unrelated to the site's
 * light/dark surfaces or brand mark. Theme colors derive from the same
 * default surface values the theme editor applies, so they cannot
 * drift from what the page actually paints.
 */
export const SITE_THEME_COLORS = {
  light: DEFAULT_THEME_CONFIG.color.bgPrimary,
  dark: DARK_SURFACE_COLORS.bgPrimary,
} as const;

// atom-ignore-start: satori cannot resolve var(--atom-*); values mirror
// the palette tokens and tests/webAppManifest.test.ts pins them to CSS.
const ICON_COLORS = {
  background: '#1b64da', // --atom-palette-blue-600
  foreground: '#ffffff', // --atom-palette-white
} as const;
// atom-ignore-end

/**
 * Flat brand mark: solid primary square with a white "A", matching the
 * square in the social preview image. The glyph stays inside the
 * maskable safe zone (center 80%) so platform masks never crop it.
 */
export function renderAppIcon(size: number): ImageResponse {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: ICON_COLORS.background,
          color: ICON_COLORS.foreground,
          fontFamily: 'sans-serif',
          fontSize: Math.round(size * 0.52),
          fontWeight: 700,
          lineHeight: 1,
        }}
      >
        A
      </div>
    ),
    { width: size, height: size },
  );
}
