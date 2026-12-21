import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { runDoctorChecks } from '../lib/services/doctor';

function project(files: Record<string, unknown>) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-doctor-extends-'));
  for (const [rel, value] of Object.entries(files)) {
    const abs = path.join(dir, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, typeof value === 'string' ? value : JSON.stringify(value));
  }
  return runDoctorChecks(dir).find((c) => c.id === 'tsconfig-alias')!;
}

describe('doctor tsconfig extends alias inheritance', () => {
  it('passes when the alias is inherited from an extended base config', () => {
    const check = project({
      'tsconfig.json': { extends: './tsconfig.base.json', compilerOptions: { strict: true } },
      'tsconfig.base.json': { compilerOptions: { paths: { '@/*': ['./*'] } } },
    });
    expect(check.status).toBe('pass');
    expect(check.detail).toContain('tsconfig.base.json');
  });

  it('warns unfixable when the inherited alias points at src/', () => {
    const check = project({
      'tsconfig.json': { extends: './tsconfig.base.json' },
      'tsconfig.base.json': { compilerOptions: { paths: { '@/*': ['./src/*'] } } },
    });
    expect(check.status).toBe('warn');
    // --fix adding a local override would silently repoint every @/ import.
    expect(check.fixable).toBe(false);
    expect(check.detail).toContain('src/components/ui');
  });

  it('resolves inherited paths relative to the base config location', () => {
    const check = project({
      'tsconfig.json': { extends: './config/tsconfig.base.json' },
      'config/tsconfig.base.json': { compilerOptions: { paths: { '@/*': ['../*'] } } },
    });
    expect(check.status).toBe('pass');
  });

  it('applies an inherited baseUrl to local paths', () => {
    const check = project({
      'tsconfig.json': {
        extends: './tsconfig.base.json',
        compilerOptions: { paths: { '@/*': ['./*'] } },
      },
      'tsconfig.base.json': { compilerOptions: { baseUrl: './src' } },
    });
    expect(check.status).toBe('warn');
    expect(check.fixable).toBe(false);
  });

  it('lets later array extends entries win over earlier ones', () => {
    const check = project({
      'tsconfig.json': { extends: ['./a.json', './b.json'] },
      'a.json': { compilerOptions: { paths: { '@/*': ['./src/*'] } } },
      'b.json': { compilerOptions: { paths: { '@/*': ['./*'] } } },
    });
    expect(check.status).toBe('pass');
  });

  it('resolves a package extends through node_modules', () => {
    const check = project({
      'tsconfig.json': { extends: '@acme/tsconfig/base.json' },
      'node_modules/@acme/tsconfig/base.json': {
        compilerOptions: { paths: { '@/*': ['./*'] } },
      },
    });
    // Paths in a package base resolve relative to that package, not the
    // project root, so this alias does not reach components/ui.
    expect(check.status).toBe('warn');
    expect(check.fixable).toBe(false);
  });

  it('fails unfixable on a missing or cyclic extends target instead of guessing', () => {
    const missing = project({ 'tsconfig.json': { extends: './nope.json' } });
    expect(missing.status).toBe('fail');
    expect(missing.fixable).toBe(false);
    expect(missing.detail).toContain('nope.json');

    const cyclic = project({
      'tsconfig.json': { extends: './a.json' },
      'a.json': { extends: './tsconfig.json' },
    });
    expect(cyclic.status).toBe('fail');
    expect(cyclic.fixable).toBe(false);
  });
});
