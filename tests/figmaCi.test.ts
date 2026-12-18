import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

// Sprint 5-2: the Figma plugin must be typechecked and built by CI so a
// plugin regression cannot land silently. The root build:figma script is
// the single entry point CI (and developers) run.
describe('Figma plugin CI wiring', () => {
  const root = process.cwd();

  it('root package.json exposes build:figma running plugin typecheck + build', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf-8'));
    const script = pkg.scripts?.['build:figma'] as string | undefined;
    expect(script, 'package.json missing build:figma script').toBeTruthy();
    expect(script).toContain('packages/figma-plugin');
    expect(script).toContain('typecheck');
    expect(script).toContain('build');
  });

  it('CI workflow runs build:figma', () => {
    const ci = fs.readFileSync(path.join(root, '.github/workflows/ci.yml'), 'utf-8');
    expect(ci).toContain('npm run build:figma');
  });

  it('plugin package keeps its own typecheck/build scripts', () => {
    const pkg = JSON.parse(
      fs.readFileSync(path.join(root, 'packages/figma-plugin/package.json'), 'utf-8'),
    );
    expect(pkg.scripts?.typecheck).toContain('tsc');
    expect(pkg.scripts?.build).toContain('esbuild');
  });
});
