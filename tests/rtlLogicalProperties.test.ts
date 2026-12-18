import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), 'utf8');

/**
 * Pattern audit (2026-12-18): lang/dir pass through to components, but the
 * shipped component CSS still uses physical directions. Inside dir="rtl"
 * the table/dropdown/tree text stays left-aligned, tree indent and the
 * sidebar divider stay on the wrong side, field icons and the spinner
 * margin do not flip, the Alert accent bar stays on the left, and the
 * Switch thumb slides the wrong way (out of its track).
 * Criterion 1 (user blocked: RTL subtree renders mirrored-wrong) and
 * 5 (accessibility: reading order vs visual order diverge).
 * Intentional physical placement stays physical: Toaster corner names,
 * centered BottomNav/tooltip, Offcanvas side prop, atom-u-* utilities.
 */
describe('RTL logical properties', () => {
  const base = ['layout', 'buttons', 'forms', 'surfaces']
    .map((n) => read(`css/base/${n}.css`))
    .join('\n');
  const bundled = read('css/atom-ui.css');
  // Component rules only: atom-u-* are Tailwind-style physical utilities.
  const componentCss = base
    .split('\n')
    .filter((line) => !line.includes('.atom-u-'))
    .join('\n');

  it('aligns component text to the inline start, not physical left', () => {
    expect(componentCss).not.toMatch(/text-align:\s*left/);
    expect(componentCss).toMatch(/\.atom-table \{[^}]*text-align:\s*start/);
    expect(bundled).toMatch(/\.atom-table \{[^}]*text-align:\s*start/);
  });

  it('indents tree children and divides the sidebar on the inline side', () => {
    expect(componentCss).toMatch(
      /\.atom-tree-children \{[^}]*padding-inline-start:[\s\S]*?border-inline-start:[\s\S]*?margin-inline-start:/,
    );
    expect(componentCss).toMatch(/\.atom-layout-sidebar \{[^}]*border-inline-end:/);
  });

  it('anchors menus, field icons, avatar status and spinner inline', () => {
    expect(componentCss).toMatch(/\.atom-dropdown-menu \{[^}]*inset-inline-start:\s*0/);
    expect(componentCss).toMatch(/\.atom-field-icon-left \{ inset-inline-start:/);
    expect(componentCss).toMatch(/\.atom-field-icon-right \{ inset-inline-end:/);
    expect(componentCss).toMatch(/\.atom-avatar-status \{[\s\S]*?inset-inline-end:\s*0/);
    expect(componentCss).toMatch(/\.atom-spinner \{[^}]*margin-inline-start:[^}]*margin-inline-end:/);
  });

  it('slides the switch thumb toward the inline end in RTL', () => {
    expect(componentCss).toMatch(
      /\[dir="rtl"\] \.atom-switch-thumb-checked \{ transform: translateX\(-1rem\); \}/,
    );
  });

  it('keeps Alert accent and Input icon padding on the inline side', () => {
    const alert = read('components/ui/Alert.tsx');
    expect(alert).toContain('borderInlineStartWidth');
    expect(alert).not.toContain('borderLeftWidth');
    const input = read('components/ui/Input.tsx');
    expect(input).toContain('paddingInlineStart');
    expect(input).toContain('paddingInlineEnd');
    expect(input).not.toContain('paddingLeft:');
  });

  it('ships logical utilities and uses them in directional components', () => {
    for (const cls of [
      '.atom-u-ms-1',
      '.atom-u-ms-2',
      '.atom-u-ps-6',
      '.atom-u-pe-1',
      '.atom-u-border-s',
      '.atom-u-border-e',
      '.atom-u-text-start',
      '.atom-u-end-2',
    ]) {
      expect(base, cls).toContain(cls);
      expect(bundled, cls).toContain(cls);
    }
    expect(read('components/ui/Sidebar.tsx')).toContain('atom-u-border-e');
    expect(read('components/ui/Sidebar.tsx')).not.toContain('atom-u-border-l');
    expect(read('components/ui/TokenSelect.tsx')).toContain('atom-u-border-s-2');
  });
});
