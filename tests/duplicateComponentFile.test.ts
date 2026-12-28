import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import {
  loadProjectRegistry,
  saveProjectRegistry,
} from '../lib/services/studioRegistryServer';

/** Consumer project with the given components/ui files and no SSOT yet. */
function projectWithUiFiles(files: string[]): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-dupe-file-'));
  fs.mkdirSync(path.join(dir, 'components', 'ui'), { recursive: true });
  for (const file of files) {
    // Export the name the file registers under, like a real component
    // file; SideMenu is the alias file re-exporting Sidebar.
    const code =
      file === 'SideMenu.tsx'
        ? "export * from './Sidebar';\n"
        : `export const ${file
            .replace(/\.tsx$/, '')
            .split('-')
            .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
            .join('')} = () => null;\n`;
    fs.writeFileSync(path.join(dir, 'components', 'ui', file), code);
  }
  return dir;
}

describe('duplicate component files for one id', () => {
  it('reports two files that map to the same component id instead of silently dropping one', () => {
    // A rename leftover: the designer edits metric-badge.tsx while the
    // registry, manifest and generated imports point at MetricBadge.tsx.
    const loaded = loadProjectRegistry(
      projectWithUiFiles(['metric-badge.tsx', 'MetricBadge.tsx'])
    );
    const errors = loaded.specErrors.flatMap((e) => e.errors).join(' ');
    expect(errors).toContain('"metric-badge"');
    expect(errors).toContain('components/ui/metric-badge.tsx');
    expect(errors).toContain('components/ui/MetricBadge.tsx');
    // Still exactly one registration; the error is what stops the
    // silent success, not a second manifest entry.
    expect(
      loaded.registry.components.filter((c) => c.id === 'metric-badge')
    ).toHaveLength(1);
  });

  it('accepts a single case-variant file', () => {
    const loaded = loadProjectRegistry(projectWithUiFiles(['metric-badge.tsx']));
    expect(loaded.specErrors).toEqual([]);
    expect(
      loaded.registry.components.find((c) => c.id === 'metric-badge')?.sourceFile
    ).toBe('components/ui/metric-badge.tsx');
  });

  it('follows a case-variant rename of the registered file instead of pointing at the deleted path', () => {
    const dir = projectWithUiFiles(['MetricBadge.tsx']);
    saveProjectRegistry(dir, loadProjectRegistry(dir).registry);
    // Designer renames to the kebab-case convention; the old path is gone.
    fs.renameSync(
      path.join(dir, 'components', 'ui', 'MetricBadge.tsx'),
      path.join(dir, 'components', 'ui', 'metric-badge.tsx')
    );
    const loaded = loadProjectRegistry(dir);
    expect(loaded.specErrors).toEqual([]);
    expect(
      loaded.registry.components.find((c) => c.id === 'metric-badge')?.sourceFile
    ).toBe('components/ui/metric-badge.tsx');
  });

  it('accepts alias files that resolve to a built-in (SideMenu re-exports Sidebar)', () => {
    const loaded = loadProjectRegistry(
      projectWithUiFiles(['Sidebar.tsx', 'SideMenu.tsx'])
    );
    expect(loaded.specErrors).toEqual([]);
  });
});
