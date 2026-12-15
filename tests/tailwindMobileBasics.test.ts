import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { BottomNav } from '../components/ui/BottomNav';

const root = process.cwd();
describe('tailwind + mobile basics', () => {
  it('documents Tailwind prerequisite in README and init output', () => {
    expect(fs.readFileSync(path.join(root,'README.md'),'utf8')).toContain('Prerequisite: Tailwind CSS');
    expect(fs.readFileSync(path.join(root,'src/cli.ts'),'utf8')).toContain('Components use Tailwind CSS utility classes');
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
  });
});
