import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import manifest from '../atom.manifest.json';
import { BLOCKS_COLLECTION } from '../lib/data/blocks';
import { NAVIGATION_DEPTH } from '../lib/data/navigation';
import { INITIAL_STUDIO_THEMES } from '../lib/data/themeData';
import { RECIPES } from '../lib/services/recipes';
import { buildSiteSearchEntries } from '../lib/data/siteSearch';
import { getStudioGuideCopy, mcpConfigSnippetText } from '../lib/data/studioGuideCopy';
import { mcpConfigSnippet } from '../src/mcp/tools';

const labels = {
  docs: 'Docs',
  components: 'Components',
  tokens: 'Tokens',
  blocks: 'Blocks',
  recipes: 'Recipes',
  themes: 'Themes',
};

describe('global Cmd+K site search index', () => {
  const entries = buildSiteSearchEntries(labels);
  const byGroup = (group: string) => entries.filter((e) => e.group === labels[group as keyof typeof labels]);

  it('covers every registered component, token, block, recipe and theme', () => {
    expect(byGroup('components').map((e) => e.id.replace('component:', '')).sort())
      .toEqual(manifest.components.map((c) => c.id).sort());
    expect(byGroup('tokens').map((e) => e.label).sort())
      .toEqual([...manifest.tokens.ids].sort());
    expect(byGroup('blocks')).toHaveLength(BLOCKS_COLLECTION.length);
    expect(byGroup('recipes')).toHaveLength(RECIPES.length);
    expect(byGroup('themes').map((e) => e.id.replace('theme:', '')).sort())
      .toEqual(INITIAL_STUDIO_THEMES.map((t) => t.id).sort());
  });

  it('links each entry to a page that can show it', () => {
    expect(entries.find((e) => e.id === 'component:button')?.href).toBe('/components/button');
    expect(entries.find((e) => e.label === '--atom-color-primary')?.href)
      .toBe('/tokens?q=--atom-color-primary');
    expect(entries.find((e) => e.id === 'recipe:login')?.href).toBe('/recipes?q=login');
    expect(entries.find((e) => e.id === 'theme:1win')?.href).toBe('/themes?q=1win');
    for (const entry of entries) expect(entry.href.startsWith('/')).toBe(true);
    expect(new Set(entries.map((e) => e.id)).size).toBe(entries.length);
  });

  it('navigation exposes themes and recipes', () => {
    const hrefs = NAVIGATION_DEPTH.flatMap((g) => g.items.map((i) => i.href));
    expect(hrefs).toContain('/themes');
    expect(hrefs).toContain('/recipes');
  });

  it('header dogfoods CommandPalette and studio guide shows the gateway + .mcp.json', () => {
    const header = readFileSync('components/Header.tsx', 'utf-8');
    expect(header).toContain('CommandPalette');
    expect(header).toContain('buildSiteSearchEntries');
    const studio = readFileSync('components/guide/StudioGuideView.tsx', 'utf-8');
    expect(studio).toContain('.mcp.json');
    expect(studio).toContain('mcpConfigSnippetText');
    // The /studio copy block must match `atomsystem mcp --print-config`.
    expect(JSON.parse(mcpConfigSnippetText)).toEqual(mcpConfigSnippet());
    // Sprint 3: 4-direction gateway flow + doctor checklist.
    expect(studio).toContain('studio-gateway-flow');
    expect(studio).toContain('studio-doctor-checklist');
    expect(studio).toContain('doctor-command-copy');
    expect(studio).not.toMatch(/shadow-(xs|sm|md|lg|xl|2xl|inner)/);
  });

  it('studio doctor checklist mirrors the six doctor checks in ko/en/ja', () => {
    const expected = [
      'tokens-css', 'tsconfig-alias', 'manifest-drift',
      'mcp-config', 'component-deps', 'contrast',
    ];
    for (const locale of ['ko', 'en', 'ja']) {
      const copy = getStudioGuideCopy(locale);
      expect(copy.gatewayNodes, locale).toHaveLength(4);
      expect(copy.doctorItems.map((item) => item.id), locale).toEqual(expected);
      for (const item of copy.doctorItems) {
        expect(item.label.length, `${locale}:${item.id}`).toBeGreaterThan(0);
        expect(item.desc.length, `${locale}:${item.id}`).toBeGreaterThan(0);
      }
      expect(
        copy.cliCheatsheet.some((row) => row.command.includes('doctor')),
        locale,
      ).toBe(true);
    }
  });
});
