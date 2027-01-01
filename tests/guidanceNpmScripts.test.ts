import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { getStudioDistDir } from '../src/studio/serverUtils';

const REPO = path.resolve(__dirname, '..');
const SOURCE_DIRS = ['src', 'lib', 'components', 'app'];

function collectSourceFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return collectSourceFiles(full);
    return /\.(ts|tsx)$/.test(entry.name) ? [full] : [];
  });
}

describe('npm run guidance in shipped source', () => {
  it('only names scripts that exist in package.json', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(REPO, 'package.json'), 'utf-8'));
    const scripts = new Set(Object.keys(pkg.scripts ?? {}));
    const missing: string[] = [];
    for (const dir of SOURCE_DIRS) {
      for (const file of collectSourceFiles(path.join(REPO, dir))) {
        const text = fs.readFileSync(file, 'utf-8');
        for (const match of text.matchAll(/npm run ([a-z][a-z0-9:_-]*)/g)) {
          if (!scripts.has(match[1])) {
            missing.push(`${path.relative(REPO, file)}: npm run ${match[1]}`);
          }
        }
      }
    }
    expect(missing).toEqual([]);
  });

  it('build:studio builds the studio SPA the fallback warning points at', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(REPO, 'package.json'), 'utf-8'));
    expect(pkg.scripts['build:studio']).toContain('scripts/build-studio-spa.mjs');
    expect(fs.existsSync(path.join(REPO, 'scripts/build-studio-spa.mjs'))).toBe(true);
  });

  it('resolves the studio SPA from the package, not the consumer cwd', () => {
    expect(getStudioDistDir()).toBe(path.join(REPO, 'dist', 'studio'));
  });
});
