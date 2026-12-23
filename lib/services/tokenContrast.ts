// WCAG contrast audit over SSOT tokens: resolve DTCG references to hex,
// compute relative-luminance contrast for semantic text/surface pairs.
export interface ContrastPair { foreground: string; background: string; fg: string; bg: string; ratio: number; aa: boolean; aaa: boolean }
export function hexToRgb(hex: string): [number,number,number] | null {
  const m = hex.trim().match(/^#([0-9a-f]{6})$/i); if (!m) return null;
  const n = parseInt(m[1], 16); return [(n>>16)&255,(n>>8)&255,n&255];
}
export function contrastRatio(a: string, b: string): number {
  const lum = (hex: string) => { const rgb = hexToRgb(hex); if (!rgb) return 0;
    const [r,g,bl] = rgb.map(v => { const s=v/255; return s<=0.03928? s/12.92 : Math.pow((s+0.055)/1.055,2.4); });
    return 0.2126*r+0.7152*g+0.0722*bl; };
  const [hi,lo] = [lum(a),lum(b)].sort((x,y)=>y-x);
  return Math.round(((hi+0.05)/(lo+0.05))*100)/100;
}
function resolve(tokens: any, value: any, depth=0): string | null {
  if (typeof value !== 'string' || depth>10) return null;
  const ref = value.match(/^\{(.+)\}$/);
  if (!ref) return value.startsWith('#') ? value : null;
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
  return contrastRatio(ON_PRIMARY_DARK, primaryHex) > contrastRatio(ON_PRIMARY_LIGHT, primaryHex)
    ? ON_PRIMARY_DARK
    : ON_PRIMARY_LIGHT;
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
  const preset = tokens?.theme?.presets?.[tokens?.theme?.activeThemeId]?.tokens ?? {};
  const presetValue = (key: string) => resolve(tokens, preset[key]?.$value);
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
    primary: presetValue('primary'),
    success: presetValue('statusSuccess'),
    danger: presetValue('statusDanger'),
    warning: presetValue('statusWarning'),
    'surface.primary': presetValue('bgPrimary'),
    'surface.card': presetValue('bgSecondary'),
    'surface.muted': presetValue('bgSecondary'),
    'text.primary': presetText('textPrimary'),
    'text.secondary': presetText('textSecondary'),
    'text.muted': presetText('textMuted'),
  };
  const get = (path: string) => {
    if (overrides[path]) return overrides[path];
    let n:any=sem; for (const p of path.split('.')) n=n?.[p]; return resolve(tokens, n?.$value);
  };
  const pairs: Array<[string,string]> = [
    ['text.primary','surface.primary'],['text.secondary','surface.primary'],['text.muted','surface.primary'],
    ['text.primary','surface.card'],['text.secondary','surface.card'],['text.primary','surface.muted'],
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
    const fg = bg === 'info'
      ? (get('text.onInfo') ?? ON_PRIMARY_LIGHT)
      : pickOnPrimaryColor(hex);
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
    const fg = accessibleAccentText(hex, accentTextBackgrounds(hex, surfaces));
    const ratio = Math.min(...surfaces.map((bg) => contrastRatio(fg, bg)));
    out.push({foreground:accentText[name],background:'surface.primary',fg,bg:surfaces[0],ratio,aa:ratio>=4.5,aaa:ratio>=7});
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
