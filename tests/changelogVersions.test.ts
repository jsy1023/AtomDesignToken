import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseChangelog } from '../lib/services/migrationGuide';

const changelog = readFileSync(new URL('../CHANGELOG.md', import.meta.url), 'utf8');

describe('CHANGELOG version sections', () => {
  it('records every published release since v0.19.0, newest first', () => {
    const versions = parseChangelog(changelog).map((s) => s.version);
    expect(versions.slice(0, 6)).toEqual([
      'Unreleased', '0.25.2', '0.25.1', '0.25.0', '0.24.0', '0.23.1',
    ]);
    expect(versions).toContain('0.19.0');
  });

  it('does not present already-published work as an unreleased v0.20.0 candidate', () => {
    expect(changelog).not.toContain('다음 릴리스 후보: **v0.20.0**');
  });

  it('every recorded release has at least one item', () => {
    for (const section of parseChangelog(changelog)) {
      const items = Object.values(section.categories).flat();
      expect(items.length, section.version).toBeGreaterThan(0);
    }
  });
});
