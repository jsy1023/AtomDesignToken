// PR #22 Codex P2 fixes: nested-malformed SSOT rejection, apply_theme
// preset lookup from the target root, theme-apply destination preflight,
// and input variant/type CSS outside the hover-only media query.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { isUnifiedTokensDocument } from '../lib/tokens/AtomTokenSystem';
import { findMalformedSsotFiles } from '../lib/services/studioRegistryServer';
import { themePresets, type McpProject } from '../src/mcp/handlers/shared';
import { applyThemeById } from '../src/themeFloatingServer';
import { planToHtmlCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';
import type { AtomManifest } from '../lib/services/atomManifest';

const REPO = path.resolve(__dirname, '..');

function tempProject(tokens: unknown): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-pr22-'));
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'tokens', 'tokens.json'), JSON.stringify(tokens));
  return dir;
}

const validDoc = () => ({
  palette: { color: {}, spacing: {}, radius: {} },
  theme: {
    activeThemeId: 'a',
    semantic: {},
    presets: { a: { name: 'A', mode: 'light', tokens: {} } },
  },
  components: {},
});

describe('PR #22 Codex review fixes', () => {
  it('rejects nested-malformed SSOT shapes', () => {
    expect(isUnifiedTokensDocument(validDoc())).toBe(true);
    const bad = validDoc() as Record<string, any>;
    bad.palette.color = 'red';
    expect(isUnifiedTokensDocument(bad)).toBe(false);
    const dir = tempProject(bad);
    expect(findMalformedSsotFiles(dir)).toEqual(['tokens/tokens.json']);
  });

  it('reads theme presets from the nested target root', () => {
    const nested = tempProject({
      theme: { activeThemeId: 'nested-only', presets: { 'nested-only': { name: 'Nested', mode: 'dark' } } },
    });
    const project = {
      cwd: REPO,
      tokens: { theme: { activeThemeId: 'a', presets: { a: { name: 'A', mode: 'light' } } } },
    } as unknown as McpProject;
    const { activeThemeId, presets } = themePresets(project, nested);
    expect(activeThemeId).toBe('nested-only');
    expect(presets.map((p) => p.id)).toEqual(['nested-only']);
  });

  it('preflights manifest destination before applying a theme', () => {
    const dir = tempProject(validDoc());
    fs.mkdirSync(path.join(dir, 'atom.manifest.json'));
    const before = fs.readFileSync(path.join(dir, 'tokens', 'tokens.json'), 'utf-8');
    expect(() => applyThemeById(dir, 'a')).toThrow('atom.manifest.json');
    expect(fs.readFileSync(path.join(dir, 'tokens', 'tokens.json'), 'utf-8')).toBe(before);
    expect(fs.existsSync(path.join(dir, 'css', 'atom-ui.css'))).toBe(false);
  });

  it('keeps input variant/type rules outside the hover-only query', () => {
    const css = fs.readFileSync(path.join(REPO, 'css', 'base', 'forms.css'), 'utf-8');
    const hoverStart = css.indexOf('@media (hover: hover)');
    const pill = css.indexOf('.atom-input.atom-input--pill-search {');
    const outlined = css.indexOf('\n.atom-input--outlined {');
    expect(pill).toBeGreaterThan(-1);
    expect(pill).toBeLessThan(hoverStart);
    expect(outlined).toBeGreaterThan(-1);
    expect(outlined).toBeLessThan(hoverStart);
    // The TokenSelect focus selector is closed before outlined is declared.
    expect(css).toContain('.atom-token-select--primary .atom-input:focus {');
  });

  it('merges sidebar width into the layout style attribute', () => {
    const manifest = JSON.parse(
      fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
    ) as AtomManifest;
    const result = validateCompositionRequest(
      {
        root: {
          component: 'sidebar',
          props: { width: '20rem' },
          layout: { gapToken: '--atom-space-4' },
        },
      },
      manifest,
    );
    expect(result.report.ok, JSON.stringify(result.report.errors)).toBe(true);
    const html = planToHtmlCode(result.plan!, manifest);
    const aside = html.split('\n').find((line) => line.includes('data-atom-component="sidebar"'));
    expect(aside).toBeDefined();
    expect(aside!.match(/style=/g)).toHaveLength(1);
    expect(aside).toContain('width:20rem');
  });
});
