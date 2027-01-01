// WCAG contrast audit over SSOT tokens: resolve DTCG references to hex,
// compute relative-luminance contrast for semantic text/surface pairs.
export interface ContrastPair { foreground: string; background: string; fg: string; bg: string; ratio: number; aa: boolean; aaa: boolean }
/** Parse every hex form CSS accepts (#rgb, #rgba, #rrggbb, #rrggbbaa).
 *  The compiler emits these verbatim, so judging only 6-digit hex treated
 *  a #fff fill as black luminance: white text on it reported 21:1 AA and
 *  the preset compiler picked white on-primary text for a white fill. */
export function parseHexColor(hex: string): { rgb: [number,number,number]; alpha: number } | null {
  const m = hex.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i);
  if (!m) return null;
  const body = m[1].length <= 4 ? m[1].split('').map((c) => c + c).join('') : m[1];
  const n = parseInt(body.slice(0, 6), 16);
  return {
    rgb: [(n>>16)&255,(n>>8)&255,n&255],
    alpha: body.length === 8 ? parseInt(body.slice(6, 8), 16) / 255 : 1,
  };
}

// Packed name:hex pairs (the object-literal form pushed the main bundle
// over its size cap); tokenValueAudit reuses the name list from here so
// the 148 names ship once.
const NAMED_HEX =
  'aliceblue:f0f8ff,antiquewhite:faebd7,aqua:00ffff,aquamarine:7fffd4,azure:f0ffff,beige:f5f5dc,' +
  'bisque:ffe4c4,black:000000,blanchedalmond:ffebcd,blue:0000ff,blueviolet:8a2be2,brown:a52a2a,' +
  'burlywood:deb887,cadetblue:5f9ea0,chartreuse:7fff00,chocolate:d2691e,coral:ff7f50,' +
  'cornflowerblue:6495ed,cornsilk:fff8dc,crimson:dc143c,cyan:00ffff,darkblue:00008b,darkcyan:008b8b,' +
  'darkgoldenrod:b8860b,darkgray:a9a9a9,darkgreen:006400,darkgrey:a9a9a9,darkkhaki:bdb76b,' +
  'darkmagenta:8b008b,darkolivegreen:556b2f,darkorange:ff8c00,darkorchid:9932cc,darkred:8b0000,' +
  'darksalmon:e9967a,darkseagreen:8fbc8f,darkslateblue:483d8b,darkslategray:2f4f4f,' +
  'darkslategrey:2f4f4f,darkturquoise:00ced1,darkviolet:9400d3,deeppink:ff1493,deepskyblue:00bfff,' +
  'dimgray:696969,dimgrey:696969,dodgerblue:1e90ff,firebrick:b22222,floralwhite:fffaf0,' +
  'forestgreen:228b22,fuchsia:ff00ff,gainsboro:dcdcdc,ghostwhite:f8f8ff,gold:ffd700,' +
  'goldenrod:daa520,gray:808080,green:008000,greenyellow:adff2f,grey:808080,honeydew:f0fff0,' +
  'hotpink:ff69b4,indianred:cd5c5c,indigo:4b0082,ivory:fffff0,khaki:f0e68c,lavender:e6e6fa,' +
  'lavenderblush:fff0f5,lawngreen:7cfc00,lemonchiffon:fffacd,lightblue:add8e6,lightcoral:f08080,' +
  'lightcyan:e0ffff,lightgoldenrodyellow:fafad2,lightgray:d3d3d3,lightgreen:90ee90,lightgrey:d3d3d3,' +
  'lightpink:ffb6c1,lightsalmon:ffa07a,lightseagreen:20b2aa,lightskyblue:87cefa,' +
  'lightslategray:778899,lightslategrey:778899,lightsteelblue:b0c4de,lightyellow:ffffe0,lime:00ff00,' +
  'limegreen:32cd32,linen:faf0e6,magenta:ff00ff,maroon:800000,mediumaquamarine:66cdaa,' +
  'mediumblue:0000cd,mediumorchid:ba55d3,mediumpurple:9370db,mediumseagreen:3cb371,' +
  'mediumslateblue:7b68ee,mediumspringgreen:00fa9a,mediumturquoise:48d1cc,mediumvioletred:c71585,' +
  'midnightblue:191970,mintcream:f5fffa,mistyrose:ffe4e1,moccasin:ffe4b5,navajowhite:ffdead,' +
  'navy:000080,oldlace:fdf5e6,olive:808000,olivedrab:6b8e23,orange:ffa500,orangered:ff4500,' +
  'orchid:da70d6,palegoldenrod:eee8aa,palegreen:98fb98,paleturquoise:afeeee,palevioletred:db7093,' +
  'papayawhip:ffefd5,peachpuff:ffdab9,peru:cd853f,pink:ffc0cb,plum:dda0dd,powderblue:b0e0e6,' +
  'purple:800080,rebeccapurple:663399,red:ff0000,rosybrown:bc8f8f,royalblue:4169e1,' +
  'saddlebrown:8b4513,salmon:fa8072,sandybrown:f4a460,seagreen:2e8b57,seashell:fff5ee,sienna:a0522d,' +
  'silver:c0c0c0,skyblue:87ceeb,slateblue:6a5acd,slategray:708090,slategrey:708090,snow:fffafa,' +
  'springgreen:00ff7f,steelblue:4682b4,tan:d2b48c,teal:008080,thistle:d8bfd8,tomato:ff6347,' +
  'turquoise:40e0d0,violet:ee82ee,wheat:f5deb3,white:ffffff,whitesmoke:f5f5f5,yellow:ffff00,' +
  'yellowgreen:9acd32';
