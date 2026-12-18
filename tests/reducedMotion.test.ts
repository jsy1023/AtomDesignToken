import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), 'utf8');

/**
 * Pattern audit (2026-12-18): prefers-reduced-motion only covered the
 * indeterminate progress bar and skeleton. Every other motion in the shipped
 * CSS — modal entrance, slide/fade/zoom utilities, switch thumb, sidebar
 * width, toast/offcanvas transitions (40+ transition declarations) — kept
 * animating for users who asked their OS for reduced motion (criterion 5).
 */
describe('prefers-reduced-motion coverage', () => {
  const surfaces = read('css/base/surfaces.css');
  const bundled = read('css/atom-ui.css');

  it('ships a global reduced-motion block for atom classes in source and bundle', () => {
    for (const css of [surfaces, bundled]) {
      const mediaIdx = css.lastIndexOf('@media (prefers-reduced-motion: reduce)');
      expect(mediaIdx).toBeGreaterThan(-1);
      const block = css.slice(mediaIdx);
      // Applies to every atom-* class, not an enumerated few that will drift.
      expect(block).toContain('[class*="atom-"]');
      expect(block).toMatch(/animation-duration:\s*0\.01ms\s*!important/);
      expect(block).toMatch(/animation-iteration-count:\s*1\s*!important/);
      expect(block).toMatch(/transition-duration:\s*0\.01ms\s*!important/);
    }
  });

  it('keeps the loading spinner perceptible instead of freezing it', () => {
    const mediaIdx = surfaces.lastIndexOf('@media (prefers-reduced-motion: reduce)');
    const block = surfaces.slice(mediaIdx);
    expect(block).toMatch(/\.atom-spinner\s*\{[^}]*animation-duration:\s*1s\s*!important/);
    expect(block).toMatch(/\.atom-spinner\s*\{[^}]*animation-iteration-count:\s*infinite\s*!important/);
  });

  it('keeps the existing progress/skeleton reduced-motion fallbacks', () => {
    expect(surfaces).toContain('.atom-progress-indeterminate { animation: none;');
    expect(surfaces).toContain('.atom-skeleton { animation: none; }');
  });
});
