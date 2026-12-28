import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import {
  loadProjectRegistry,
  saveProjectRegistry,
} from '../lib/services/studioRegistryServer';

/** Consumer project whose MyWidget.tsx was auto-discovered and saved to the SSOT. */
function projectWithSavedWidget(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-ghost-'));
  fs.mkdirSync(path.join(dir, 'components', 'ui'), { recursive: true });
  fs.writeFileSync(
    path.join(dir, 'components', 'ui', 'MyWidget.tsx'),
    'export const MyWidget = () => null;\n'
  );
  saveProjectRegistry(dir, loadProjectRegistry(dir).registry);
  return dir;
}

describe('auto-discovered component whose file was deleted or renamed', () => {
  // sync auto-registers components/ui/*.tsx into the SSOT, but deleting
  // or renaming the file left the registration behind forever: sync and
  // check reported success, the manifest/AI instructions kept offering
  // the ghost component, and plan validation accepted it while the
  // generated import pointed at a file that no longer exists.
  it('reports the ghost registration instead of passing silently', () => {
    const dir = projectWithSavedWidget();
    fs.rmSync(path.join(dir, 'components', 'ui', 'MyWidget.tsx'));
    const loaded = loadProjectRegistry(dir);
    const errors = loaded.specErrors.flatMap((e) => e.errors).join(' ');
    expect(errors).toContain('"my-widget"');
    expect(errors).toContain('components/ui/MyWidget.tsx');
    expect(errors).toMatch(/restore|remove/);
  });

  it('reports only the old id after a rename, the new file registers cleanly', () => {
    const dir = projectWithSavedWidget();
    fs.renameSync(
      path.join(dir, 'components', 'ui', 'MyWidget.tsx'),
      path.join(dir, 'components', 'ui', 'YourWidget.tsx')
    );
    fs.writeFileSync(
      path.join(dir, 'components', 'ui', 'YourWidget.tsx'),
      'export const YourWidget = () => null;\n'
    );
    const loaded = loadProjectRegistry(dir);
    const errors = loaded.specErrors.flatMap((e) => e.errors).join(' ');
    expect(errors).toContain('"my-widget"');
    expect(errors).not.toContain('"your-widget"');
    expect(
      loaded.registry.components.some((c) => c.id === 'your-widget')
    ).toBe(true);
  });

  it('accepts the component while its file exists', () => {
    const dir = projectWithSavedWidget();
    expect(loadProjectRegistry(dir).specErrors).toEqual([]);
  });

  it('does not flag built-ins that are simply not installed yet', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-ghost-'));
    saveProjectRegistry(dir, loadProjectRegistry(dir).registry);
    expect(loadProjectRegistry(dir).specErrors).toEqual([]);
  });

  it('does not flag a spec-registered component whose file is not written yet', () => {
    // submit/studio registration (autoDiscovered: false) may precede the
    // code file in the Figma-first flow; only file-discovered
    // registrations lose their basis when the file disappears.
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-ghost-'));
    fs.mkdirSync(path.join(dir, 'components', 'ui'), { recursive: true });
    fs.writeFileSync(
      path.join(dir, 'components', 'ui', 'MyWidget.tsx'),
      'export const MyWidget = () => null;\n'
    );
    const registry = loadProjectRegistry(dir).registry;
    const widget = registry.components.find((c) => c.id === 'my-widget');
    if (widget) widget.autoDiscovered = false;
    saveProjectRegistry(dir, registry);
    fs.rmSync(path.join(dir, 'components', 'ui', 'MyWidget.tsx'));
    expect(loadProjectRegistry(dir).specErrors).toEqual([]);
  });
});
