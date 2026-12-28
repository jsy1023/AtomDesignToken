import fs from 'fs';
import os from 'os';
import { runCli } from './helpers/runCli';
import path from 'path';
import { describe, expect, it } from 'vitest';
import {
  compareVersions,
  generateMigrationGuide,
  parseChangelog,
  parseMigrationRange,
} from '../lib/services/migrationGuide';

const REPO = path.resolve(__dirname, '..');

const CHANGELOG = `# Changelog

## Unreleased

### Added
- 새 컴포넌트

### Removed
- 옛 토큰 --atom-old 제거

## v0.20.0

### Changed
- Button 기본 variant 변경

## v0.19.0
- 이전 릴리스
`;

describe('migration guide generation', () => {
  it('parses version sections and categories', () => {
    const sections = parseChangelog(CHANGELOG);
    expect(sections.map((s) => s.version)).toEqual(['Unreleased', '0.20.0', '0.19.0']);
    expect(sections[0].categories.Added).toEqual(['새 컴포넌트']);
  });

  it('selects the crossed range oldest-first and flags breaking items', () => {
    const guide = generateMigrationGuide(CHANGELOG, { from: '0.19.0', to: 'unreleased' });
    expect(guide.sections.map((s) => s.version)).toEqual(['0.20.0', 'Unreleased']);
    expect(guide.breaking.some((b) => b.includes('--atom-old'))).toBe(true);
    expect(guide.markdown).toContain('업그레이드 체크리스트');
    expect(guide.markdown).toContain('tokens --cleanup');
  });

  it('empty range is reported, not silently blank', () => {
    const guide = generateMigrationGuide(CHANGELOG, { from: '0.20.0', to: '0.20.0' });
    expect(guide.sections).toEqual([]);
    expect(guide.markdown).toContain('섹션이 없다');
  });

  it('compareVersions orders Unreleased last', () => {
    expect(compareVersions('0.19.0', '0.20.0')).toBe(-1);
    expect(compareVersions('Unreleased', '9.9.9')).toBe(1);
    expect(compareVersions('v1.0.0', '1.0.0')).toBe(0);
  });

  it('parseMigrationRange rejects ranges that would print an empty guide', () => {
    // Each of these used to exit 0 with "breaking 후보 없음".
    for (const raw of [
      'banana..xyz',
      '0.19..unreleased',
      'unreleased..0.20.0',
      '0.25.0..0.19.0',
      '0.20.0..0.20.0',
      '0.19.0..0.20.0..extra',
      '0.19.0',
      '..unreleased',
    ]) {
      expect(parseMigrationRange(raw), raw).toHaveProperty('error');
    }
    expect(parseMigrationRange(' v0.19.0 .. Unreleased ')).toEqual({ from: '0.19.0', to: 'Unreleased' });
    expect(parseMigrationRange('0.19.0..v0.20.0')).toEqual({ from: '0.19.0', to: '0.20.0' });
  });

  it('CLI release --migration with an invalid range exits 2 without a guide', () => {
    for (const raw of ['banana..xyz', '0.25.0..0.19.0']) {
      const run = runCli(['src/cli.ts', 'release', `--migration=${raw}`],
        { cwd: REPO, encoding: 'utf-8', timeout: 60_000 }
      );
      expect(run.status, raw).toBe(2);
      expect(run.stdout).not.toContain('breaking 후보 없음');
      expect(run.stderr).toContain('--migration');
    }
  }, 60_000);

  it('CLI release --migration rejects a well-formed range with no changelog sections', () => {
    // 9.9.9..9.9.10 is a valid forward range but crosses no recorded
    // release; it used to exit 0 with ok:true and "breaking 후보 없음",
    // the same false reassurance parseMigrationRange rejects typos for.
    const out = path.join(os.tmpdir(), `atom-migration-empty-${process.pid}.md`);
    fs.rmSync(out, { force: true });
    const run = runCli(['src/cli.ts', 'release', '--migration=9.9.9..9.9.10', `--out=${out}`, '--json'],
      { cwd: REPO, encoding: 'utf-8', timeout: 60_000 }
    );
    expect(run.status).toBe(2);
    expect(run.stdout).not.toContain('"ok": true');
    expect(run.stdout).not.toContain('breaking 후보 없음');
    expect(run.stderr).toContain('9.9.9');
    expect(fs.existsSync(out)).toBe(false);
  }, 60_000);

  it('CLI release --migration generates from the real CHANGELOG', () => {
    const run = runCli(['src/cli.ts', 'release', '--migration=0.19.0..unreleased'],
      { cwd: REPO, encoding: 'utf-8', timeout: 60_000 }
    );
    expect(run.status).toBe(0);
    expect(run.stdout).toContain('마이그레이션 가이드');
    expect(run.stdout).toContain('Unreleased');
    expect(fs.existsSync(path.join(REPO, 'docs/migration-v0.19.0-to-unreleased.md'))).toBe(true);
  }, 60_000);

  it('CLI release --migration in a consumer project reads the package CHANGELOG, not the app one', () => {
    const consumer = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-migration-'));
    try {
      // The consumer's own app changelog must never become the atomsystem
      // migration guide; without one it used to fail outright (exit 2).
      fs.writeFileSync(path.join(consumer, 'CHANGELOG.md'),
        '# My App\n\n## v0.25.0\n### Added\n- MY APP FEATURE xyzzy\n\n## v0.20.0\n- old\n', 'utf-8');
      const run = runCli([path.join(REPO, 'src/cli.ts'), 'release', '--migration=0.20.0..unreleased'],
        { cwd: consumer, encoding: 'utf-8', timeout: 60_000 }
      );
      expect(run.status).toBe(0);
      expect(run.stdout).toContain('마이그레이션 가이드');
      expect(run.stdout).not.toContain('MY APP FEATURE xyzzy');
      // Real atomsystem sections crossed by the range are present.
      expect(run.stdout).toContain('v0.25.2');
    } finally {
      fs.rmSync(consumer, { recursive: true, force: true });
    }
  }, 60_000);

  it('published package includes CHANGELOG.md so the migration guide works from node_modules', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(REPO, 'package.json'), 'utf-8'));
    expect(pkg.files).toContain('CHANGELOG.md');
  });
});
