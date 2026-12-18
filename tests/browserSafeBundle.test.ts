import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const root = join(__dirname, '..');

describe('browser-safe bundle (Phase 0-3)', () => {
  it('src/index.ts does not export the Node-only refactorEngine', () => {
    const src = readFileSync(join(root, 'src/index.ts'), 'utf8');
    expect(src).not.toContain("from './refactorEngine'");
  });

  it('package.json exposes ./node subpath and css sideEffects', () => {
    const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
    expect(pkg.exports['./node']).toBeTruthy();
    expect(pkg.sideEffects).toEqual(['*.css']);
  });

  it('dist/index.js contains no fs dependency when built', () => {
    const dist = join(root, 'dist/index.js');
    if (!existsSync(dist)) return; // build:lib gate covers the built artifact
    const bundle = readFileSync(dist, 'utf8');
    expect(bundle).not.toMatch(/node:fs|require\(["']fs["']\)|from\s+["']fs["']/);
  });
});
