import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import {
  componentSourceTokenRefs,
  parseCssClassTokenRefs,
} from '../lib/services/componentCssTokens';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8')
) as AtomManifest;

describe('component CSS token attribution (1219 Task 6-4)', () => {
  it('parses class rules to the tokens their declarations reference', () => {
    const map = parseCssClassTokenRefs(`
      :root { --atom-bg-primary: #fff; }
      .atom-card { background: var(--atom-bg-primary); border: 1px solid var(--atom-border-subtle); }
      .atom-card:hover, .atom-panel { color: var(--atom-text-primary); }
      @media (min-width: 640px) { .atom-card { padding: var(--atom-space-4); } }
    `);
    expect([...(map.get('atom-card') ?? [])].sort()).toEqual([
      '--atom-bg-primary',
      '--atom-border-subtle',
      '--atom-space-4',
      '--atom-text-primary',
    ]);
    expect([...(map.get('atom-panel') ?? [])]).toEqual(['--atom-text-primary']);
  });

  it('attributes direct var() refs and statically named classes from source', () => {
    const map = parseCssClassTokenRefs(
      '.atom-btn { color: var(--atom-text-on-primary); padding: var(--atom-btn-py, 1rem); }'
    );
    const refs = componentSourceTokenRefs(
      "className={`atom-btn atom-btn-${variant}`} style={{ background: 'var(--atom-bg-primary)' }}",
      map,
      new Set(['--atom-text-on-primary', '--atom-bg-primary'])
    );
    // --atom-btn-py is a component-local variable, not a registered token.
    expect(refs.sort()).toEqual(['--atom-bg-primary', '--atom-text-on-primary']);
  });

  it('expands dynamic variant classes (atom-btn-${variant}) to their CSS tokens', () => {
    const map = parseCssClassTokenRefs(`
      .atom-btn-info { background: var(--atom-color-info); }
      .atom-btn-info:hover { background: var(--atom-color-info-hover); }
      .atom-btn-primary { background: var(--atom-color-primary); }
      .atom-badge-info { background: var(--atom-color-info); }
    `);
    const refs = componentSourceTokenRefs(
      'const variantClass = `atom-btn-${normalizedVariant}`;',
      map,
      new Set(['--atom-color-info', '--atom-color-info-hover', '--atom-color-primary'])
    );
    expect(refs.sort()).toEqual([
      '--atom-color-info',
      '--atom-color-info-hover',
      '--atom-color-primary',
    ]);
  });

  it('button info hover token is bound in the manifest (not audit-unused)', () => {
    const button = manifest.components.find((c) => c.id === 'button');
    expect(button?.tokenRefs).toContain('--atom-color-info-hover');
  });

  it('core semantic tokens are bound to real components in the manifest', () => {
    const bound = new Set(manifest.components.flatMap((c) => c.tokenRefs));
    for (const token of [
      '--atom-bg-primary',
      '--atom-bg-surface',
      '--atom-text-primary',
      '--atom-text-secondary',
      '--atom-text-on-primary',
      '--atom-border-subtle',
      '--atom-border-strong',
    ]) {
      expect(bound.has(token), `${token} should be in some component tokenRefs`).toBe(true);
    }
  });
});
