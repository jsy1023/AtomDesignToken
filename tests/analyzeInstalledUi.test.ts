import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, it, expect } from 'vitest';
import { analyzeProject } from '../src/projectAnalyzer';

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-analyze-ui-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    fs.rmSync(tempDirs.pop()!, { recursive: true, force: true });
  }
});

describe('analyzeProject installed components/ui', () => {
  it('does not turn already-installed atom components into import candidates', () => {
    const tmp = makeTempDir();
    const uiDir = path.join(tmp, 'components', 'ui');
    const appDir = path.join(tmp, 'app');
    fs.mkdirSync(uiDir, { recursive: true });
    fs.mkdirSync(appDir, { recursive: true });

    // Installed atom components legitimately render raw elements internally.
    // Scanning them made `analyze --import` overwrite the rich registered
    // Button/Input specs in the SSOT with empty extracted candidates.
    fs.writeFileSync(
      path.join(uiDir, 'Button.tsx'),
      'export function Button() { return <button style={{ color: "#ff0000" }}>OK</button>; }',
      'utf-8'
    );
    fs.writeFileSync(
      path.join(uiDir, 'Input.tsx'),
      'export function Input() { return <input type="text" />; }',
      'utf-8'
    );
    // Raw markup in the user's own screens is still a real candidate.
    fs.writeFileSync(
      path.join(appDir, 'page.tsx'),
      'export default function Page() { return <select><option>A</option></select>; }',
      'utf-8'
    );

    const report = analyzeProject(tmp);
    const candidateIds = report.candidates.map((c) => c.id);

    expect(candidateIds).not.toContain('button');
    expect(candidateIds).not.toContain('input');
    expect(candidateIds).toContain('select');
    // Colors hard-coded inside installed components are not brand evidence.
    expect(report.brandColorDetected).toBe(false);
  });

  it('still analyzes an explicitly uploaded snippet under components/ui', () => {
    const report = analyzeProject(process.cwd(), {
      files: [
        {
          name: 'components/ui/Button.tsx',
          content: 'export function Button() { return <button>OK</button>; }',
        },
      ],
    });

    expect(report.candidates.map((c) => c.id)).toContain('button');
  });
});
