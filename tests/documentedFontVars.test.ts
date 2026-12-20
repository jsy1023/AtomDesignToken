import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const REPO = path.resolve(__dirname, '..');
const read = (rel: string) => fs.readFileSync(path.join(REPO, rel), 'utf-8');

// Font variables named in shipped CSS, component source, and the docs data
// users copy from must be variables the token compiler actually emits.
// --atom-font-size-* was never emitted (the size tokens are
// --atom-typography-*), so those declarations always fell back to the
// hardcoded rem and ignored studio typography edits. The typography docs
// likewise advertised --atom-font-heading-*/--atom-font-caption-1, which
// do not exist in the SSOT scale (display/title-1..3/body-1..2), so the
// copy-paste snippet's `font: var(--atom-font-heading-1)` was invalid.
describe('documented font variables exist in shipped token CSS', () => {
  const shipped = read('css/tokens.css') + read('css/atom-ui.css');
  const defined = new Set([...shipped.matchAll(/(--atom-[a-z0-9-]+)\s*:/g)].map((m) => m[1]));

  it('component CSS uses the emitted typography size tokens, not --atom-font-size-*', () => {
    for (const rel of ['css/base/buttons.css', 'css/base/forms.css', 'css/base/layout.css', 'css/base/surfaces.css', 'components/ui/BottomNav.tsx']) {
      expect(read(rel), rel).not.toContain('--atom-font-size-');
    }
    for (const name of ['--atom-typography-xs', '--atom-typography-sm', '--atom-typography-lg']) {
      expect(defined.has(name), name).toBe(true);
    }
  });

  it('typography stage and copy snippets present the whole scale', () => {
    // Title 3 was in the SSOT scale and propsSpec but missing from the
    // live stage and both copy snippets, so users never saw the card-title
    // step and tokens --cleanup reported --atom-font-title-3 truly unused.
    const scale = [...defined].filter((name) => /^--atom-font-(display|title-\d|body-\d)$/.test(name));
    expect(scale.length).toBeGreaterThanOrEqual(6);
    const stage = read('components/docs/ComponentInteractiveStage.tsx');
    const data = read('lib/data/components.ts');
    for (const name of scale) {
      expect(stage, `stage presents ${name}`).toContain(`font: 'var(${name})'`);
      expect(data, `html snippet presents ${name}`).toContain(`font: var(${name})`);
      expect(data, `react snippet presents ${name}`).toContain(`font: 'var(${name})'`);
    }
  });

  it('typography docs name only scale variables that exist', () => {
    for (const rel of ['lib/data/components.ts', 'components/docs/ComponentInteractiveStage.tsx', 'lib/data/libraryGuideData.ts']) {
      const text = read(rel);
      for (const name of text.match(/--atom-(?:font|radius)-[a-z0-9-]+/g) ?? []) {
        expect(defined.has(name), `${rel} documents ${name}`).toBe(true);
      }
    }
  });
});
