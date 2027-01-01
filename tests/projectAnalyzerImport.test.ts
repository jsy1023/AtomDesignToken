import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  analyzeProject,
  importAnalyzedProject,
  tokenizeComponentSource,
} from '../src/projectAnalyzer';
import { checkManifestDrift, readAtomManifest } from '../lib/services/atomManifest';
import { loadProjectRegistry } from '../lib/services/studioRegistryServer';

const tempDirs: string[] = [];

function createTempWorkspace(): { studioDir: string; targetProjectDir: string } {
  const studioDir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-studio-root-'));
  const targetProjectDir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-external-app-'));
  tempDirs.push(studioDir, targetProjectDir);

  fs.mkdirSync(path.join(studioDir, 'tokens'), { recursive: true });
  fs.mkdirSync(path.join(studioDir, 'css'), { recursive: true });
  fs.copyFileSync(
    path.resolve(process.cwd(), 'tokens', 'tokens.json'),
    path.join(studioDir, 'tokens', 'tokens.json')
  );
  fs.writeFileSync(
    path.join(studioDir, 'css', 'atom-ui.css'),
    ':root { --bg-primary: #ffffff; }\n\n/* === Universal Component Classes === */\n.atom-btn { display: inline-flex; }\n',
    'utf-8'
  );

  fs.mkdirSync(path.join(targetProjectDir, 'src', 'components'), { recursive: true });
  fs.writeFileSync(
    path.join(targetProjectDir, 'src', 'components', 'ActionBanner.tsx'),
    `import React from 'react';
export function ActionBanner({ variant = 'solid' }: { variant?: 'solid' | 'outline' }) {
  return (
    <div className="bg-blue-600 text-white rounded-lg p-[16px] border border-gray-200 hover:opacity-90">
      <span style={{ color: '#3182f6' }}>Hello</span>
    </div>
  );
}
`,
    'utf-8'
  );

  return { studioDir, targetProjectDir };
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe('projectAnalyzer import, tokenization & apply', () => {
  it('analyzes an external targetPath project and extracts component token mappings', () => {
    const { studioDir, targetProjectDir } = createTempWorkspace();
    const report = analyzeProject(studioDir, { targetPath: targetProjectDir });

    expect(report.scannedFiles).toBe(1);
    const banner = report.candidates.find((c) => c.id === 'action-banner');
    expect(banner).toBeDefined();
    expect(banner!.hardcodedCount).toBeGreaterThan(0);
    expect(banner!.tokenMappings.some((m) => m.original === 'bg-blue-600')).toBe(true);
    expect(banner!.tokenizedPreview).toContain('bg-(--accent-primary)');
    expect(banner!.tokenizedPreview).toContain('var(--accent-primary)');
  });

  it('analyzes uploaded code snippets and applies custom token replacements', () => {
    const { studioDir } = createTempWorkspace();
    const code = `<button className="bg-blue-600 text-gray-900 rounded-md">Save</button>`;
    const report = analyzeProject(studioDir, {
      files: [{ name: 'SaveButton.tsx', content: code }],
    });

    const cand = report.candidates.find((c) => c.id === 'save-button');
    expect(cand).toBeDefined();
    expect(cand!.sourceKind).toBe('uploaded-snippet');

    const tokenized = tokenizeComponentSource(code, { 'bg-blue-600': 'bg-(--atom-color-success)' });
    expect(tokenized.tokenizedCode).toContain('bg-(--atom-color-success)');
    expect(tokenized.appliedCount).toBeGreaterThan(0);
  });

  it('registers to Studio SSOT, rewrites target source files, and blocks out-of-scope paths', () => {
    const { studioDir, targetProjectDir } = createTempWorkspace();
    const report = analyzeProject(studioDir, { targetPath: targetProjectDir });
    const banner = report.candidates.find((c) => c.id === 'action-banner')!;

    const result = importAnalyzedProject(studioDir, {
      themeName: 'External App Theme',
      brandColor: '#2563eb',
      specs: [banner.spec],
      targetPath: targetProjectDir,
      registerToStudio: true,
      applyToSourceFiles: true,
      targetFiles: [...banner.files, '../outside-secret.tsx'],
    });

    expect(result.importedComponents).toContain('action-banner');
    expect(result.appliedFiles.length).toBe(1);
    expect(result.errors.some((e) => e.includes('Blocked out-of-scope'))).toBe(true);

    const rewritten = fs.readFileSync(
      path.join(targetProjectDir, 'src', 'components', 'ActionBanner.tsx'),
      'utf-8'
    );
    expect(rewritten).toContain('bg-(--accent-primary)');
    expect(rewritten).toContain('var(--accent-primary)');
    expect(rewritten).not.toContain('bg-blue-600');
  });

  it('derives imported brand hover/subtle from the brand color, not the base blue scale', () => {
    const { studioDir } = createTempWorkspace();
    const result = importAnalyzedProject(studioDir, { brandColor: '#facc15' });
    expect(result.success).toBe(true);

    const css = fs.readFileSync(path.join(studioDir, 'css', 'tokens.css'), 'utf-8');
    const activeBlock = (css.split('Active Theme Preset (imported-project-theme)')[1] ?? '').split(
      '\n}'
    )[0];
    // Primary is the brand color; hover/subtle must stay in the brand hue.
    // Inheriting the base theme bindings left hover on blue-700, so a
    // yellow primary button turned dark blue on hover.
    expect(activeBlock).toContain('--atom-color-primary: #facc15;');
    expect(activeBlock).toContain('--atom-color-primary-hover: #d5ad12;');
    expect(activeBlock).toContain('--atom-color-primary-subtle: #fef9e3;');
    expect(activeBlock).not.toContain('--atom-color-primary-hover: var(--atom-palette-blue-700);');
    // The brand color must not overwrite the shared blue-500 palette token:
    // switching back to a built-in theme left --atom-palette-blue-500 yellow,
    // so every chart/card token referencing blue-500 stayed brand-colored.
    expect(css).toContain('--atom-palette-blue-500: #3182f6;');
    expect(css).not.toContain('--atom-palette-blue-500: #facc15;');
  });

  it('accepts a brand color written in rgb() and normalizes it to hex', () => {
    const { studioDir } = createTempWorkspace();
    const result = importAnalyzedProject(studioDir, { brandColor: 'rgb(124, 58, 237)' });
    expect(result.success).toBe(true);
    const css = fs.readFileSync(path.join(studioDir, 'css', 'tokens.css'), 'utf-8');
    const activeBlock = (css.split('Active Theme Preset (imported-project-theme)')[1] ?? '').split(
      '\n}'
    )[0];
    expect(activeBlock).toContain('--atom-color-primary: #7c3aed;');
  });

  it('restores blue-500 polluted by an earlier import when re-importing', () => {
    const { studioDir } = createTempWorkspace();
    expect(importAnalyzedProject(studioDir, { brandColor: '#facc15' }).success).toBe(true);

    // Simulate a project imported before the fix: blue-500 holds the brand
    // color and the imported theme binds primary to it.
    const tokensPath = path.join(studioDir, 'tokens', 'tokens.json');
    const doc = JSON.parse(fs.readFileSync(tokensPath, 'utf-8'));
    doc.palette.color.blue['500'].$value = '#facc15';
    doc.theme.presets['imported-project-theme'].tokens.primary = {
      $value: '{palette.color.blue.500}',
      targetVariable: '--atom-palette-blue-500',
    };
    fs.writeFileSync(tokensPath, JSON.stringify(doc, null, 2), 'utf-8');

    expect(importAnalyzedProject(studioDir, { brandColor: '#22c55e' }).success).toBe(true);
    const css = fs.readFileSync(path.join(studioDir, 'css', 'tokens.css'), 'utf-8');
    expect(css).toContain('--atom-palette-blue-500: #3182f6;');
    const activeBlock = (css.split('Active Theme Preset (imported-project-theme)')[1] ?? '').split(
      '\n}'
    )[0];
    expect(activeBlock).toContain('--atom-color-primary: #22c55e;');
  });

  it('rejects an invalid brand color before writing anything', () => {
    const { studioDir, targetProjectDir } = createTempWorkspace();
    const tokensBefore = fs.readFileSync(path.join(studioDir, 'tokens', 'tokens.json'), 'utf-8');
    const sourcePath = path.join(targetProjectDir, 'src', 'components', 'ActionBanner.tsx');
    const sourceBefore = fs.readFileSync(sourcePath, 'utf-8');

    // The studio import modal's brand color is a free-text HEX field.
    // A typo used to either report success while silently skipping the
    // brand theme ('3182f6' without '#') or fail at the token save gate
    // ('#12345') after spec registration and source rewrites had already
    // landed — a partial import behind a failure response.
    for (const brandColor of ['3182f6', '#12345', '#gggggg', 'var(--accent-primary)', '']) {
      expect(
        () =>
          importAnalyzedProject(studioDir, {
            themeName: 'External App Theme',
            brandColor,
            targetPath: targetProjectDir,
            applyToSourceFiles: true,
            targetFiles: ['src/components/ActionBanner.tsx'],
          }),
        brandColor
      ).toThrow(/brandColor/);
    }
    expect(fs.readFileSync(path.join(studioDir, 'tokens', 'tokens.json'), 'utf-8')).toBe(
      tokensBefore
    );
    expect(fs.readFileSync(sourcePath, 'utf-8')).toBe(sourceBefore);
  });

  it('rejects a nonexistent targetPath instead of rewriting the studio project', () => {
    const { studioDir } = createTempWorkspace();
    // The designer analyzed another project, then the folder moved (or the
    // path was mistyped) before import. Analyze already refuses a missing
    // targetPath, but import used to fall back to the studio project root,
    // so applyToSourceFiles rewrote the studio project's own same-named
    // file and the brand theme activated — all behind success.
    fs.mkdirSync(path.join(studioDir, 'src'), { recursive: true });
    const ownSource = path.join(studioDir, 'src', 'App.tsx');
    const ownBefore = 'export const App = () => <div className="bg-[#3182f6]" />;\n';
    fs.writeFileSync(ownSource, ownBefore, 'utf-8');
    const tokensBefore = fs.readFileSync(path.join(studioDir, 'tokens', 'tokens.json'), 'utf-8');

    expect(() =>
      importAnalyzedProject(studioDir, {
        brandColor: '#3182f6',
        targetPath: '../does-not-exist-xyz',
        registerToStudio: false,
        applyToSourceFiles: true,
        targetFiles: ['src/App.tsx'],
      })
    ).toThrow(/Target path does not exist/);
    expect(fs.readFileSync(ownSource, 'utf-8')).toBe(ownBefore);
    expect(fs.readFileSync(path.join(studioDir, 'tokens', 'tokens.json'), 'utf-8')).toBe(
      tokensBefore
    );
  });

  it('brand import leaves the manifest in sync and token ids variable-only', () => {
    // A designer importing an existing project (analyze --import) got a
    // success report, then `atomsystem check` immediately failed with
    // manifest drift: the brand hex lives as a literal semantic $value,
    // loadProjectRegistry surfaces it as paletteId '#ff0000', and
    // collectTokenIds added the raw hexes as token ids only on the
    // regenerate-from-disk path — so the manifest written by the import
    // never matched the next check, and regenerated manifests listed
    // '#ff0000' as a token id a plan could reference.
    const { studioDir } = createTempWorkspace();
    const res = importAnalyzedProject(studioDir, {
      brandColor: '#ff0000',
      registerToStudio: false,
    });
    expect(res.errors).toEqual([]);
    const manifest = readAtomManifest(studioDir);
    expect(manifest).not.toBeNull();
    for (const id of manifest!.tokens.ids) {
      expect(id.startsWith('--')).toBe(true);
    }
    const { registry } = loadProjectRegistry(studioDir);
    const drift = checkManifestDrift(studioDir, registry);
    expect(drift.changedPaths).toEqual([]);
    expect(drift.ok).toBe(true);
  });
});
