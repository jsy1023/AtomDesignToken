import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

// 1219 Task 5: StudioThemeManager.tsx (738 lines) keeps state/handlers and
// delegates markup to themeManager/ThemeListPane + ThemeWorkbench, with
// shared constants in themeManager/themeManagerConstants. Each file stays <=500 lines
// and the public component/props stay in StudioThemeManager.tsx.
describe('StudioThemeManager module split (1219 Task 5)', () => {
  const root = process.cwd();
  const read = (rel: string) => fs.readFileSync(path.join(root, rel), 'utf8');

  it('keeps the manager and every pane module at or under 500 lines', () => {
    for (const rel of [
      'components/studio/StudioThemeManager.tsx',
      'components/studio/themeManager/ThemeListPane.tsx',
      'components/studio/themeManager/ThemeWorkbench.tsx',
      'components/studio/themeManager/themeManagerConstants.ts',
    ]) {
      expect(read(rel).split('\n').length, rel).toBeLessThanOrEqual(500);
    }
  });

  it('keeps the public API in StudioThemeManager and wires both panes', () => {
    const main = read('components/studio/StudioThemeManager.tsx');
    expect(main).toContain('export interface StudioThemeManagerProps');
    expect(main).toContain('export function StudioThemeManager');
    expect(main).toContain('<ThemeListPane');
    expect(main).toContain('<ThemeWorkbench');
    expect(read('components/studio/themeManager/ThemeListPane.tsx')).toContain(
      'export function ThemeListPane'
    );
    expect(read('components/studio/themeManager/ThemeWorkbench.tsx')).toContain(
      'export function ThemeWorkbench'
    );
  });
});