export const CSS_NAMED_COLOR_NAMES: string[] = NAMED_HEX.split(',').map(
  (entry) => entry.slice(0, entry.indexOf(':')),
);
const NAMED_RGB: Record<string, [number, number, number]> = Object.fromEntries(
  NAMED_HEX.split(',').map((entry) => {
    const [name, hex] = entry.split(':');
    return [name, parseHexColor(`#${hex}`)!.rgb];
  }),
);
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
function channel(part: string): number | null {
  if (part === 'none') return 0;
  const m = part.match(/^(-?\d*\.?\d+)(%)?$/);
  if (!m) return null;
  const n = Number(m[1]);
  return clamp(m[2] ? (n / 100) * 255 : n, 0, 255);
}
function percent(part: string): number | null {
  if (part === 'none') return 0;
  const m = part.match(/^(-?\d*\.?\d+)%$/);
  return m ? clamp(Number(m[1]) / 100, 0, 1) : null;
}
function alphaValue(part: string | undefined): number | null {
  if (part === undefined) return 1;
  if (part === 'none') return 1;
  const pct = percent(part);
  if (pct !== null) return pct;
  return /^-?\d*\.?\d+$/.test(part) ? clamp(Number(part), 0, 1) : null;
}
function hueValue(part: string): number | null {
  if (part === 'none') return 0;
  const m = part.match(/^(-?\d*\.?\d+)(deg|rad|grad|turn)?$/);
  if (!m) return null;
  const n = Number(m[1]);
  const deg = m[2] === 'rad' ? (n * 180) / Math.PI
    : m[2] === 'grad' ? n * 0.9
    : m[2] === 'turn' ? n * 360 : n;
  return ((deg % 360) + 360) % 360;
}
function hslRgb(h: number, sat: number, light: number): [number, number, number] {
  const c = (1 - Math.abs(2 * light - 1)) * sat;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = light - c / 2;
  const seg: [number, number, number] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0]
    : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return seg.map((v) => Math.round((v + m) * 255)) as [number, number, number];
}
type RgbTuple = [number, number, number];
const clamp01 = (n: number) => clamp(n, 0, 1);
function gammaEncode(linear: RgbTuple): RgbTuple {
  return linear.map((v) => {
    const c = clamp01(v);
    const s = c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
    return Math.round(clamp01(s) * 255);
  }) as RgbTuple;
}
function gammaDecode(rgb: RgbTuple): RgbTuple {
  return rgb.map((v) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  }) as RgbTuple;
}
function matVec(m: number[][], v: RgbTuple): RgbTuple {
  return m.map((row) => row[0] * v[0] + row[1] * v[1] + row[2] * v[2]) as RgbTuple;
}
// Oklab (Ottosson matrices) <-> sRGB, for oklab()/oklch()/color-mix(in oklab).
function oklabToRgb(L: number, a: number, b: number): RgbTuple {
  const l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3);
  const m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3);
  const s = Math.pow(L - 0.0894841775 * a - 1.291485548 * b, 3);
  return gammaEncode([
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ]);
}
function rgbToOklab(rgb: RgbTuple): RgbTuple {
  const [r, g, b] = gammaDecode(rgb);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}
