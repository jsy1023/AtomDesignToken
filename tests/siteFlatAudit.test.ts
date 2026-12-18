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
  it('tokens/patterns pages are public (no LocalOnlyGuard) and version comes from ATOM_VERSION', () => {
    for (const page of ['app/[locale]/tokens/page.tsx', 'app/[locale]/patterns/page.tsx']) {
      expect(read(page)).not.toContain('LocalOnlyGuard');
    }
    const tokens = read('app/[locale]/tokens/page.tsx');
    expect(tokens).toContain("from '@/lib/version'");
    expect(tokens).not.toContain('v0.1.48');
    expect(tokens).not.toContain("'0.14.2'");
    // single source: lib/version.ts defines it, src/index.ts re-exports
    expect(read('lib/version.ts')).toMatch(/export const ATOM_VERSION = '[^']+';/);
    expect(read('src/index.ts')).toContain("export { ATOM_VERSION } from '../lib/version';");
    const pkg = JSON.parse(read('package.json'));
    expect(read('lib/version.ts')).toContain(`ATOM_VERSION = '${pkg.version}'`);
  });
  // Skipped until the publish.yml git-add fix is pushed directly by the
  // maintainer (connector cannot write .github/workflows/*); re-enable then.
  it.skip('publish workflow stages every file the release bump/build regenerates', () => {
    const publish = read('.github/workflows/publish.yml');
    const addLine = publish.split('\n').find((l) => l.trim().startsWith('git add '));
    expect(addLine).toBeTruthy();
    // bump-version rewrites package.json + lib/version.ts (+ src/cli.ts);
    // build:lib regenerates the manifest and the AI instruction blocks.
    // Anything regenerated but not staged drifts after the release commit.
    for (const f of [
      'package.json',
      'lib/version.ts',
      'atom.manifest.json',
      'AGENTS.md',
      'CLAUDE.md',
      'GEMINI.md',
      '.cursorrules',
    ]) {
      expect(addLine).toContain(f);
    }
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
