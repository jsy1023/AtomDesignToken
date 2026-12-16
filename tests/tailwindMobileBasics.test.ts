import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { BottomNav } from '../components/ui/BottomNav';

const root = process.cwd();
describe('tailwind + mobile basics', () => {
  it('documents Tailwind prerequisite in README and init output', () => {
    expect(fs.readFileSync(path.join(root,'README.md'),'utf8')).toContain('Prerequisite: Tailwind CSS');
    expect(fs.readFileSync(path.join(root,'src/cli.ts'),'utf8')).toContain('Components use Tailwind CSS utility classes');
    expect(fs.readFileSync(path.join(root,'README.md'),'utf8')).toContain('postcss.config.mjs');
    expect(fs.readFileSync(path.join(root,'README.md'),'utf8')).toContain('"@tailwindcss/postcss": {}');
    expect(fs.readFileSync(path.join(root,'src/cli.ts'),'utf8')).toContain('postcss.config.mjs');
  });
  it('accepts Button ghost/outline variant vocabulary in template validation', () => {
    const src = fs.readFileSync(path.join(root,'lib/services/atomManifest.ts'),'utf8');
    expect(src).toContain('!component.types.includes(value)');
  });
  it('ships BottomNav with safe-area and touch targets, registered for add', () => {
    expect(BottomNav).toBeTruthy();
    const src = fs.readFileSync(path.join(root,'components/ui/BottomNav.tsx'),'utf8');
    expect(src).toContain('safe-area-inset-bottom');
    expect(src).toContain('minHeight: 44');
    expect(fs.readFileSync(path.join(root,'src/cli.ts'),'utf8')).toContain("'bottom-nav': 'BottomNav.tsx'");
    // Codex P1/P2 (PR #8): items use the shared Button atom (focus/status
    // styling) and the registered variants are actually implemented.
    expect(src).toContain("import { Button } from './Button'");
    expect(src).not.toContain('<button');
    for (const v of ['default', 'pills', 'segmented', 'tabs']) expect(src).toContain(v);
    expect(src).toContain('variant?: BottomNavVariant');
    expect(fs.readFileSync(path.join(root,'src/cli.ts'),'utf8')).toContain("'bottom-nav': ['button']");
  });
});