// CIE Lab/LCH are D50 in CSS; XYZ D50 -> linear sRGB (CSS Color 4 matrix).
function labToRgb(lPct: number, a: number, b: number): RgbTuple {
  const fy = (lPct + 16) / 116;
  const fx = fy + a / 500;
  const fz = fy - b / 200;
  const eps = 216 / 24389;
  const kap = 24389 / 27;
  const inv = (t: number) => (Math.pow(t, 3) > eps ? Math.pow(t, 3) : (116 * t - 16) / kap);
  const xyz: RgbTuple = [
    inv(fx) * 0.9642,
    lPct > kap * eps ? Math.pow(fy, 3) : lPct / kap,
    inv(fz) * 0.8251,
  ];
  return gammaEncode(matVec([
    [3.1338561, -1.6168667, -0.4906146],
    [-0.9787684, 1.9161415, 0.033454],
    [0.0719453, -0.2289914, 1.4052427],
  ], xyz));
}
/** Number, or percentage scaled so 100% = pctScale; `none` counts as 0. */
function numOrPct(part: string, pctScale: number): number | null {
  if (part === 'none') return 0;
  const m = part.match(/^(-?\d*\.?\d+)(%)?$/);
  if (!m) return null;
  return m[2] ? (Number(m[1]) / 100) * pctScale : Number(m[1]);
}
function splitTopLevel(args: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = '';
  for (const ch of args) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; } else cur += ch;
  }
  out.push(cur.trim());
  return out;
}
/** color-mix(in srgb|srgb-linear|oklab, c1 [p%], c2 [p%]) with
 *  premultiplied-alpha mixing per CSS Color 5. Other interpolation
 *  spaces (hue-bearing ones especially) stay unjudgeable. */
function parseColorMix(args: string): { rgb: RgbTuple; alpha: number } | null {
  const parts = splitTopLevel(args);
  if (parts.length !== 3) return null;
  const space = parts[0].match(/^in\s+(srgb|srgb-linear|oklab)$/)?.[1];
  if (!space) return null;
  const parsed: { color: { rgb: RgbTuple; alpha: number }; pct: number | null }[] = [];
  for (const part of parts.slice(1)) {
    const m = part.match(/^([\s\S]*?)(?:\s+(-?\d*\.?\d+)%)?$/);
    if (!m || !m[1].trim()) return null;
    const color = parseCssColor(m[1].trim());
    if (!color) return null;
    parsed.push({ color, pct: m[2] === undefined ? null : Number(m[2]) });
  }
  let [p1, p2] = [parsed[0].pct, parsed[1].pct];
  if (p1 === null && p2 === null) { p1 = 50; p2 = 50; }
  if (p1 === null) p1 = 100 - p2!;
  if (p2 === null) p2 = 100 - p1;
  const sum = p1 + p2;
  if (sum <= 0) return null;
  const w1 = p1 / sum;
  const w2 = p2 / sum;
  const alphaMult = Math.min(sum, 100) / 100;
  const [c1, c2] = [parsed[0].color, parsed[1].color];
  const alpha = (c1.alpha * w1 + c2.alpha * w2) * alphaMult;
  const denom = c1.alpha * w1 + c2.alpha * w2;
  const mix = (x: RgbTuple, y: RgbTuple): RgbTuple =>
    x.map((v, i) => (denom > 0 ? (v * c1.alpha * w1 + y[i] * c2.alpha * w2) / denom : 0)) as RgbTuple;
  if (space === 'oklab') {
    const mixed = mix(rgbToOklab(c1.rgb), rgbToOklab(c2.rgb));
    return { rgb: oklabToRgb(mixed[0], mixed[1], mixed[2]), alpha };
  }
  if (space === 'srgb-linear') {
    return { rgb: gammaEncode(mix(gammaDecode(c1.rgb), gammaDecode(c2.rgb))), alpha };
  }
  return { rgb: mix(c1.rgb, c2.rgb).map((n) => Math.round(n)) as RgbTuple, alpha };
}
/** Parse the CSS color forms a token value may carry: every hex form,
 *  rgb()/rgba(), hsl()/hsla(), hwb(), lab()/lch(), oklab()/oklch(),
 *  color(srgb|srgb-linear|display-p3), color-mix(in srgb|srgb-linear|oklab),
 *  transparent and every CSS named color (the same set the token value
 *  audit accepts). The token value audit accepts these and the compiler emits
 *  them verbatim, so judging only #-hex dropped a white rgb() primary
 *  from the contrast audit entirely — AA reported over white-on-white
 *  button text — and hex-only guards in live theme / Figma emission
 *  skipped on-fill derivation for the same fills — and a dark oklch()
 *  primary with white text reported a false 1:1 AA failure while a white
 *  oklch() fill kept white on-fill text. Context-dependent forms this
 *  cannot judge (var(), light-dark(), currentcolor, calc() channels)
 *  return null; callers must treat that as unjudgeable, never as passing. */
