import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
const root = process.cwd();
const load = (l: string) => JSON.parse(fs.readFileSync(path.join(root, `messages/${l}.json`), 'utf8'));
function keys(d: any, p = ''): string[] {
  return Object.entries(d).flatMap(([k, v]) =>
    v && typeof v === 'object' ? keys(v, `${p}${k}.`) : [`${p}${k}`]);
}
describe('i18n messages (header/home)', () => {
  it('ko/en/ja share common/nav/home keys', () => {
    const sets = ['ko', 'en', 'ja'].map((l) => {
      const m = load(l);
      return new Set([...keys(m.common, 'common.'), ...keys(m.nav, 'nav.'), ...keys(m.home, 'home.')]);
    });
    expect([...sets[0]].filter((k) => !sets[1].has(k) || !sets[2].has(k))).toEqual([]);
    expect([...sets[1]].filter((k) => !sets[0].has(k))).toEqual([]);
  });
  it('header and home hero read from messages, not locale ternaries', () => {
    const header = fs.readFileSync(path.join(root, 'components/Header.tsx'), 'utf8');
    const home = fs.readdirSync(path.join(root, 'components/home'))
      .map((f) => fs.readFileSync(path.join(root, 'components/home', f), 'utf8')).join('\n');
    expect(header).toContain("t('common.starOnGitHub'");
    expect(header).not.toContain('GitHub에서 Star');
    // counts are computed from registries, not a hardcoded badge string
    expect(home).toContain('stats.components');
    expect(home).toContain("t('home.directory.studioDesc')");
    expect(home).not.toContain('36種');
  });
});

describe('mobile menu + studio entry', () => {
  it('toggle exposes aria-expanded/controls and Escape closes', () => {
    const navbar = fs.readFileSync(path.join(root, 'components/ui/Navbar.tsx'), 'utf8');
    const header = fs.readFileSync(path.join(root, 'components/Header.tsx'), 'utf8');
    expect(navbar).toContain('aria-expanded={isOpen}');
    expect(header).toContain('aria-controls="mobile-menu"');
    // Sprint 2 header diet: no CLI copy button, compact language dropdown
    expect(header).not.toContain('npx atomsystem init');
    expect(header).toContain('data-testid="language-switcher"');
    expect(header).toContain('lang-btn-${l.code}');
    expect(header).toContain("e.key === 'Escape'");
    expect(header).toContain('hidden xl:flex'); // star link off small screens: no header overflow
  });
  it('homepage hero has copyable studio command with localhost:4000', () => {
    const home = fs.readdirSync(path.join(root, 'components/home'))
      .map((f) => fs.readFileSync(path.join(root, 'components/home', f), 'utf8')).join('\n');
    expect(home).toContain("command: 'npx atomsystem studio'");
    expect(home).toContain('localhost:4000');
  });
});
