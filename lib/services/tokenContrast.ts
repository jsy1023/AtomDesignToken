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
export function auditTokenContrast(tokens: any): ContrastPair[] {
  const sem = tokens?.theme?.semantic ?? {};
  const get = (path: string) => { let n:any=sem; for (const p of path.split('.')) n=n?.[p]; return resolve(tokens, n?.$value); };
  const pairs: Array<[string,string]> = [
    ['text.primary','surface.primary'],['text.secondary','surface.primary'],['text.muted','surface.primary'],
    ['text.primary','surface.card'],['text.secondary','surface.card'],['text.primary','surface.muted'],
  ];
  const out: ContrastPair[] = [];
  for (const [f,b] of pairs) { const fg=get(f), bg=get(b); if(!fg||!bg) continue;
    const ratio=contrastRatio(fg,bg); out.push({foreground:f,background:b,fg,bg,ratio,aa:ratio>=4.5,aaa:ratio>=7}); }
  const onPrimary=get('text.onPrimary') ?? '#ffffff'; // atom-ignore: white contrast endpoint when the token is absent
  // Filled buttons/badges put onPrimary text on every semantic fill, not just primary.
  for (const bg of ['primary','success','danger','warning','info']) {
    const hex=get(bg); if (!hex) continue;
    const ratio=contrastRatio(onPrimary,hex);
    out.push({foreground:'text.onPrimary',background:bg,fg:onPrimary,bg:hex,ratio,aa:ratio>=4.5,aaa:ratio>=7});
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
