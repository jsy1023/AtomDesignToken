import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, it, expect } from 'vitest';
import { scanAndRefactorDirectory } from '../src/refactorEngine';

// Fill-color contrast decision (2026-12-16): primary is blue.600
// (#1b64da), hover is blue.700 (#1d4ed8). The refactor fixed table
// still mapped the exact primary hex/var to --accent-primary-hover,
// so `refactor --fix` darkened every primary surface one step, and
// the hover hex had no fixed rule at all.
const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-refactor-primary-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    fs.rmSync(tempDirs.pop()!, { recursive: true, force: true });
  }
});

describe('refactor primary color mapping', () => {
  it('rewrites the primary hex/var to --accent-primary and hover to --accent-primary-hover', () => {
    const tmp = makeTempDir();
    const target = path.join(tmp, 'page.tsx');
    fs.writeFileSync(
      target,
      'export const s = { primary: "#1b64da", hover: "#1d4ed8", '
        + 'pVar: "var(--atom-palette-blue-600)", hVar: "var(--atom-palette-blue-700)" };\n',
      'utf-8',
    );

    scanAndRefactorDirectory(tmp, { fix: true });
    const updated = fs.readFileSync(target, 'utf-8');

    expect(updated).toContain('primary: "var(--accent-primary)"');
    expect(updated).toContain('hover: "var(--accent-primary-hover)"');
    expect(updated).toContain('pVar: "var(--accent-primary)"');
    expect(updated).toContain('hVar: "var(--accent-primary-hover)"');
  });

  it('does not label blue.500 as Brand Primary or blue.600 as Primary Hover in SSOT/studio data', () => {
    const root = path.resolve(__dirname, '..');
    for (const rel of ['tokens/tokens.json', 'lib/data/studioData.ts']) {
      const src = fs.readFileSync(path.join(root, rel), 'utf-8');
      expect(src, rel).not.toContain('Blue 500 (Brand Primary)');
      expect(src, rel).not.toContain('Blue 600 (Primary Hover)');
      expect(src, rel).toContain('Blue 600 (Brand Primary)');
    }
  });
});
