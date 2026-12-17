import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { COMPONENT_MAP } from '../lib/services/componentDeps';

const NEW = ['date-picker', 'dropdown-menu', 'stepper', 'rating', 'toggle-group', 'combobox'];
describe('new components', () => {
  it('are registered, exported, atom-CSS only, and in manifest', () => {
    const index = fs.readFileSync(path.join(process.cwd(), 'components/ui/index.ts'), 'utf8');
    const manifest = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'atom.manifest.json'), 'utf8'));
    for (const id of NEW) {
      expect(COMPONENT_MAP[id], id).toBeTruthy();
      const file = COMPONENT_MAP[id];
      expect(index).toContain(`./${file.replace('.tsx', '')}`);
      const src = fs.readFileSync(path.join(process.cwd(), 'components/ui', file), 'utf8');
      expect(src).not.toMatch(/className="[^"]*\b(flex|grid|px-|py-|bg-|items-|justify-|gap-)\b/);
      const entry = manifest.components.find((c: any) => c.id === id);
      expect(entry, id).toBeTruthy();
      expect(entry.installed).toBe(true);
      expect(entry.figma?.componentSetName || entry.figmaName || entry.name).toBeTruthy();
    }
  });
});

describe('command palette', () => {
  it('is registered with keyboard support and atom CSS', () => {
    const src = fs.readFileSync(path.join(process.cwd(), 'components/ui/CommandPalette.tsx'), 'utf8');
    expect(src).toContain('metaKey');
    expect(src).toContain('nextEnabledNavIndex');
    expect(src).toContain('aria-activedescendant');
    expect(COMPONENT_MAP['command-palette']).toBe('CommandPalette.tsx');
    const css = fs.readFileSync(path.join(process.cwd(), 'css/base/surfaces.css'), 'utf8');
    expect(css).toContain('.atom-command-palette-item--active');
  });
});
