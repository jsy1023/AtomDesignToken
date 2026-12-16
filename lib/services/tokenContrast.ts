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
  const primary=get('primary');
  if (primary) { const ratio=contrastRatio('#ffffff',primary);
    out.push({foreground:'white(on-primary)',background:'primary',fg:'#ffffff',bg:primary,ratio,aa:ratio>=4.5,aaa:ratio>=7}); }
  return out;
}
export function formatContrastLines(pairs: ContrastPair[]): string[] {
  const lines=[`🎨 토큰 대비 (WCAG) · ${pairs.length}쌍`];
  for (const p of pairs) lines.push(`  ${p.aa?'✅':'⚠️'} ${p.foreground} on ${p.background}: ${p.ratio}:1 (AA ${p.aa?'통과':'미달'}${p.aaa?', AAA 통과':''})`);
  return lines;
}
