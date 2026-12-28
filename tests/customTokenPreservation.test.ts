// A designer-added custom token in the SSOT (theme.semantic.brand,
// palette.brand.*) compiled and checked fine via build:tokens/theme,
// but `atomsystem sync` (and every saveProjectRegistry caller: studio
// save, analyze --import) regenerated tokens.json from the known
// registry model only and silently deleted it behind ok:true — after
// which check still passed while screens referencing
// var(--atom-color-brand) broke.
import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { loadProjectRegistry, saveProjectRegistry } from '../lib/services/studioRegistryServer';

const tempDirs: string[] = [];

function createTempProject(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-custom-token-'));
  tempDirs.push(dir);
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'css'), { recursive: true });
  const doc = JSON.parse(
    fs.readFileSync(path.resolve(process.cwd(), 'tokens', 'tokens.json'), 'utf-8')
  );
  doc.theme.semantic.brand = { $value: '#123456', $type: 'color', variable: '--atom-color-brand' };
  doc.palette.brand = {
    main: { $value: '#123456', $type: 'color', variable: '--atom-palette-brand-main' },
  };
  fs.writeFileSync(path.join(dir, 'tokens', 'tokens.json'), JSON.stringify(doc, null, 2));
  fs.writeFileSync(path.join(dir, 'css', 'atom-ui.css'), ':root {}\n', 'utf-8');
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('custom SSOT tokens survive a registry save (sync path)', () => {
  it('keeps custom semantic and palette token groups in tokens.json and CSS', () => {
    const dir = createTempProject();
    const loaded = loadProjectRegistry(dir);
    saveProjectRegistry(dir, loaded.registry);

    const doc = JSON.parse(fs.readFileSync(path.join(dir, 'tokens', 'tokens.json'), 'utf-8'));
    expect(doc.theme.semantic.brand).toEqual({
      $value: '#123456',
      $type: 'color',
      variable: '--atom-color-brand',
    });
    expect(doc.palette.brand.main.variable).toBe('--atom-palette-brand-main');

    const css = fs.readFileSync(path.join(dir, 'css', 'atom-ui.css'), 'utf-8');
    expect(css).toContain('--atom-color-brand');
    expect(css).toContain('--atom-palette-brand-main');
  });
});
