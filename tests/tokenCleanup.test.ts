import { spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import {
  buildTokenCleanupReport,
  extractTokenReferences,
  renderTokenCleanupMarkdown,
} from '../lib/services/tokenCleanup';
import type { AtomManifest } from '../lib/services/atomManifest';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8')) as AtomManifest;

describe('token cleanup report', () => {
  it('classifies bound / source-used / palette / truly-unused', () => {
    const fake = {
      tokens: { ids: ['--atom-color-primary', '--atom-bg-muted', '--atom-palette-blue-900', '--atom-space-16'] },
      components: [{ id: 'button', tokenRefs: ['--atom-color-primary'] }],
      templates: [],
    } as unknown as AtomManifest;
    const report = buildTokenCleanupReport(fake, [
      { path: 'css/base/x.css', text: '.a{color:var(--atom-bg-muted)}' },
    ]);
    const byToken = Object.fromEntries(report.entries.map((e) => [e.token, e.classification]));
    expect(byToken['--atom-color-primary']).toBe('bound');
    expect(byToken['--atom-bg-muted']).toBe('source-used');
    expect(byToken['--atom-palette-blue-900']).toBe('palette-foundation');
    expect(byToken['--atom-space-16']).toBe('truly-unused');
    expect(report.trulyUnused).toEqual(['--atom-space-16']);
    expect(renderTokenCleanupMarkdown(report)).toContain('--atom-space-16');
  });

  it('extracts only var() references', () => {
    expect(extractTokenReferences('color:var(--atom-color-primary); --atom-space-2: 8px;')).toEqual([
      '--atom-color-primary',
    ]);
  });

  it('real manifest: counts partition all tokens, truly-unused subset of audit-unused', () => {
    const run = spawnSync('npx', ['tsx', 'src/cli.ts', 'tokens', '--cleanup', '--json'], {
      cwd: REPO, encoding: 'utf-8', timeout: 60_000,
    });
    expect(run.status).toBe(0);
    const report = JSON.parse(run.stdout);
    const sum = Object.values(report.counts).reduce((a: number, b: any) => a + b, 0);
    expect(sum).toBe(report.totalTokens);
    expect(report.totalTokens).toBe(manifest.tokens.ids.length);
    // Source cross-check must rescue some audit-"unused" tokens.
    expect(report.counts['source-used']).toBeGreaterThan(0);
    expect(report.trulyUnused.length).toBeLessThan(81);
  }, 60_000);
});
