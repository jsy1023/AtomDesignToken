import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const read = (p: string) => fs.readFileSync(path.join(root, p), 'utf8');
function walk(dir: string): string[] {
  return fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(path.join(dir, e.name)) : e.name.endsWith('.tsx') ? [path.join(dir, e.name)] : []);
}

describe('site flat audit fixes', () => {
  it('tokens/patterns are not hidden in production', () => {
    expect(read('components/Header.tsx')).not.toContain("g.id !== 'tokens'");
    expect(read('app/[locale]/page.tsx')).not.toContain("item.href !== '/tokens'");
  });
  it('no shadow utilities or stale counts on site surfaces', () => {
    const files = [...walk('app'), ...walk('components')];
    const offenders = files.filter((f) => /\bshadow-(xs|sm|md|lg|xl|2xl|inner)\b/.test(read(f)));
    expect(offenders).toEqual([]);
    expect(read('app/[locale]/page.tsx')).not.toContain('36종');
  });
  it('chart and skeleton have no gradient', () => {
    expect(read('components/ui/Chart.tsx')).not.toContain('linearGradient');
    expect(read('css/base/surfaces.css')).not.toContain('atom-shimmer');
  });
  it('base button/card css is flat (focus ring + overlay elevation only)', () => {
    const buttons = read('css/base/buttons.css');
    const surfaces = read('css/base/surfaces.css');
    // no inset highlight, coloured glow, blur, or lift on buttons/cards
    for (const css of [buttons, surfaces]) {
      expect(css).not.toMatch(/inset 0 1px 0 rgba\(255/);
      // explicit .atom-u-backdrop-blur-* utilities are opt-in API, kept
      expect(css.replace(/\.atom-u-backdrop-blur-[a-z]+ \{[^}]*\}/g, '')).not.toContain('backdrop-filter');
    }
    expect(buttons).toContain('box-shadow: 0 0 0 2px'); // focus ring kept
    expect(surfaces).not.toMatch(/\.atom-card \{[^}]*box-shadow: 0/);
    expect(surfaces).not.toMatch(/\.atom-card-interactive:hover \{[^}]*transform/);
    // overlays keep one minimal functional elevation, not shadow-xl
    expect(surfaces).not.toContain('box-shadow: var(--atom-shadow-xl)');
    expect(surfaces).toContain('.atom-modal-panel');
  });
  it('bare components gained real props', () => {
    expect(read('components/ui/Rating.tsx')).toContain('readOnly');
    expect(read('components/ui/DatePicker.tsx')).toContain('error');
    expect(read('components/ui/Combobox.tsx')).toContain('ArrowDown');
    expect(read('components/ui/DropdownMenu.tsx')).toContain('separatorBefore');
    expect(read('components/ui/Skeleton.tsx')).not.toContain('!rounded-full');
  });
});
