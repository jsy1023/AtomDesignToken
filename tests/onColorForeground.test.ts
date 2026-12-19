import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const read = (f: string) => fs.readFileSync(path.join(process.cwd(), f), 'utf-8');

// Dynamic brand/primary fills (theme primary, live brand color, palette
// pick) can be light — a yellow/pastel primary with hardcoded white text
// is unreadable. Foreground on those fills must come from
// onPrimaryColor(fill), which picks white vs near-black by WCAG contrast.
const DYNAMIC_FILL_FILES = [
  'components/studio/previews/NavigationStudioPreviews.tsx',
  'components/studio/themeManager/ThemeWorkbench.tsx',
  'components/tokens/TokensLiveShowcaseSection.tsx',
];

describe('foreground on dynamic color fills', () => {
  it('no hardcoded white text on dynamic fills; onPrimaryColor is used', () => {
    for (const f of DYNAMIC_FILL_FILES) {
      const src = read(f);
      expect(src, f).not.toContain("color: '#ffffff'");
      expect(src, f).toContain('onPrimaryColor(');
    }
  });

  it('tooltip bubble uses the inverted semantic pair, not a fixed hex', () => {
    const css = read('css/base/surfaces.css');
    const bubble = css.slice(css.indexOf('.atom-tooltip-bubble'));
    const rule = bubble.slice(0, bubble.indexOf('}'));
    expect(rule).not.toMatch(/#[0-9a-f]{3,8}/i);
    expect(rule).toContain('background-color: var(--atom-text-primary)');
    expect(rule).toContain('color: var(--atom-bg-primary)');
  });
});
