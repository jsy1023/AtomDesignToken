import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, it, expect } from 'vitest';
import { analyzeProject } from '../src/projectAnalyzer';

const tempDirs: string[] = [];

function makeProject(files: Record<string, string>): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-brand-test-'));
  tempDirs.push(dir);
  for (const [rel, content] of Object.entries(files)) {
    const abs = path.join(dir, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content, 'utf-8');
  }
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    fs.rmSync(tempDirs.pop()!, { recursive: true, force: true });
  }
});

describe('analyze brand color detection', () => {
  it('does not pick the ink text color over a declared --brand color', () => {
    const tmp = makeProject({
      'src/app.css': [
        ':root{--brand:#7c3aed;--brand-hover:#6d28d9;--ink:#111827;--muted:#6b7280;--surface:#ffffff;--danger:#dc2626}',
        '.card{background:#ffffff;color:#111827}',
        '.btn{background:#7c3aed;color:#fff}',
        '.btn:hover{background:#6d28d9}',
        '.price{color:#dc2626}',
      ].join('\n'),
      'src/App.tsx':
        "export default function App(){return <main><h1 style={{color:'#111827'}}>Shop</h1></main>}",
    });

    const report = analyzeProject(tmp);
    expect(report.brandColorDetected).toBe(true);
    expect(report.suggestedBrandColor).toBe('#7c3aed');
  });

  it('a declared brand color wins even when a status color is used more often', () => {
    const tmp = makeProject({
      'src/app.css': [
        ':root{--brand:#0d9488}',
        '.a{color:#dc2626}.b{color:#dc2626}.c{background:#dc2626}',
      ].join('\n'),
    });

    const report = analyzeProject(tmp);
    expect(report.suggestedBrandColor).toBe('#0d9488');
  });

  it('reports no brand color when only neutral ink/slate/gray colors exist', () => {
    const tmp = makeProject({
      'src/app.css':
        '.a{color:#111827;background:#ffffff}.b{color:#334155;border-color:#e2e8f0}.c{color:#6b7280}',
      'src/App.tsx':
        "export default function App(){return <p style={{color:'#0f172a'}}>Hi</p>}",
    });

    const report = analyzeProject(tmp);
    expect(report.brandColorDetected).toBe(false);
  });

  it('without a declared name, the most frequent chromatic color wins over ink', () => {
    const tmp = makeProject({
      'src/app.css': [
        '.a{color:#111827}.b{color:#111827}.c{color:#111827}',
        '.btn{background:#0d9488}.link{color:#0d9488}.err{color:#dc2626}',
      ].join('\n'),
    });

    const report = analyzeProject(tmp);
    expect(report.brandColorDetected).toBe(true);
    expect(report.suggestedBrandColor).toBe('#0d9488');
  });

  it('a later duplicate --brand declaration wins, as in the CSS cascade', () => {
    const tmp = makeProject({
      'src/theme.css': ':root{--brand:#dc2626;--brand:#7c3aed}.btn{background:var(--brand)}',
    });
    expect(analyzeProject(tmp).suggestedBrandColor).toBe('#7c3aed');
  });

  it('resolves a --brand var() alias to the palette color it points at', () => {
    const tmp = makeProject({
      'src/theme.css': [
        ':root{--violet-600:#7c3aed;--brand:var(--violet-600);--success:#16a34a}',
        '.btn{background:var(--brand)}',
        '.ok{color:#16a34a;border-color:#16a34a;background:#16a34a}',
      ].join('\n'),
    });
    expect(analyzeProject(tmp).suggestedBrandColor).toBe('#7c3aed');
  });

  it('resolves an uppercase VAR() brand alias like var()', () => {
    const tmp = makeProject({
      'src/theme.css': [
        ':root{--violet-600:#7c3aed;--brand:VAR(--violet-600);--success:#16a34a}',
        '.btn{background:VAR(--brand)}',
        '.ok{color:#16a34a;border-color:#16a34a;background:#16a34a}',
      ].join('\n'),
    });
    expect(analyzeProject(tmp).suggestedBrandColor).toBe('#7c3aed');
  });

  it('uses the var() fallback when the referenced property is undefined', () => {
    const tmp = makeProject({
      'src/theme.css': [
        ':root{--brand:var(--violet-600,#7c3aed)}',
        '.ok{color:#16a34a;border-color:#16a34a;background:#16a34a}',
      ].join('\n'),
    });
    expect(analyzeProject(tmp).suggestedBrandColor).toBe('#7c3aed');
  });

  it('a cyclic or undefined --brand reference is not a declared brand color', () => {
    const cyclic = makeProject({
      'src/theme.css': [
        ':root{--brand:var(--accent);--accent:var(--brand)}',
        '.ok{color:#16a34a;border-color:#16a34a}',
      ].join('\n'),
    });
    expect(analyzeProject(cyclic).suggestedBrandColor).toBe('#16a34a');

    const undefinedRef = makeProject({
      'src/theme.css': [
        ':root{--brand:var(--violet-600)}',
        '.ok{color:#16a34a;border-color:#16a34a}',
      ].join('\n'),
    });
    expect(analyzeProject(undefinedRef).suggestedBrandColor).toBe('#16a34a');
  });

  it('a dark-scoped --brand override does not replace the default brand', () => {
    const tmp = makeProject({
      'src/theme.css': ':root{--brand:#7c3aed}.dark{--brand:#f59e0b}.btn{background:var(--brand)}',
    });
    expect(analyzeProject(tmp).suggestedBrandColor).toBe('#7c3aed');
  });

  it('a brand declared in rgb() wins over a more frequent status hex', () => {
    const tmp = makeProject({
      'src/app.css': [
        ':root{--brand: rgb(124, 58, 237); --ink:#111827}',
        '.btn{background:rgb(124,58,237);color:#fff}',
        '.ok{color:#16a34a;border-color:#16a34a;background:#16a34a}',
      ].join('\n'),
    });
    const report = analyzeProject(tmp);
    expect(report.brandColorDetected).toBe(true);
    expect(report.suggestedBrandColor).toBe('#7c3aed');
  });

  it('a brand declared in hsl() is detected instead of falling back', () => {
    const tmp = makeProject({
      'src/app.css': [
        ':root{--primary: hsl(262, 83%, 58%)}',
        '.btn{background:hsl(262 83% 58%)}',
        '.ok{color:#16a34a;border-color:#16a34a;background:#16a34a}',
      ].join('\n'),
    });
    expect(analyzeProject(tmp).suggestedBrandColor).toBe('#7c3bed');
  });

  it('the same color in rgb() and hex counts together in extraction', () => {
    const tmp = makeProject({
      'src/app.css': [
        '.btn{background:rgb(13, 148, 136)}.link{color:#0d9488}',
        '.err{color:#dc2626}.err2{border-color:#dc2626}',
      ].join('\n'),
    });
    const report = analyzeProject(tmp);
    expect(report.extractedColors[0]).toMatchObject({ value: '#0d9488', count: 2 });
    expect(report.suggestedBrandColor).toBe('#0d9488');
  });

  it('a translucent rgba() brand declaration is not an opaque brand fill', () => {
    const tmp = makeProject({
      'src/app.css': [
        ':root{--brand: rgba(124, 58, 237, 0.5)}',
        '.ok{color:#16a34a;border-color:#16a34a}',
      ].join('\n'),
    });
    expect(analyzeProject(tmp).suggestedBrandColor).toBe('#16a34a');
  });

  it('resolves a var() fallback written in rgb() and a named brand color', () => {
    const fallback = makeProject({
      'src/theme.css': ':root{--brand:var(--violet-600, rgb(124, 58, 237))}',
    });
    expect(analyzeProject(fallback).suggestedBrandColor).toBe('#7c3aed');

    const named = makeProject({ 'src/theme.css': ':root{--brand: rebeccapurple}' });
    expect(analyzeProject(named).suggestedBrandColor).toBe('#663399');
  });

  it('resolves an SCSS $brand alias to the variable it points at', () => {
    const tmp = makeProject({
      'src/theme.scss': [
        '$violet-600: #7c3aed;',
        '$brand: $violet-600;',
        '.ok{color:#16a34a;border-color:#16a34a;background:#16a34a}',
      ].join('\n'),
    });
    expect(analyzeProject(tmp).suggestedBrandColor).toBe('#7c3aed');
  });

  it('a brand declared as bare HSL channels wins over a status hex', () => {
    // shadcn-style variables store only the channels and wrap them at
    // the use site: --primary: 262 83% 58%; background: hsl(var(--primary)).
    const tmp = makeProject({
      'src/theme.css': [
        ':root{--primary: 262 83% 58%;--success:#16a34a}',
        '.btn{background:hsl(var(--primary))}',
        '.ok{color:#16a34a;border-color:#16a34a;background:#16a34a}',
      ].join('\n'),
    });
    const report = analyzeProject(tmp);
    expect(report.brandColorDetected).toBe(true);
    expect(report.suggestedBrandColor).toBe('#7c3bed');
  });

  it('resolves comma HSL channels through a var() palette alias', () => {
    const tmp = makeProject({
      'src/theme.css': [
        ':root{--violet-600: 262, 83%, 58%;--brand:var(--violet-600)}',
        '.ok{color:#16a34a;border-color:#16a34a;background:#16a34a}',
      ].join('\n'),
    });
    expect(analyzeProject(tmp).suggestedBrandColor).toBe('#7c3bed');
  });

  it('a bare primary HSL channel string in a JS config is a declared brand', () => {
    const tmp = makeProject({
      'src/theme.ts': [
        "export const theme = { primary: '262 83% 58%' };",
        "export const ok = '#16a34a'; export const ok2 = '#16a34a';",
      ].join('\n'),
    });
    expect(analyzeProject(tmp).suggestedBrandColor).toBe('#7c3bed');
  });
  it('a brand declared as bare RGB channels wins over a status hex', () => {
    // The rgb(var(--primary) / alpha) storage pattern, comma alias and
    // percent forms included — same class as bare HSL channels.
    const space = makeProject({
      'src/theme.css': [
        ':root{--primary: 124 58 237}',
        '.btn{background:rgb(var(--primary))}',
        '.ok{color:#16a34a;border-color:#16a34a;background:#16a34a}',
      ].join('\n'),
    });
    expect(analyzeProject(space).suggestedBrandColor).toBe('#7c3aed');

    const wrapped = makeProject({
      'src/theme.css': [
        ':root{--violet: 124, 58, 237;--brand:rgb(var(--violet))}',
        '.ok{color:#16a34a;border-color:#16a34a;background:#16a34a}',
      ].join('\n'),
    });
    expect(analyzeProject(wrapped).suggestedBrandColor).toBe('#7c3aed');

    const bare = makeProject({
      'src/theme.ts': [
        "export const theme = { primary: '124 58 237' };",
        "export const ok = '#16a34a'; export const ok2 = '#16a34a';",
      ].join('\n'),
    });
    expect(analyzeProject(bare).suggestedBrandColor).toBe('#7c3aed');
  });

  it('a light-dark() brand declaration resolves to its light value', () => {
    const literal = makeProject({
      'src/theme.css': [
        ':root{--brand: light-dark(#7c3aed, #a78bfa)}',
        '.ok{color:#16a34a;border-color:#16a34a;background:#16a34a}',
      ].join('\n'),
    });
    expect(analyzeProject(literal).suggestedBrandColor).toBe('#7c3aed');

    const viaVar = makeProject({
      'src/theme.css': [
        ':root{--violet:#7c3aed;--brand: light-dark(var(--violet), #a78bfa)}',
        '.ok{color:#16a34a;border-color:#16a34a;background:#16a34a}',
      ].join('\n'),
    });
    expect(analyzeProject(viaVar).suggestedBrandColor).toBe('#7c3aed');

    const bare = makeProject({
      'src/theme.ts': [
        "export const theme = { primary: 'light-dark(#7c3aed, #a78bfa)' };",
        "export const ok = '#16a34a'; export const ok2 = '#16a34a';",
      ].join('\n'),
    });
    expect(analyzeProject(bare).suggestedBrandColor).toBe('#7c3aed');
  });

  it('a quoted named, color() or color-mix() bare brand is a declared brand', () => {
    const named = makeProject({
      'src/theme.ts': [
        "export const theme = { primary: 'crimson' };",
        "export const ok = '#16a34a'; export const ok2 = '#16a34a';",
      ].join('\n'),
    });
    expect(analyzeProject(named).suggestedBrandColor).toBe('#dc143c');

    const colorFn = makeProject({
      'src/theme.ts': [
        "export const theme = { primary: 'color(display-p3 0.486 0.227 0.929)' };",
        "export const ok = '#16a34a'; export const ok2 = '#16a34a';",
      ].join('\n'),
    });
    expect(analyzeProject(colorFn).suggestedBrandColor).toBe('#8635f6');

    const mix = makeProject({
      'src/theme.ts': [
        "export const theme = { primary: 'color-mix(in srgb, #7c3aed 100%, white)' };",
        "export const ok = '#16a34a'; export const ok2 = '#16a34a';",
      ].join('\n'),
    });
    expect(analyzeProject(mix).suggestedBrandColor).toBe('#7c3aed');
  });

  it('color() uses count together in extraction', () => {
    const tmp = makeProject({
      'src/app.css': [
        '.a{background:color(display-p3 0.051 0.580 0.533)}',
        '.b{color:color(display-p3 0.051 0.580 0.533)}',
        '.err{color:#dc2626}',
      ].join('\n'),
    });
    const report = analyzeProject(tmp);
    expect(report.extractedColors[0]).toMatchObject({ value: '#009788', count: 2 });
    expect(report.suggestedBrandColor).toBe('#009788');
  });

  it('non-color bare values and translucent channels are not brands', () => {
    const banana = makeProject({
      'src/theme.ts': [
        "export const theme = { primary: 'banana' };",
        "export const ok = '#16a34a'; export const ok2 = '#16a34a';",
      ].join('\n'),
    });
    expect(analyzeProject(banana).suggestedBrandColor).toBe('#16a34a');

    const translucent = makeProject({
      'src/theme.css': [
        ':root{--primary: 124 58 237 / 0.5}',
        '.ok{color:#16a34a;border-color:#16a34a}',
      ].join('\n'),
    });
    expect(analyzeProject(translucent).suggestedBrandColor).toBe('#16a34a');

    const hueUnit = makeProject({
      'src/theme.css': [
        ':root{--primary: 0.728turn 83% 58%}',
        '.ok{color:#16a34a;border-color:#16a34a;background:#16a34a}',
      ].join('\n'),
    });
    expect(analyzeProject(hueUnit).suggestedBrandColor).toBe('#7c3bed');
  });

  it('a color-mix() brand whose ingredient is a var() reference resolves through the palette', () => {
    const viaVar = makeProject({
      'src/theme.css': [
        ':root{--violet:#7c3aed;--brand:color-mix(in srgb, var(--violet) 100%, white)}',
        '.ok{color:#16a34a;border-color:#16a34a;background:#16a34a}',
      ].join('\n'),
    });
    expect(analyzeProject(viaVar).suggestedBrandColor).toBe('#7c3aed');

    const viaFallback = makeProject({
      'src/theme.css': [
        ':root{--brand:color-mix(in srgb, var(--violet, #7c3aed) 100%, white)}',
        '.ok{color:#16a34a;border-color:#16a34a;background:#16a34a}',
      ].join('\n'),
    });
    expect(analyzeProject(viaFallback).suggestedBrandColor).toBe('#7c3aed');

    const multiline = makeProject({
      'src/theme.css': [
        ':root{',
        '  --violet: #7c3aed;',
        '  --brand: color-mix(',
        '    in srgb,',
        '    var(--violet) 100%,',
        '    white',
        '  );',
        '}',
        '.ok{color:#16a34a;border-color:#16a34a;background:#16a34a}',
      ].join('\n'),
    });
    expect(analyzeProject(multiline).suggestedBrandColor).toBe('#7c3aed');

    const lightDarkMix = makeProject({
      'src/theme.css': [
        ':root{--violet:#7c3aed;--brand:light-dark(color-mix(in srgb, var(--violet) 100%, white), #a78bfa)}',
        '.ok{color:#16a34a;border-color:#16a34a;background:#16a34a}',
      ].join('\n'),
    });
    expect(analyzeProject(lightDarkMix).suggestedBrandColor).toBe('#7c3aed');

    const unresolvable = makeProject({
      'src/theme.css': [
        ':root{--brand:color-mix(in srgb, var(--violet) 100%, white)}',
        '.ok{color:#16a34a;border-color:#16a34a;background:#16a34a}',
      ].join('\n'),
    });
    expect(analyzeProject(unresolvable).suggestedBrandColor).toBe('#16a34a');
  });

  it('a quoted key or bare var() reference still declares the brand', () => {
    const quotedKey = makeProject({
      'src/theme.ts': 'export const theme = { "primary": "#7c3aed" };',
      'src/app.css': '.ok{color:#16a34a;border-color:#16a34a;background:#16a34a}',
    });
    expect(analyzeProject(quotedKey).suggestedBrandColor).toBe('#7c3aed');

    const bareVar = makeProject({
      'src/theme.ts': "export const theme = { primary: 'var(--violet-600)' };",
      'src/app.css':
        ':root{--violet-600:#7c3aed}.ok{color:#16a34a;border-color:#16a34a;background:#16a34a}',
    });
    expect(analyzeProject(bareVar).suggestedBrandColor).toBe('#7c3aed');

    const bareMixVar = makeProject({
      'src/theme.ts':
        "export const theme = { primary: 'color-mix(in srgb, var(--violet-600) 100%, white)' };",
      'src/app.css':
        ':root{--violet-600:#7c3aed}.ok{color:#16a34a;border-color:#16a34a;background:#16a34a}',
    });
    expect(analyzeProject(bareMixVar).suggestedBrandColor).toBe('#7c3aed');
  });

  it('an @property initial-value declares the brand until a real declaration overrides it', () => {
    const registered = makeProject({
      'src/theme.css': [
        '@property --brand { syntax: "<color>"; inherits: false; initial-value: #7c3aed; }',
        '.ok{color:#16a34a;border-color:#16a34a;background:#16a34a}',
      ].join('\n'),
    });
    expect(analyzeProject(registered).suggestedBrandColor).toBe('#7c3aed');

    const overridden = makeProject({
      'src/theme.css': [
        '@property --brand { syntax: "<color>"; inherits: false; initial-value: #dc2626; }',
        ':root{--brand:#7c3aed}',
        '.ok{color:#16a34a;border-color:#16a34a;background:#16a34a}',
      ].join('\n'),
    });
    expect(analyzeProject(overridden).suggestedBrandColor).toBe('#7c3aed');

    const referenced = makeProject({
      'src/theme.css': [
        '@property --violet { syntax: "<color>"; inherits: false; initial-value: #7c3aed; }',
        ':root{--brand:var(--violet)}',
        '.ok{color:#16a34a;border-color:#16a34a;background:#16a34a}',
      ].join('\n'),
    });
    expect(analyzeProject(referenced).suggestedBrandColor).toBe('#7c3aed');
  });

  it('scans Less, Sass, Vue, Svelte, HTML, and .mts sources for the declared brand', () => {
    const statusCss = '.a{color:#16a34a}.b{color:#16a34a}.c{background:#16a34a}.d{color:#16a34a}';
    const cases: Record<string, Record<string, string>> = {
      less: {
        'src/theme.less': '@primary-color: #7c3aed;\n.btn{background:@primary-color}',
        'src/app.css': statusCss,
      },
      sass: {
        'src/theme.sass': '$brand: #7c3aed\n.btn\n  background: $brand',
        'src/app.css': statusCss,
      },
      vue: {
        'src/App.vue':
          '<template><main>Hi</main></template>\n<style>:root{--brand:#7c3aed}.btn{background:var(--brand)}</style>',
        'src/app.css': statusCss,
      },
      svelte: {
        'src/App.svelte': '<main>Hi</main>\n<style>:root{--brand:#7c3aed}</style>',
        'src/app.css': statusCss,
      },
      html: {
        'index.html': '<style>:root{--brand:#7c3aed}</style><main>Hi</main>',
        'src/app.css': statusCss,
      },
      mts: {
        'src/theme.mts': "export const primary = '#7c3aed';",
        'src/app.css': statusCss,
      },
    };
    for (const files of Object.values(cases)) {
      expect(analyzeProject(makeProject(files)).suggestedBrandColor).toBe('#7c3aed');
    }
  });

  it('resolves a Less brand alias through the palette variable it references', () => {
    const tmp = makeProject({
      'src/theme.less': '@violet-600: #7c3aed;\n@brand: @violet-600;\n.btn{background:@brand}',
      'src/app.css': '.a{color:#16a34a}.b{color:#16a34a}.c{background:#16a34a}',
    });
    expect(analyzeProject(tmp).suggestedBrandColor).toBe('#7c3aed');
  });

  it('a brand declaration inside an HTML comment in a Vue file is history, not evidence', () => {
    const tmp = makeProject({
      'src/App.vue': [
        '<template><main>Hi</main></template>',
        '<!-- retired: :root{--brand:#dc2626} -->',
        '<style>:root{--brand:#7c3aed}</style>',
      ].join('\n'),
      'src/app.css': '.a{color:#16a34a}.b{color:#16a34a}.c{background:#16a34a}',
    });
    expect(analyzeProject(tmp).suggestedBrandColor).toBe('#7c3aed');
  });
});
