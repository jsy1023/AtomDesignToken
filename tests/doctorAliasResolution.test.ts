import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { runDoctorChecks } from '../lib/services/doctor';

function aliasCheck(tsconfig: unknown) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-doctor-alias-'));
  fs.writeFileSync(path.join(dir, 'tsconfig.json'), JSON.stringify(tsconfig));
  return runDoctorChecks(dir).find((c) => c.id === 'tsconfig-alias')!;
}

describe('doctor tsconfig alias resolution', () => {
  it('passes when @/* resolves to the installed components/ui location', () => {
    expect(aliasCheck({ compilerOptions: { paths: { '@/*': ['./*'] } } }).status).toBe('pass');
    expect(aliasCheck({ compilerOptions: { baseUrl: '.', paths: { '@/*': ['*'] } } }).status).toBe('pass');
    // A fallback entry that resolves correctly still lets imports resolve.
    expect(aliasCheck({ compilerOptions: { paths: { '@/*': ['./src/*', './*'] } } }).status).toBe('pass');
  });

  it('warns when @/* points at src/ but components install at the project root', () => {
    const check = aliasCheck({ compilerOptions: { paths: { '@/*': ['./src/*'] } } });
    expect(check.status).toBe('warn');
    // Rewriting the user's src alias would break their other @/ imports.
    expect(check.fixable).toBe(false);
    expect(check.detail).toContain('src/components/ui');
  });

  it('warns when baseUrl shifts an otherwise root-looking alias into src/', () => {
    const check = aliasCheck({ compilerOptions: { baseUrl: './src', paths: { '@/*': ['./*'] } } });
    expect(check.status).toBe('warn');
    expect(check.fixable).toBe(false);
  });

  it('does not pass on non-string or wildcard-less alias entries', () => {
    expect(aliasCheck({ compilerOptions: { paths: { '@/*': [123] } } }).status).not.toBe('pass');
    expect(aliasCheck({ compilerOptions: { paths: { '@/*': [''] } } }).status).not.toBe('pass');
    expect(aliasCheck({ compilerOptions: { paths: { '@/*': ['./src'] } } }).status).not.toBe('pass');
  });
});
