import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, it, expect } from 'vitest';
import { scanAndRefactorDirectory } from '../src/refactorEngine';

// Fill-color contrast decision (2026-12-16): success is emerald.700
// (#047857, hover emerald.800 #065f46), danger is rose.600 (#e11d48,
// hover rose.700 #be123c), warning is amber.700 (#b45309, hover
// amber.800 #92400e). The refactor fixed table had no status rules at
// all, and SSOT/studio labels still called the 500 steps
// Success/Destructive/Warning, so migrated code and the token picker
// both pointed at the pre-AA shades.
const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-refactor-status-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    fs.rmSync(tempDirs.pop()!, { recursive: true, force: true });
  }
});

describe('refactor status color mapping', () => {
  it('rewrites status hex/vars to semantic tokens and hover steps to hover tokens', () => {
    const tmp = makeTempDir();
    const target = path.join(tmp, 'page.tsx');
    fs.writeFileSync(
      target,
      'export const s = {'
        + ' successOld: "#10b981", success: "#047857", successHover: "#065f46",'
        + ' dangerOld: "#ef4444", danger: "#e11d48", dangerHover: "#be123c",'
        + ' warningOld: "#f59e0b", warning: "#b45309", warningHover: "#92400e",'
        + ' sVar: "var(--atom-palette-emerald-700)", sHoverVar: "var(--atom-palette-emerald-800)",'
        + ' dVar: "var(--atom-palette-rose-600)", dHoverVar: "var(--atom-palette-rose-700)",'
        + ' wVar: "var(--atom-palette-amber-700)", wHoverVar: "var(--atom-palette-amber-800)" };\n',
      'utf-8',
    );

    scanAndRefactorDirectory(tmp, { fix: true });
    const updated = fs.readFileSync(target, 'utf-8');

    expect(updated).toContain('successOld: "var(--atom-color-success)"');
    expect(updated).toContain('success: "var(--atom-color-success)"');
    expect(updated).toContain('successHover: "var(--atom-color-success-hover)"');
    expect(updated).toContain('dangerOld: "var(--atom-color-danger)"');
    expect(updated).toContain('danger: "var(--atom-color-danger)"');
    expect(updated).toContain('dangerHover: "var(--atom-color-danger-hover)"');
    expect(updated).toContain('warningOld: "var(--atom-color-warning)"');
    expect(updated).toContain('warning: "var(--atom-color-warning)"');
    expect(updated).toContain('warningHover: "var(--atom-color-warning-hover)"');
    expect(updated).toContain('sVar: "var(--atom-color-success)"');
    expect(updated).toContain('sHoverVar: "var(--atom-color-success-hover)"');
    expect(updated).toContain('dVar: "var(--atom-color-danger)"');
    expect(updated).toContain('dHoverVar: "var(--atom-color-danger-hover)"');
    expect(updated).toContain('wVar: "var(--atom-color-warning)"');
    expect(updated).toContain('wHoverVar: "var(--atom-color-warning-hover)"');
  });

  it('labels the AA fill steps, not the 500 steps, as Success/Destructive/Warning', () => {
    const root = path.resolve(__dirname, '..');
    for (const rel of [
      'tokens/tokens.json',
      'lib/data/studioData.ts',
      'components/studio/previews/FormStudioPreviews.tsx',
    ]) {
      const src = fs.readFileSync(path.join(root, rel), 'utf-8');
      expect(src, rel).not.toContain('Emerald 500 (Success)');
      expect(src, rel).not.toContain('Rose 500 (Destructive)');
      expect(src, rel).not.toContain('Amber 500 (Warning)');
      expect(src, rel).not.toContain('Blue 500 (Primary)');
      expect(src, rel).not.toContain('Blue 600 (Hover)');
    }
    const tokens = fs.readFileSync(path.join(root, 'tokens/tokens.json'), 'utf-8');
    expect(tokens).toContain('Emerald 700 (Success)');
    expect(tokens).toContain('Rose 600 (Destructive)');
    expect(tokens).toContain('Amber 700 (Warning)');
  });
});
