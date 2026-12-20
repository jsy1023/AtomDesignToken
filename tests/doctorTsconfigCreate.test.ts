import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { applyDoctorFixes, runDoctorChecks } from '../lib/services/doctor';

const REPO = path.resolve(__dirname, '..');
const fixers = {
  pkgRoot: REPO,
  linkCss: () => ({ updatedFiles: [], alreadyLinkedFiles: [], foundCssFiles: [] }),
  writeMcpConfig: (cwd: string) => ({ path: path.join(cwd, '.mcp.json'), created: true }),
  installComponent: () => undefined,
};

function fixTsconfig(dir: string) {
  const checks = runDoctorChecks(dir).filter((c) => c.id === 'tsconfig-alias');
  applyDoctorFixes(dir, checks, fixers);
  return JSON.parse(fs.readFileSync(path.join(dir, 'tsconfig.json'), 'utf-8'));
}

describe('doctor --fix tsconfig creation', () => {
  it('creates a React-ready tsconfig when none exists, not paths only', () => {
    // init -> doctor --fix -> recipe -> plan --code writes .tsx files;
    // a paths-only tsconfig then fails tsc with "--jsx is not set"
    // even though doctor reported the alias check as fixed.
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-doctor-tsconfig-'));
    const tsconfig = fixTsconfig(dir);
    expect(tsconfig.compilerOptions.paths['@/*']).toEqual(['./*']);
    expect(tsconfig.compilerOptions.jsx).toBe('react-jsx');
    expect(tsconfig.compilerOptions.moduleResolution).toBe('bundler');
    expect(tsconfig.compilerOptions.module).toBe('ESNext');
    expect(tsconfig.compilerOptions.skipLibCheck).toBe(true);
  });

  it('only adds the alias to an existing tsconfig, preserving user options', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-doctor-tsconfig-'));
    fs.writeFileSync(
      path.join(dir, 'tsconfig.json'),
      JSON.stringify({ compilerOptions: { strict: false, jsx: 'preserve' } }),
    );
    const tsconfig = fixTsconfig(dir);
    expect(tsconfig.compilerOptions.paths['@/*']).toEqual(['./*']);
    expect(tsconfig.compilerOptions.strict).toBe(false);
    expect(tsconfig.compilerOptions.jsx).toBe('preserve');
    expect(tsconfig.compilerOptions.moduleResolution).toBeUndefined();
  });
});
