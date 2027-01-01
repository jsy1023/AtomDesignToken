import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { formatTokenRenameLines, planTokenRename } from '../lib/services/tokenRename';

const manifest = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'atom.manifest.json'), 'utf-8'));
const ssot = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'tokens/tokens.json'), 'utf-8'));

describe('token rename dry-run', () => {
  it('reports component/template/SSOT impact for a used token', () => {
    const impact = planTokenRename(manifest, ssot, '--atom-color-primary', '--atom-color-brand');
    expect(impact.safe).toBe(true);
    expect(impact.componentIds.length).toBeGreaterThan(0);
    expect(formatTokenRenameLines(impact).join('\n')).toContain('dry-run');
  });
  it('counts only exact SSOT references, not longer ids sharing the prefix', () => {
    // --atom-color-primary-hover/-subtle contain the old id as a substring
    // but are different tokens; renaming primary must not list them.
    const impact = planTokenRename(manifest, ssot, '--atom-color-primary', '--atom-color-brand');
    expect(impact.ssotReferencePaths).not.toContain('theme.semantic.primary.hover.variable');
    expect(impact.ssotReferencePaths).not.toContain('theme.semantic.primary.subtle.variable');
    expect(impact.ssotReferencePaths).toContain('theme.semantic.primary.variable');
    // A var() reference still counts; a longer id inside var() does not.
    const synthetic = { a: 'var(--atom-color-primary)', b: 'var(--atom-color-primary-hover)', c: '--atom-color-primary' };
    expect(planTokenRename(manifest, synthetic, '--atom-color-primary', '--atom-color-brand').ssotReferencePaths)
      .toEqual(['a', 'c']);
  });
  it('blocks a new id that is not a valid --atom-* token id', () => {
    for (const bad of ['brand', '--brand-color', '--atom-Color-Brand', '--atom-color brand', '--atom-', '--atom-color--brand']) {
      const impact = planTokenRename(manifest, ssot, '--atom-color-primary', bad);
      expect(impact.newIdValid, bad).toBe(false);
      expect(impact.safe, bad).toBe(false);
    }
    expect(formatTokenRenameLines(planTokenRename(manifest, ssot, '--atom-color-primary', 'brand')).join('\n'))
      .toContain('--atom-');
  });
  it('reports source references outside manifest bindings', () => {
    // --atom-color-white is bound to no component in a minimal
    // consumer manifest, yet the shipped css/atom-ui.css renders
    // .atom-switch-thumb with it; the dry-run used to report zero
    // impact. Source texts passed by the CLI must be listed.
    const impact = planTokenRename(manifest, ssot, '--atom-color-white', '--atom-color-paper', [
      { path: 'css/atom-ui.css', text: '.atom-switch-thumb{background:var(--atom-color-white)}' },
      { path: 'src/app.tsx', text: 'color:var(--atom-color-white-hover)' },
    ]);
    expect(impact.sourceReferencePaths).toEqual(['css/atom-ui.css']);
    expect(formatTokenRenameLines(impact).join('\n')).toContain('css/atom-ui.css');
  });
  it('blocks collisions and unknown tokens', () => {
    expect(planTokenRename(manifest, ssot, '--atom-color-primary', '--atom-color-secondary').safe).toBe(false);
    expect(planTokenRename(manifest, ssot, '--atom-nope', '--atom-new').oldExists).toBe(false);
    expect(planTokenRename(manifest, ssot, '--atom-color-primary', '--atom-color-primary').safe).toBe(false);
  });
});
