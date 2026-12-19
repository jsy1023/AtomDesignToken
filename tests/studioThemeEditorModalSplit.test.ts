import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

// 1219 Task 5: StudioThemeEditorModal.tsx (554 lines) keeps state/handlers
// and delegates markup to themeEditor/ section modules. Each file stays
// <=500 lines and the public component/props stay in the modal file.
describe('StudioThemeEditorModal module split (1219 Task 5)', () => {
  const root = process.cwd();
  const read = (rel: string) => fs.readFileSync(path.join(root, rel), 'utf8');
  const sections = [
    'components/studio/themeEditor/ThemeEditorMetaSection.tsx',
    'components/studio/themeEditor/ThemeEditorPaletteSections.tsx',
    'components/studio/themeEditor/ThemeEditorTypesPreviewSection.tsx',
  ];

  it('keeps the modal and every section module at or under 500 lines', () => {
    for (const rel of ['components/studio/StudioThemeEditorModal.tsx', ...sections]) {
      expect(read(rel).split('\n').length, rel).toBeLessThanOrEqual(500);
    }
  });

  it('keeps the public API in StudioThemeEditorModal and wires all sections', () => {
    const main = read('components/studio/StudioThemeEditorModal.tsx');
    expect(main).toContain('export interface StudioThemeEditorModalProps');
    expect(main).toContain('export function StudioThemeEditorModal');
    expect(main).toContain('<ThemeEditorMetaSection');
    expect(main).toContain('<ThemeEditorPaletteSections');
    expect(main).toContain('<ThemeEditorTypesPreviewSection');
    expect(read(sections[0])).toContain('export function ThemeEditorMetaSection');
    expect(read(sections[1])).toContain('export function ThemeEditorPaletteSections');
    expect(read(sections[2])).toContain('export function ThemeEditorTypesPreviewSection');
  });
});
