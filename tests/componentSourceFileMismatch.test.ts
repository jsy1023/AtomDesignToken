import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { loadProjectRegistry } from '../lib/services/studioRegistryServer';

const REPO = path.resolve(__dirname, '..');

/** Consumer project whose SSOT button registration points at a typo'd file. */
function projectWithSourceFile(sourceFile: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-sourcefile-'));
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'components', 'ui'), { recursive: true });
  const doc = JSON.parse(fs.readFileSync(path.join(REPO, 'tokens', 'tokens.json'), 'utf-8'));
  doc.components.button.sourceFile = sourceFile;
  fs.writeFileSync(path.join(dir, 'tokens', 'tokens.json'), JSON.stringify(doc));
  // `atomsystem add button` installs here regardless of the SSOT typo.
  fs.writeFileSync(path.join(dir, 'components', 'ui', 'Button.tsx'), 'export const Button = () => null;\n');
  return dir;
}

describe('built-in component sourceFile registration', () => {
  it('reports a typo sourceFile instead of silently marking the installed component uninstalled', () => {
    const loaded = loadProjectRegistry(projectWithSourceFile('components/ui/Buton.tsx'));
    const errors = loaded.specErrors.flatMap((e) => e.errors).join(' ');
    expect(errors).toContain('"button"');
    expect(errors).toContain('components/ui/Buton.tsx');
    expect(errors).toContain('components/ui/Button.tsx');
  });

  it('accepts the canonical path and a case-variant file name', () => {
    for (const sourceFile of ['components/ui/Button.tsx', 'components/ui/button.tsx']) {
      const loaded = loadProjectRegistry(projectWithSourceFile(sourceFile));
      expect(loaded.specErrors).toEqual([]);
    }
  });
});
