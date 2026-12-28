import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { compileTokensToCss } from '../src/tokenCompiler';
import { exportFigmaVariables } from '../lib/services/figmaVariablesExport';

const REPO = path.resolve(__dirname, '..');
const ssot = JSON.parse(fs.readFileSync(path.join(REPO, 'tokens', 'tokens.json'), 'utf-8'));

// Component CSS binds backgrounds to var(--atom-bg-secondary) (142 usages
// in css/atom-ui.css, via mapComponentPropToSemanticVar) and the preset
// blocks / theme engine emit it, but no SSOT semantic token declares it:
// the manifest and the Figma variables export omit it entirely, and a
// document with no active preset compiles a :root that never defines
// it — every such background declaration is invalid at computed-value
// time and silently renders transparent.
describe('--atom-bg-secondary is a registered semantic token', () => {
  it('no active preset: :root still defines --atom-bg-secondary and --bg-secondary', () => {
    const doc = JSON.parse(JSON.stringify(ssot));
    delete doc.theme.activeThemeId;
    const root = compileTokensToCss(doc).split('[data-atom-theme')[0];
    expect(root).toMatch(/--atom-bg-secondary:\s*[^;]+;/);
    expect(root).toMatch(/--bg-secondary:\s*var\(--atom-bg-secondary\);/);
  });

  it('dark preset: Figma export carries the preset bgSecondary the CSS renders', () => {
    const doc = JSON.parse(JSON.stringify(ssot));
    doc.theme.activeThemeId = 'dark-cyber';
    const exported = exportFigmaVariables(doc).tokens['--atom-bg-secondary'];
    expect(exported).toBeDefined();
    const root = compileTokensToCss(doc).split('[data-atom-theme')[0];
    const decls = [...root.matchAll(/--atom-bg-secondary:\s*([^;]+);/g)].map((m) => m[1].trim());
    const last = decls[decls.length - 1];
    const ref = last.match(/^var\((--[\w-]+)\)$/)?.[1];
    const resolved = ref
      ? [...root.matchAll(new RegExp(`${ref}:\\s*([^;]+);`, 'g'))].map((m) => m[1].trim()).pop()
      : last;
    expect(resolved).toBe(exported.$value);
  });

  it('manifest registers --atom-bg-secondary for AI/Figma consumers', () => {
    const manifest = JSON.parse(fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'));
    expect(manifest.tokens.ids).toContain('--atom-bg-secondary');
  });
});
