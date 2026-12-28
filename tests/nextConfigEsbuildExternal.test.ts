import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

// app/api/tokens imports studioRegistryServer, which loads esbuild at
// runtime via createRequire. Without serverExternalPackages, Next
// webpack tries to bundle the native esbuild package and the
// production build (Vercel) fails to compile.
describe('next.config esbuild external', () => {
  it('keeps esbuild external to the server bundle', () => {
    const config = readFileSync(path.join(process.cwd(), 'next.config.ts'), 'utf8');
    expect(config).toMatch(/serverExternalPackages:\s*\[\s*"esbuild"\s*\]/);
  });
});
