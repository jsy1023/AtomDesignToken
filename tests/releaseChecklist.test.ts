import { describe, expect, it } from 'vitest';
import { execFileSync } from 'child_process';
import {
  evaluateReleaseReadiness,
  formatReleaseLines,
  type ReleaseFacts,
} from '../lib/services/releaseChecklist';

const good: ReleaseFacts = {
  packageVersion: '0.20.0',
  sourceVersion: '0.20.0',
  changelogHasVersion: true,
  changelogHasUnreleased: false,
  manifestInSync: true,
  instructionsInSync: true,
  docsPresent: ['docs/component-registry.md'],
  docsMissing: [],
  testScriptPresent: true,
  testFileCount: 10,
  publishFilesIncludePostinstall: true,
};

describe('release readiness checklist', () => {
  it('ready when every gate passes', () => {
    const r = evaluateReleaseReadiness(good);
    expect(r.ready).toBe(true);
    expect(formatReleaseLines(r).at(-1)).toContain('준비 완료');
  });

  it('version mismatch and missing postinstall block release', () => {
    const r = evaluateReleaseReadiness({
      ...good,
      sourceVersion: '0.19.0',
      publishFilesIncludePostinstall: false,
    });
    expect(r.ready).toBe(false);
    expect(r.gates.filter((g) => !g.ok).map((g) => g.id)).toEqual([
      'version-match',
      'publish-files',
    ]);
  });

  it('unreleased changelog passes with a note', () => {
    const r = evaluateReleaseReadiness({
      ...good,
      changelogHasVersion: false,
      changelogHasUnreleased: true,
    });
    expect(r.gates.find((g) => g.id === 'changelog')?.ok).toBe(true);
  });

  it('CLI release --check --json reports gates for this repo', () => {
    const out = execFileSync('npx', ['tsx', 'src/cli.ts', 'release', '--check', '--json'], {
      encoding: 'utf-8',
    });
    const report = JSON.parse(out);
    expect(report.gates.map((g: { id: string }) => g.id)).toContain('manifest');
    expect(report.ready).toBe(true);
  });
});
