import { spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import {
  compareVersions,
  generateMigrationGuide,
  parseChangelog,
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

  it('CLI release --migration generates from the real CHANGELOG', () => {
    const run = spawnSync(
      'npx', ['tsx', 'src/cli.ts', 'release', '--migration=0.19.0..unreleased'],
      { cwd: REPO, encoding: 'utf-8', timeout: 60_000 }
    );
    expect(run.status).toBe(0);
    expect(run.stdout).toContain('마이그레이션 가이드');
    expect(run.stdout).toContain('Unreleased');
    expect(fs.existsSync(path.join(REPO, 'docs/migration-v0.19.0-to-unreleased.md'))).toBe(true);
  }, 60_000);
});
