import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, it, expect } from 'vitest';
import { analyzeProject } from '../src/projectAnalyzer';

const tempDirs: string[] = [];

function makeProject(files: Record<string, string>): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-brand-test-'));
  tempDirs.push(dir);
  for (const [rel, content] of Object.entries(files)) {
    const abs = path.join(dir, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content, 'utf-8');
  }
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    fs.rmSync(tempDirs.pop()!, { recursive: true, force: true });
  }
});

describe('analyze brand color detection', () => {
  it('does not pick the ink text color over a declared --brand color', () => {
    const tmp = makeProject({
      'src/app.css': [
        ':root{--brand:#7c3aed;--brand-hover:#6d28d9;--ink:#111827;--muted:#6b7280;--surface:#ffffff;--danger:#dc2626}',
        '.card{background:#ffffff;color:#111827}',
        '.btn{background:#7c3aed;color:#fff}',
        '.btn:hover{background:#6d28d9}',
        '.price{color:#dc2626}',
      ].join('\n'),
      'src/App.tsx':
        "export default function App(){return <main><h1 style={{color:'#111827'}}>Shop</h1></main>}",
    });

    const report = analyzeProject(tmp);
    expect(report.brandColorDetected).toBe(true);
    expect(report.suggestedBrandColor).toBe('#7c3aed');
  });

  it('a declared brand color wins even when a status color is used more often', () => {
    const tmp = makeProject({
      'src/app.css': [
        ':root{--brand:#0d9488}',
        '.a{color:#dc2626}.b{color:#dc2626}.c{background:#dc2626}',
      ].join('\n'),
    });

    const report = analyzeProject(tmp);
    expect(report.suggestedBrandColor).toBe('#0d9488');
  });

  it('reports no brand color when only neutral ink/slate/gray colors exist', () => {
    const tmp = makeProject({
      'src/app.css':
        '.a{color:#111827;background:#ffffff}.b{color:#334155;border-color:#e2e8f0}.c{color:#6b7280}',
      'src/App.tsx':
        "export default function App(){return <p style={{color:'#0f172a'}}>Hi</p>}",
    });

    const report = analyzeProject(tmp);
    expect(report.brandColorDetected).toBe(false);
  });

  it('without a declared name, the most frequent chromatic color wins over ink', () => {
    const tmp = makeProject({
      'src/app.css': [
        '.a{color:#111827}.b{color:#111827}.c{color:#111827}',
        '.btn{background:#0d9488}.link{color:#0d9488}.err{color:#dc2626}',
      ].join('\n'),
    });

    const report = analyzeProject(tmp);
    expect(report.brandColorDetected).toBe(true);
    expect(report.suggestedBrandColor).toBe('#0d9488');
  });
});
