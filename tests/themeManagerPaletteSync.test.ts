import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  MODE_SURFACE_PALETTE,
  QUICK_BRAND_SWATCHES,
} from '../components/studio/themeManager/themeManagerConstants';

// The studio writes paletteBindings (token ids) into the SSOT, so the
// resolved CSS comes from the palette tokens. The parallel `colors` hex
// values drive previews/swatches. If a hex disagrees with its bound token,
// the user previews one color and ships another.
function paletteValues(): Map<string, string> {
  const css = readFileSync(join(process.cwd(), 'css/tokens.css'), 'utf8');
  const values = new Map<string, string>();
  for (const match of css.matchAll(/(--atom-palette-[a-z0-9-]+):\s*(#[0-9a-fA-F]{6});/g)) {
    if (!values.has(match[1])) values.set(match[1], match[2].toLowerCase());
  }
  return values;
}

describe('studio theme manager palette sync', () => {
  it('quick brand swatch hexes match their bound palette tokens', () => {
    const palette = paletteValues();
    const mismatches: string[] = [];
    for (const sw of QUICK_BRAND_SWATCHES) {
      const pairs: Array<[string, string]> = [
        [sw.paletteId, sw.hex],
        [sw.hoverId, sw.hover],
        [sw.lightId, sw.light],
      ];
      for (const [token, hex] of pairs) {
        if (palette.get(token) !== hex.toLowerCase()) {
          mismatches.push(`${sw.name} ${token}=${palette.get(token)} vs hex ${hex}`);
        }
      }
    }
    expect(mismatches).toEqual([]);
  });

  it('mode toggle surface hexes match their bound palette tokens', () => {
    const palette = paletteValues();
    const mismatches: string[] = [];
    for (const mode of ['light', 'dark'] as const) {
      for (const [key, entry] of Object.entries(MODE_SURFACE_PALETTE[mode])) {
        if (palette.get(entry.token) !== entry.hex.toLowerCase()) {
          mismatches.push(`${mode}.${key} ${entry.token}=${palette.get(entry.token)} vs hex ${entry.hex}`);
        }
      }
    }
    expect(mismatches).toEqual([]);
  });
});