export function parseCssColor(value: string): { rgb: [number, number, number]; alpha: number } | null {
  const v = value.trim().toLowerCase();
  const hex = parseHexColor(v);
  if (hex) return hex;
  if (v === 'transparent') return { rgb: [0, 0, 0], alpha: 0 };
  if (NAMED_RGB[v]) return { rgb: NAMED_RGB[v], alpha: 1 };
  const mix = v.match(/^color-mix\(([\s\S]+)\)$/);
  if (mix) return parseColorMix(mix[1]);
  const fn = v.match(/^(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(([\s\S]+)\)$/);
  if (!fn) return null;
  const [, name, args] = fn;
  let parts: string[];
  let alphaPart: string | undefined;
  if (args.includes(',') && /^(rgba?|hsla?)$/.test(name)) {
    parts = args.split(',').map((part) => part.trim());
    if (parts.length === 4) alphaPart = parts.pop();
    if (parts.length !== 3 || parts.some((part) => !part || /\s/.test(part))) return null;
  } else {
    const [main, alpha, ...rest] = args.split('/').map((part) => part.trim());
    if (rest.length) return null;
    alphaPart = alpha;
    parts = main.split(/\s+/).filter(Boolean);
    if (parts.length !== (name === 'color' ? 4 : 3)) return null;
  }
  const alpha = alphaValue(alphaPart);
  if (alpha === null) return null;
  if (name.startsWith('rgb')) {
    const rgb = parts.map(channel);
    if (rgb.some((n) => n === null)) return null;
    return { rgb: rgb.map((n) => Math.round(n!)) as [number, number, number], alpha };
  }
  if (name === 'color') {
    const chans = parts.slice(1).map((part) => numOrPct(part, 1));
    if (chans.some((n) => n === null)) return null;
    const [r, g, b] = chans as RgbTuple;
    if (parts[0] === 'srgb') {
      return { rgb: [r, g, b].map((n) => Math.round(clamp01(n) * 255)) as RgbTuple, alpha };
    }
    if (parts[0] === 'srgb-linear') return { rgb: gammaEncode([r, g, b]), alpha };
    if (parts[0] === 'display-p3') {
      // Gamma-encoded P3 -> linear P3 -> XYZ D65 -> linear sRGB.
      const linear = gammaDecode([r, g, b].map((n) => clamp01(n) * 255) as RgbTuple);
      const xyz = matVec([
        [0.4865709486, 0.2656676932, 0.1982172852],
        [0.2289745641, 0.6917385218, 0.0792869141],
        [0, 0.0451133819, 1.0439443689],
      ], linear);
      return {
        rgb: gammaEncode(matVec([
          [3.2404542, -1.5371385, -0.4985314],
          [-0.969266, 1.8760108, 0.041556],
          [0.0556434, -0.2040259, 1.0572252],
        ], xyz)),
        alpha,
      };
    }
    return null;
  }
  if (name === 'lab' || name === 'lch' || name === 'oklab' || name === 'oklch') {
    const ok = name.startsWith('ok');
    // lab/lch lightness is a percentage (plain numbers read as percent
    // points, as the value audit accepts them); oklab/oklch lightness
    // is 0..1 or a percentage of it.
    const L = ok ? numOrPct(parts[0], 1) : numOrPct(parts[0], 100);
    if (L === null) return null;
    if (name === 'lab' || name === 'oklab') {
      const a = numOrPct(parts[1], ok ? 0.4 : 125);
      const b = numOrPct(parts[2], ok ? 0.4 : 125);
      if (a === null || b === null) return null;
      return { rgb: ok ? oklabToRgb(L, a, b) : labToRgb(L, a, b), alpha };
    }
    const C = numOrPct(parts[1], ok ? 0.4 : 150);
    const hue = hueValue(parts[2]);
    if (C === null || hue === null) return null;
    const rad = (hue * Math.PI) / 180;
    const a = Math.max(0, C) * Math.cos(rad);
    const b = Math.max(0, C) * Math.sin(rad);
    return { rgb: ok ? oklabToRgb(L, a, b) : labToRgb(L, a, b), alpha };
  }
  const hue = hueValue(parts[0]);
  const second = percent(parts[1]);
  const third = percent(parts[2]);
  if (hue === null || second === null || third === null) return null;
  if (name.startsWith('hsl')) return { rgb: hslRgb(hue, second, third), alpha };
  // hwb: whiteness/blackness; at w+b >= 1 the color is a pure gray.
  if (second + third >= 1) {
    const gray = Math.round((second / (second + third)) * 255);
    return { rgb: [gray, gray, gray], alpha };
  }
  const pure = hslRgb(hue, 1, 0.5);
  return {
    rgb: pure.map((n) => Math.round(n * (1 - second - third) + second * 255)) as [number, number, number],
    alpha,
  };
}
export function hexToRgb(hex: string): [number,number,number] | null {
  return parseCssColor(hex)?.rgb ?? null;
}
export function contrastRatio(a: string, b: string): number {
  const ca = parseCssColor(a); const cb = parseCssColor(b);
  // An unparseable color must never pass AA by counting as black.
  if (!ca || !cb) return 1;
  // Composite translucent colors over the paired color: a transparent
  // fill shows whatever is behind it, so judging its raw channels would
  // report contrast the screen never renders.
  const over = (fg: { rgb: [number,number,number]; alpha: number }, bg: [number,number,number]) =>
    fg.alpha >= 1 ? fg.rgb : fg.rgb.map((v, i) => v * fg.alpha + bg[i] * (1 - fg.alpha)) as [number,number,number];
  const bgRgb = over(cb, ca.rgb);
  const fgRgb = over(ca, bgRgb);
  const lum = (rgb: [number,number,number]) => {
    const [r,g,bl] = rgb.map(v => { const s=v/255; return s<=0.03928? s/12.92 : Math.pow((s+0.055)/1.055,2.4); });
    return 0.2126*r+0.7152*g+0.0722*bl; };
  const [hi,lo] = [lum(fgRgb),lum(bgRgb)].sort((x,y)=>y-x);
  return Math.round(((hi+0.05)/(lo+0.05))*100)/100;
}
function resolve(tokens: any, value: any, depth=0): string | null {
  if (typeof value !== 'string' || depth>10) return null;
  const ref = value.match(/^\{(.+)\}$/);
  if (!ref) return value.trim() ? value : null;
  let node: any = tokens;
  for (const part of ref[1].split('.')) node = node?.[part];
  return resolve(tokens, node?.$value ?? node, depth+1);
}
export const ON_PRIMARY_LIGHT = '#ffffff'; // atom-ignore: contrast endpoint
export const ON_PRIMARY_DARK = '#0f172a'; // atom-ignore: contrast endpoint
/** Filled primary surfaces get white or near-black text, whichever reads
 *  better on the fill. Brand presets with a light primary (yellow, white,
 *  blue.400) otherwise render white-on-light button labels. */
export function pickOnPrimaryColor(primaryHex: string): string {
  const darkRatio = contrastRatio(ON_PRIMARY_DARK, primaryHex);
  const lightRatio = contrastRatio(ON_PRIMARY_LIGHT, primaryHex);
  const best = darkRatio > lightRatio ? ON_PRIMARY_DARK : ON_PRIMARY_LIGHT;
  if (Math.max(darkRatio, lightRatio) >= 4.5) return best;
  // Mid-luminance fills (pure red #ff0000: white 4.0:1, gray-900 4.46:1)
  // miss AA with both standard endpoints while pure black passes; the
  // foreground is system-chosen, so fall back to black instead of
  // shipping a below-AA button label on an untouched brand fill.
  const black = '#000000'; // atom-ignore: contrast endpoint
  return contrastRatio(black, primaryHex) > Math.max(darkRatio, lightRatio)
    ? black
    : best;
}
/** Mix two hex colors; `amount` is the share of `b` (0..1). */
export function mixHex(a: string, b: string, amount: number): string {
  const ca = hexToRgb(a); const cb = hexToRgb(b);
  if (!ca || !cb) return a;
  const mixed = ca.map((v, i) => Math.round(v + (cb[i] - v) * amount));
  return `#${mixed.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

/** Accent-as-text color: ghost/outline/soft buttons, subtle badges, field
 *  errors and the stepper dot render the accent itself as text, so a light
 *  brand primary (lime/yellow/white) or bright status color is invisible on
 *  the theme background even though its filled form reads fine. Darken or
 *  lighten the accent toward black/white — whichever reaches AA with the
 *  smaller shift — until it meets 4.5:1 on every background (callers pass
 *  the plain surfaces plus the 12% soft tint). Already-readable accents and
 *  non-hex values pass through unchanged. */
export function accessibleAccentText(colorHex: string, backgrounds: string[]): string {
  const bgs = backgrounds.filter((bg) => hexToRgb(bg));
  if (!hexToRgb(colorHex) || !bgs.length) return colorHex;
  const worst = (hex: string) => Math.min(...bgs.map((bg) => contrastRatio(hex, bg)));
  if (worst(colorHex) >= 4.5) return colorHex;
  let best: { hex: string; amount: number } | null = null;
  for (const endpoint of ['#000000', '#ffffff']) { // atom-ignore: contrast-adjustment endpoints
    for (let step = 1; step <= 100; step++) {
      const amount = step / 100;
      const candidate = mixHex(colorHex, endpoint, amount);
      if (worst(candidate) >= 4.5) {
        if (!best || amount < best.amount) best = { hex: candidate, amount };
        break;
      }
    }
  }
  return best?.hex ?? colorHex;
}

/** Body text roles (primary/secondary/muted) render normal-size copy —
 *  xs helper text, sm empty states — so they need the same AA floor as
 *  accent text. Most shipped presets put textMuted below 4.5:1 on their
 *  own background (dark-cyber gray-500 on gray-900 = 3.75:1), so preset
 *  compile / live theme / Figma export emit this adjusted variant while
 *  the SSOT keeps the brand value. Already-readable and non-hex colors
 *  pass through unchanged. */
export function accessibleTextColor(colorHex: string, backgrounds: string[]): string {
  return accessibleAccentText(colorHex, backgrounds);
}

/** Backgrounds accent text sits on: both surfaces and the 12% soft tint
 *  (soft buttons / subtle badges) over each. */
export function accentTextBackgrounds(accentHex: string, surfaces: string[]): string[] {
  const bgs = surfaces.filter((bg) => hexToRgb(bg));
  return [...bgs, ...bgs.map((bg) => mixHex(bg, accentHex, 0.12))];
}

export function auditTokenContrast(tokens: any): ContrastPair[] {
  const sem = tokens?.theme?.semantic ?? {};
  // The compiled CSS applies the active theme preset over the base semantic
  // colors, so the audit must judge the preset the consumer actually sees;
  // auditing the base colors reported AA while a dark preset rendered
  // white text on a light primary fill.
  const presetDoc = tokens?.theme?.presets?.[tokens?.theme?.activeThemeId];
  const preset = presetDoc?.tokens ?? {};
  const presetValue = (key: string) => resolve(tokens, preset[key]?.$value);
  // Fills the preset compile actually emits (primary falls back to the
  // preset brandColor). Only these get a picked on-fill foreground and an
  // AA-adjusted accent; a fill the preset does not define — or no active
  // preset at all — renders the base semantic on-*/accent tokens verbatim,
  // so the audit must judge those instead of colors no compiler emitted.
  const presetFill: Record<string, string | null> = {
    primary: resolve(tokens, preset.primary?.$value ?? presetDoc?.brandColor),
    success: presetValue('statusSuccess'),
    danger: presetValue('statusDanger'),
    warning: presetValue('statusWarning'),
    info: null,
  };
  // Preset compile emits AA-adjusted text roles, so audit the adjusted
  // color that renders, not the raw brand muted (3.75:1 on dark-cyber)
  // that no longer reaches the screen.
  const presetSurfaces = [presetValue('bgPrimary'), presetValue('bgSecondary')]
    .filter(Boolean) as string[];
  const presetText = (key: string) => {
    const raw = presetValue(key);
    return raw && presetSurfaces.length ? accessibleTextColor(raw, presetSurfaces) : raw;
  };
  const overrides: Record<string, string | null> = {
    primary: presetFill.primary,
    success: presetFill.success,
    danger: presetFill.danger,
    warning: presetFill.warning,
    'surface.primary': presetValue('bgPrimary'),
    'surface.card': presetValue('bgSecondary'),
    'surface.muted': presetValue('bgSecondary'),
    'text.primary': presetText('textPrimary'),
    'text.secondary': presetText('textSecondary'),
    'text.muted': presetText('textMuted'),
    // Preset compile emits the preset background as inverse text.
    'text.inverse': presetValue('bgPrimary'),
  };
  const get = (path: string) => {
    if (overrides[path]) return overrides[path];
    let n:any=sem; for (const p of path.split('.')) n=n?.[p]; return resolve(tokens, n?.$value);
  };
  const pairs: Array<[string,string]> = [
    ['text.primary','surface.primary'],['text.secondary','surface.primary'],['text.muted','surface.primary'],
    ['text.primary','surface.card'],['text.secondary','surface.card'],['text.primary','surface.muted'],
    // Inverse section/CTA text sits on a textPrimary background.
    ['text.inverse','text.primary'],
  ];
  const out: ContrastPair[] = [];
  for (const [f,b] of pairs) { const fg=get(f), bg=get(b); if(!fg||!bg) continue;
    const ratio=contrastRatio(fg,bg); out.push({foreground:f,background:b,fg,bg,ratio,aa:ratio>=4.5,aaa:ratio>=7}); }
  // Each filled surface carries its own on-* foreground, picked from that
  // fill's contrast (preset compile / live theme emit the same choice);
  // auditing every fill with the primary-derived color reported failures
  // the compiled CSS no longer renders, and hid none it does.
  const onFill: Record<string, string> = {
    primary: 'text.onPrimary', success: 'text.onSuccess', danger: 'text.onDanger',
    warning: 'text.onWarning', info: 'text.onInfo',
  };
  for (const bg of ['primary','success','danger','warning','info']) {
    const hex=get(bg); if (!hex) continue;
    const fg = presetFill[bg]
      ? pickOnPrimaryColor(hex)
      : (get(onFill[bg]) ?? ON_PRIMARY_LIGHT);
    const ratio=contrastRatio(fg,hex);
    out.push({foreground:onFill[bg],background:bg,fg,bg:hex,ratio,aa:ratio>=4.5,aaa:ratio>=7});
  }
  // Accent-as-text pairs: preset compile / live theme emit the adjusted
  // accent, so audit that adjusted color — auditing the raw fill reported
  // nothing about ghost/soft button labels vanishing on light brands.
  const accentText: Record<string, string> = {
    primary: 'text.primaryAccent', success: 'text.successAccent', danger: 'text.dangerAccent',
    warning: 'text.warningAccent', info: 'text.infoAccent',
  };
  const surfaces = [get('surface.primary'), get('surface.card')].filter(Boolean) as string[];
  for (const name of ['primary','success','danger','warning','info']) {
    const hex=get(name); if (!hex || !surfaces.length) continue;
    // Preset compile adjusts the accent only when it emits the fill (info
    // is adjusted against preset surfaces); otherwise the semantic accent
    // token renders verbatim.
    const adjusted = presetSurfaces.length > 0 && (presetFill[name] !== null || name === 'info');
    const fg = adjusted
      ? accessibleAccentText(hex, accentTextBackgrounds(hex, surfaces))
      : (get(accentText[name]) ?? hex);
    const ratio = Math.min(...surfaces.map((bg) => contrastRatio(fg, bg)));
    out.push({foreground:accentText[name],background:'surface.primary',fg,bg:surfaces[0],ratio,aa:ratio>=4.5,aaa:ratio>=7});
    // Soft surfaces (Alert info/success/…, subtle badges) paint the
    // accent text on the 12% tint preset compile emits, not the plain
    // surface. Audit that pair too — the info tint was missing from
    // preset blocks entirely, so dark presets rendered it on the base
    // blue-50 while this audit reported AA. Primary subtle is the
    // preset primaryLight, not a tint, so it is not judged here.
    if (name !== 'primary' && presetSurfaces.length) {
      const tints = surfaces.map((bg) => mixHex(bg, hex, 0.12));
      const tintRatio = Math.min(...tints.map((bg) => contrastRatio(fg, bg)));
      out.push({foreground:accentText[name],background:`${name}.subtle`,fg,bg:tints[0],ratio:tintRatio,aa:tintRatio>=4.5,aaa:tintRatio>=7});
    }
  }
  return out;
}
export function formatContrastLines(pairs: ContrastPair[]): string[] {
  const lines=[`🎨 토큰 대비 (WCAG) · ${pairs.length}쌍`];
  for (const p of pairs) lines.push(`  ${p.aa?'✅':'⚠️'} ${p.foreground} on ${p.background}: ${p.ratio}:1 (AA ${p.aa?'통과':'미달'}${p.aaa?', AAA 통과':''})`);
  return lines;
}

export interface PrimaryContrastOption { name: string; hex: string; onPrimary: string; ratio: number; aa: boolean; aaa: boolean; note: string }
/** White-on-primary contrast for each palette step, marking the step the
 *  semantic primary token currently points at. Report only. */
export function primaryContrastOptions(tokens: any): PrimaryContrastOption[] {
  const blue = tokens?.palette?.color?.blue ?? {};
  const white = '#ffffff'; const dark = '#0f172a'; // atom-ignore: contrast-computation endpoints
  const currentRef = String(tokens?.theme?.semantic?.primary?.$value ?? '');
  const currentStep = currentRef.match(/blue\.(\d+)/)?.[1];
  const opts: PrimaryContrastOption[] = [];
  for (const step of ['500','600','700','800']) {
    const hex = blue[step]?.$value; if (!hex) continue;
    const ratio = contrastRatio(white, hex);
    opts.push({ name: `palette.blue.${step}`, hex, onPrimary: white, ratio, aa: ratio>=4.5, aaa: ratio>=7,
      note: step===currentStep ? `현재 primary (${ratio>=4.5?'AA 통과':'AA 미달'})` : '대안 단계' });
  }
  const current = currentStep ? blue[currentStep]?.$value : undefined;
  if (current) { const ratio = contrastRatio(dark, current);
    opts.push({ name: `palette.blue.${currentStep} + dark text`, hex: current, onPrimary: dark, ratio, aa: ratio>=4.5, aaa: ratio>=7,
      note: 'primary 유지, on-primary만 어두운 글자로' }); }
  return opts;
}
export function formatPrimaryContrastOptions(opts: PrimaryContrastOption[]): string[] {
  const lines = ['🎨 primary 대비 후보 (리포트, 변경 없음)'];
  for (const o of opts) lines.push(`  ${o.aa?'✅':'⚠️'} ${o.name} ${o.hex} + 글자 ${o.onPrimary}: ${o.ratio}:1${o.aaa?' (AAA)':o.aa?' (AA)':' (AA 미달)'} — ${o.note}`);
  return lines;
}
