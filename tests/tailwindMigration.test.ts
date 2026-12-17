import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const UTILITY = /^(flex|grid|block|hidden|p-\d|px-|py-|pt-|pb-|pl-|pr-|m-\d|mx-|my-|mt-|mb-|ml-|mr-|w-|h-|min-w-|min-h-|max-w-|max-h-|text-(xs|sm|base|lg|xl|left|center|right|\()|bg-(|\()|border($|-|\()|fill-\(|stroke-\(|rounded|items-|justify-|gap-|absolute|relative|fixed|sticky|inset-|top-|bottom-|left-|right-|z-\d|shadow|font-(medium|semibold|bold|mono)|leading-|opacity-|cursor-|overflow-|space-|truncate|pointer-events-|select-|transition|duration-|animate-|aspect-|shrink-|grow|basis-|order-|col-|row-|hover:|focus:|dark:|sm:|md:|lg:|-translate|-ml-|-mr-)/;

function classTokens(src: string): string[] {
  const tokens: string[] = [];
  for (const m of src.matchAll(/className=(?:"([^"]*)"|\{`([^`]*)`\})/g)) {
    const raw = (m[1] ?? m[2] ?? '').replace(/\$\{[^}]*\}/g, ' ');
    tokens.push(...raw.split(/\s+/).filter(Boolean));
  }
  // size/icon class string literals assigned to variables
  for (const m of src.matchAll(/'([a-z][a-z0-9\-:./[\](),]+(?: [a-z][a-z0-9\-:./[\](),]+)+)'/g)) {
    tokens.push(...m[1].split(/\s+/));
  }
  return tokens;
}

export function countTailwindUtilities(file: string): number {
  const src = fs.readFileSync(file, 'utf8');
  return classTokens(src).filter((t) => UTILITY.test(t) && !t.startsWith('atom-')).length;
}

const MIGRATED = ['Button', 'Input', 'Card', 'Tabs', 'BottomNav', 'Sheet', 'Switch', 'Checkbox', 'Select', 'Textarea', 'Radio', 'Alert', 'Layout', 'Modal', 'Table', 'Navbar', 'Toast', 'Chart', 'Nav', 'Sidebar', 'Offcanvas', 'ThemeSwitcher', 'TokenSelect'];

describe('tailwind migration', () => {
  it('migrated components have zero Tailwind utilities', () => {
    for (const name of MIGRATED) {
      const file = path.join(process.cwd(), 'components/ui', `${name}.tsx`);
      expect(countTailwindUtilities(file), name).toBe(0);
    }
  });

  it('remaining utility count across components/ui is measurable and bounded', () => {
    const dir = path.join(process.cwd(), 'components/ui');
    const total = fs.readdirSync(dir)
      .filter((f) => f.endsWith('.tsx'))
      .reduce((sum, f) => sum + countTailwindUtilities(path.join(dir, f)), 0);
    // Baseline after first migration batch; lower this as components migrate.
    expect(total).toBeLessThanOrEqual(0);
    expect(total).toBe(0);
  });

  it('migrated atom classes are defined in base CSS', () => {
    const css = fs.readFileSync(path.join(process.cwd(), 'css/base/surfaces.css'), 'utf8');
    for (const cls of ['atom-tabs-list', 'atom-bottom-nav', 'atom-sheet-panel', 'atom-field', 'atom-spinner']) {
      expect(css).toContain(`.${cls}`);
    }
  });
});
