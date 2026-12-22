import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import {
  buildTokenCleanupReport,
  collectTokenCleanupSources,
  extractTokenReferences,
  renderTokenCleanupMarkdown,
} from '../lib/services/tokenCleanup';
import type { AtomManifest } from '../lib/services/atomManifest';
import { runCli } from './helpers/runCli';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8')) as AtomManifest;

describe('token cleanup report', () => {
  it('classifies bound / source-used / palette / truly-unused', () => {
    const fake = {
      tokens: { ids: ['--atom-color-primary', '--atom-bg-muted', '--atom-palette-blue-900', '--atom-space-16', '--atom-breakpoint-xl', '--atom-ease-exit', '--atom-font-mono-scale', '--atom-text-muted'] },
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
    // Foundation scale steps are consumer API surface even when nothing
    // in-repo references them: deleting breakpoint-xl / ease-exit /
    // font-mono-scale would break the published scale, so they must
    // never be reported as removal candidates.
    expect(byToken['--atom-space-16']).toBe('palette-foundation');
    expect(byToken['--atom-breakpoint-xl']).toBe('palette-foundation');
    expect(byToken['--atom-ease-exit']).toBe('palette-foundation');
    expect(byToken['--atom-font-mono-scale']).toBe('palette-foundation');
    // An unreferenced semantic token is a real removal candidate.
    expect(byToken['--atom-text-muted']).toBe('truly-unused');
    expect(report.trulyUnused).toEqual(['--atom-text-muted']);
    expect(renderTokenCleanupMarkdown(report)).toContain('--atom-text-muted');
  });

  it('extracts only var() references', () => {
    expect(extractTokenReferences('color:var(--atom-color-primary); --atom-space-2: 8px;')).toEqual([
      '--atom-color-primary',
    ]);
  });

  it('collects pages/styles trees and jsx/vue sources, not only app tsx', () => {
    // A pages-router or Vue consumer referencing a token only from
    // pages/index.jsx, styles/globals.css, or src/App.vue used to see
    // that live token reported truly-unused (a removal candidate).
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-cleanup-'));
    try {
      fs.mkdirSync(path.join(root, 'pages'), { recursive: true });
      fs.mkdirSync(path.join(root, 'styles'), { recursive: true });
      fs.mkdirSync(path.join(root, 'src'), { recursive: true });
      fs.writeFileSync(path.join(root, 'pages', 'index.jsx'), 'var(--atom-text-muted)');
      fs.writeFileSync(path.join(root, 'styles', 'globals.css'), 'var(--atom-bg-muted)');
      fs.writeFileSync(path.join(root, 'src', 'App.vue'), 'var(--atom-border-strong)');
      const fake = {
        tokens: { ids: ['--atom-text-muted', '--atom-bg-muted', '--atom-border-strong'] },
        components: [],
        templates: [],
      } as unknown as AtomManifest;
      const report = buildTokenCleanupReport(fake, collectTokenCleanupSources(root));
      expect(report.entries.map((e) => e.classification)).toEqual([
        'source-used', 'source-used', 'source-used',
      ]);
      expect(report.trulyUnused).toEqual([]);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it('docs/token-cleanup.md is in sync with the generated report', () => {
    // The committed doc once kept listing wired-up motion tokens as
    // truly-unused (deletion candidates) after they gained var() refs.
    const report = buildTokenCleanupReport(manifest, collectTokenCleanupSources(REPO));
    const docs = fs.readFileSync(path.join(REPO, 'docs', 'token-cleanup.md'), 'utf-8');
    expect(docs).toBe(renderTokenCleanupMarkdown(report));
  });

  it('real manifest: counts partition all tokens, truly-unused subset of audit-unused', () => {
    const run = runCli(['src/cli.ts', 'tokens', '--cleanup', '--json'], {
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
