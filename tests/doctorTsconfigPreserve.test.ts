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

function fixAlias(dir: string): string {
  const checks = runDoctorChecks(dir).filter((c) => c.id === 'tsconfig-alias');
  expect(checks[0].fixable).toBe(true);
  applyDoctorFixes(dir, checks, fixers);
  return fs.readFileSync(path.join(dir, 'tsconfig.json'), 'utf-8');
}

function project(files: Record<string, string>): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-doctor-tsconfig-keep-'));
  for (const [rel, content] of Object.entries(files)) {
    const abs = path.join(dir, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content);
  }
  return dir;
}

describe('doctor --fix tsconfig preservation', () => {
  it('keeps comments and other aliases when adding @/* to an existing paths block', () => {
    const dir = project({
      'tsconfig.json': `{
  // strict는 레거시 마이그레이션 전까지 끈다
  "compilerOptions": {
    "strict": false,
    "paths": {
      /* 앱 내부 별칭 */
      "~/*": ["./src/*"],
    }
  }
}
`,
    });
    const next = fixAlias(dir);
    expect(next).toContain('// strict는 레거시 마이그레이션 전까지 끈다');
    expect(next).toContain('/* 앱 내부 별칭 */');
    expect(next).toContain('"~/*": ["./src/*"]');
    expect(next).toContain('"@/*"');
    const recheck = runDoctorChecks(dir).find((c) => c.id === 'tsconfig-alias')!;
    expect(recheck.status).toBe('pass');
  });

  it('keeps comments when compilerOptions has no paths yet', () => {
    const dir = project({
      'tsconfig.json': `{
  "compilerOptions": {
    // jsx는 번들러가 처리한다
    "jsx": "preserve"
  },
  "include": ["src"]
}
`,
    });
    const next = fixAlias(dir);
    expect(next).toContain('// jsx는 번들러가 처리한다');
    expect(next).toContain('"include": ["src"]');
    const recheck = runDoctorChecks(dir).find((c) => c.id === 'tsconfig-alias')!;
    expect(recheck.status).toBe('pass');
  });

  it('does not drop aliases inherited from an extended base config', () => {
    // TS does not merge paths across extends: a local paths block
    // replaces the inherited one, so adding only @/* locally would
    // silently delete every inherited alias.
    const dir = project({
      'tsconfig.json': JSON.stringify({ extends: './config/tsconfig.base.json' }),
      'config/tsconfig.base.json': JSON.stringify({
        compilerOptions: { paths: { '~/*': ['./src/*'] } },
      }),
    });
    const next = fixAlias(dir);
    const parsed = JSON.parse(next);
    // Inherited entry pointed at config/src/*; copied locally it must
    // still resolve to the same directory.
    expect(parsed.compilerOptions.paths['~/*']).toEqual(['./config/src/*']);
    expect(parsed.compilerOptions.paths['@/*']).toEqual(['./*']);
    const recheck = runDoctorChecks(dir).find((c) => c.id === 'tsconfig-alias')!;
    expect(recheck.status).toBe('pass');
  });

  it('adds an alias that resolves to the project root under an inherited baseUrl', () => {
    const dir = project({
      'tsconfig.json': JSON.stringify({ extends: './tsconfig.base.json' }),
      'tsconfig.base.json': JSON.stringify({
        compilerOptions: { baseUrl: './src', paths: { '~/*': ['./*'] } },
      }),
    });
    const next = fixAlias(dir);
    const parsed = JSON.parse(next);
    expect(parsed.compilerOptions.paths['~/*']).toEqual(['./*']);
    const recheck = runDoctorChecks(dir).find((c) => c.id === 'tsconfig-alias')!;
    expect(recheck.status).toBe('pass');
  });
});
