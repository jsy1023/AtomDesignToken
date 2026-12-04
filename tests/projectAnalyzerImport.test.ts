import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  analyzeProject,
  importAnalyzedProject,
  tokenizeComponentSource,
} from '../src/projectAnalyzer';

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
});
