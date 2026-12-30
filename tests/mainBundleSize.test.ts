import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';

const root = join(__dirname, '..');
const read = (rel: string) => readFileSync(join(root, rel), 'utf8');

// Sprint 1-6: the curated preset-theme dataset ships only through the
// `atomsystem/themes` subpath. Before the split the main entry measured
// dist/index.cjs 1,438,289 bytes (ESM entry + shared chunks 1,430,139);
// after: 1,279,907 / 1,271,571. The cap sits between the two so
// re-importing the dataset into the main entry fails this test, while
// ordinary token/component growth still has headroom. Raised from
// 1,400,000 when the homepage primitives (Heading/Text/Eyebrow/Media,
// 47 components) pushed the built bundle to 1,400,890, and to
// 1,435,000 when Footer/Section/Split (50 components) pushed it to
// 1,425,996, and to 1,460,000 when Grid/Stack registration
// (52 components) plus plan prop wiring pushed it to 1,443,152, and
// to 1,475,000 when the studio code-export CSS safety validation
// (cssValueSafety, shared with the token compiler) pushed the built
// bundle to 1,463,043, and to 1,495,000 when full CSS color-form
// judging (named colors packed + deduped, lab/lch/oklab/oklch/color()/
// color-mix() parsing in tokenContrast) pushed it to 1,482,940, and to
// 1,510,000 when the staged ThemeSwitcher variant (base mode / primary
// color / navigation theme) plus local component discovery pushed the
// built CJS bundle to 1,500,220.
// The bundle now exceeds the pre-split size on component growth
// alone, but a dataset re-import (~150KB on top, ~1.61MB) still
// fails this cap by a wide margin.
const MAIN_BUNDLE_CAP_BYTES = 1_510_000;

describe('main bundle theme-data split (Sprint 1-6)', () => {
  it('main entry graph does not statically import the curated theme dataset', () => {
    expect(read('src/index.ts')).not.toContain('awesomeThemes');
    expect(read('lib/data/themeData.ts')).not.toContain('awesomeThemes');
    expect(read('components/ui/ThemeSwitcher.tsx')).not.toContain('awesomeThemes');
  });

  it('atomsystem/themes subpath still exports the curated dataset', () => {
    expect(read('src/themes.ts')).toContain("from '../lib/data/awesomeThemes'");
    expect(read('src/themes.ts')).toContain("from '../lib/data/themeData'");
  });

  it('built main bundle stays under the size cap and carries no dataset markers', () => {
    const cjs = join(root, 'dist/index.cjs');
    const esm = join(root, 'dist/index.js');
    if (!existsSync(cjs) || !existsSync(esm)) return; // build:lib gate covers the artifact

    expect(statSync(cjs).size).toBeLessThanOrEqual(MAIN_BUNDLE_CAP_BYTES);
    expect(read('dist/index.cjs')).not.toContain('designMdPath');

    // The ESM entry delegates to shared chunks; cap entry + reachable chunks.
    const esmSource = read('dist/index.js');
    const chunkNames = [...esmSource.matchAll(/from\s+'\.\/(chunk-[^']+\.js)'/g)].map((m) => m[1]);
    let esmTotal = statSync(esm).size;
    for (const chunk of new Set(chunkNames)) {
      esmTotal += statSync(join(root, 'dist', chunk)).size;
      expect(read(`dist/${chunk}`)).not.toContain('designMdPath');
    }
    expect(esmTotal).toBeLessThanOrEqual(MAIN_BUNDLE_CAP_BYTES);
    expect(esmSource).not.toContain('designMdPath');

    // The dataset itself remains available from the themes subpath.
    if (existsSync(join(root, 'dist/themes.cjs'))) {
      expect(read('dist/themes.cjs')).toContain('designMdPath');
    }
  });
});
