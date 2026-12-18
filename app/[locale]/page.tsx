import React from 'react';
import { HomePage } from '@/components/home/HomePage';
import type { HomeStats } from '@/components/home/spec';
import { ATOM_VERSION } from '@/lib/version';
import { INITIAL_STUDIO_THEMES } from '@/lib/data/themeData';
import { BLOCK_MAP } from '@/lib/services/componentDeps';
import { RECIPES } from '@/lib/services/recipes';
import manifestJson from '../../atom.manifest.json';
import type { AtomManifest } from '@/lib/services/atomManifest';

/**
 * Thin server composition layer: every count/version shown on the
 * homepage is computed here from the registries (manifest, theme
 * presets, block map, recipes, ATOM_VERSION) — never hardcoded copy.
 */
export default function Home() {
  const manifest = manifestJson as unknown as AtomManifest;
  const stats: HomeStats = {
    version: ATOM_VERSION,
    components: manifest.components.length,
    tokens: manifest.tokens.ids.length,
    themes: INITIAL_STUDIO_THEMES.length,
    blocks: Object.keys(BLOCK_MAP).length,
    recipes: RECIPES.length,
  };
  return <HomePage stats={stats} />;
}
