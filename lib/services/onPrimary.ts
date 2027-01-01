// WCAG on-primary text color: given a theme's primary fill, pick the
// readable foreground (#ffffff vs #111111) by relative luminance /
// contrast ratio instead of assuming the page background works on top of
// every brand color. A light primary (yellow, pastel) gets dark text; a
// saturated dark primary keeps white text.

export const ON_PRIMARY_LIGHT = '#ffffff'; // atom-ignore: contrast-computation endpoint, must stay a raw hex value
export const ON_PRIMARY_DARK = '#111111'; // atom-ignore: contrast-computation endpoint, must stay a raw hex value

function parseHex(hex: string): [number, number, number] | null {
  const match = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) return null;
  const body = match[1].length === 3
    ? match[1].split('').map((c) => c + c).join('')
    : match[1];
  return [
    parseInt(body.slice(0, 2), 16),
    parseInt(body.slice(2, 4), 16),
    parseInt(body.slice(4, 6), 16),
  ];
}

/** WCAG 2.x relative luminance of a hex color (0 black .. 1 white).
 * Returns null for a value that is not a hex color. */
export function relativeLuminance(hex: string): number | null {
  const rgb = parseHex(hex);
  if (!rgb) return null;
  const [r, g, b] = rgb.map((channel) => {
    const srgb = channel / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio between two hex colors (1 .. 21). */
export function contrastRatio(a: string, b: string): number | null {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  if (la === null || lb === null) return null;
  const [lighter, darker] = la >= lb ? [la, lb] : [lb, la];
  return (lighter + 0.05) / (darker + 0.05);
}

/** The readable text color on top of `primary`: whichever of
 * #ffffff / #111111 has the higher WCAG contrast against it.
 * Non-hex primaries fall back to white (previous behavior). */
export function onPrimaryColor(primary: string): string {
  const withWhite = contrastRatio(primary, ON_PRIMARY_LIGHT);
  const withDark = contrastRatio(primary, ON_PRIMARY_DARK);
  if (withWhite === null || withDark === null) return ON_PRIMARY_LIGHT;
  const best = withDark > withWhite ? ON_PRIMARY_DARK : ON_PRIMARY_LIGHT;
  if (Math.max(withWhite, withDark) >= 4.5) return best;
  // Narrow mid-luminance band (#777777: white 4.48:1, #111111 4.22:1)
  // misses AA with both endpoints while pure black passes.
  const black = '#000000'; // atom-ignore: contrast endpoint, must stay a raw hex value
  const withBlack = contrastRatio(primary, black);
  return withBlack !== null && withBlack > Math.max(withWhite, withDark)
    ? black
    : best;
}
