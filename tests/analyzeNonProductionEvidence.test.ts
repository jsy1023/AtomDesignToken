import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, it, expect } from 'vitest';
import { analyzeProject } from '../src/projectAnalyzer';

const tempDirs: string[] = [];

function makeProject(files: Record<string, string>): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-analyze-nonprod-'));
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

describe('analyze ignores test/story evidence', () => {
  it('fixture colors in test, spec, story and __tests__ files do not outvote production', () => {
    const tmp = makeProject({
      'src/App.tsx':
        'export function App(){return <main style={{color:"#2563eb",background:"#2563eb"}}>hi</main>}',
      'src/App.test.tsx':
        'const a="#ff0000 #ff0000 #ff0000 #ff0000 #ff0000";\nexport const t=()=><button>fixture</button>;',
      'src/App.spec.tsx': 'const b="#00aa00 #00aa00 #00aa00 #00aa00 #00aa00 #00aa00";',
      'src/App.stories.tsx':
        'const c="#aa00aa #aa00aa #aa00aa #aa00aa #aa00aa #aa00aa #aa00aa";\nexport const s=()=><input />;',
      'src/__tests__/app.ts': 'const d="--brand: #ff8800"; const e="#ff8800 #ff8800 #ff8800";',
      'src/__mocks__/theme.ts': 'export const brand="#0088ff #0088ff #0088ff #0088ff";',
    });

    const report = analyzeProject(tmp);
    expect(report.suggestedBrandColor).toBe('#2563eb');
    expect(report.extractedColors.map((c) => c.value)).toEqual(['#2563eb']);
    expect(report.candidates.map((c) => c.id)).not.toContain('button');
    expect(report.candidates.map((c) => c.id)).not.toContain('input');
  });

  it('an explicitly targeted single test file is still analyzed as requested', () => {
    const tmp = makeProject({
      'src/App.test.tsx':
        'export const t=()=><button style={{color:"#ff0000",background:"#ff0000"}}>fixture</button>;',
    });

    const report = analyzeProject(tmp, { targetPath: 'src/App.test.tsx' });
    expect(report.suggestedBrandColor).toBe('#ff0000');
    expect(report.candidates.map((c) => c.id)).toContain('button');
  });
});

describe('analyze ignores vendored/minified evidence', () => {
  it('colors in .min files and vendor dirs do not outvote production', () => {
    const tmp = makeProject({
      'src/App.tsx':
        'export function App(){return <main style={{color:"#2563eb",background:"#2563eb"}}>hi</main>}',
      'src/vendor/chart-lib.min.js':
        'var c=["#ff0000","#ff0000","#ff0000","#ff0000","#ff0000","#ff0000","#ff0000","#ff0000"];',
      'src/vendor/theme.js': 'export const v="#00aa00 #00aa00 #00aa00 #00aa00 #00aa00 #00aa00";',
      'src/legacy.min.css': '.x{color:#aa00aa;background:#aa00aa;border-color:#aa00aa;outline-color:#aa00aa}',
    });

    const report = analyzeProject(tmp);
    expect(report.suggestedBrandColor).toBe('#2563eb');
    expect(report.extractedColors.map((c) => c.value)).toEqual(['#2563eb']);
  });
});

describe('analyze ignores the rest of the non-production evidence class', () => {
  it('plain tests/e2e/mocks/fixtures/examples dirs and e2e/cy/mock/d.ts files do not outvote production', () => {
    const loud = (hex: string) =>
      `export const x="${Array(8).fill(hex).join(' ')}"; export const b=()=><button>f</button>;`;
    const tmp = makeProject({
      'src/App.tsx':
        'export function App(){return <main style={{color:"#2563eb",background:"#2563eb"}}>hi</main>}',
      'src/tests/helper.ts': loud('#aa00aa'),
      'src/test/helper.ts': loud('#ff8800'),
      'src/e2e/login.ts': loud('#0088ff'),
      'src/mocks/handlers.ts': loud('#8800ff'),
      'src/fixtures/data.ts': loud('#ff0088'),
      'src/examples/demo.tsx': loud('#888800'),
      'src/demo/page.tsx': loud('#00aa88'),
      'src/__snapshots__/app.ts': loud('#aa8800'),
      'src/__generated__/tokens.ts': loud('#00ccaa'),
      'src/App.e2e.ts': loud('#0000ff'),
      'src/login.cy.ts': loud('#6600ff'),
      'src/theme.mock.ts': loud('#ff6600'),
      'src/theme.d.ts': loud('#cc00aa'),
      'src/setupTests.ts': loud('#aacc00'),
      'src/test-utils.tsx': loud('#00aacc'),
    });

    const report = analyzeProject(tmp);
    expect(report.suggestedBrandColor).toBe('#2563eb');
    expect(report.extractedColors.map((c) => c.value)).toEqual(['#2563eb']);
    expect(report.candidates.map((c) => c.id)).not.toContain('button');
  });

  it('root-fallback scans skip e2e, cypress and storybook dirs', () => {
    const loud = (hex: string) => `export const x="${Array(8).fill(hex).join(' ')}";`;
    const tmp = makeProject({
      'index.tsx': 'export const a="#2563eb #2563eb";',
      'e2e/login.ts': loud('#ff0000'),
      'cypress/login.ts': loud('#00aa00'),
      '.storybook/preview.ts': loud('#aa00aa'),
      'storybook-static/main.js': loud('#ff8800'),
    });

    const report = analyzeProject(tmp);
    expect(report.suggestedBrandColor).toBe('#2563eb');
    expect(report.extractedColors.map((c) => c.value)).toEqual(['#2563eb']);
  });

  it('a declared brand in production config stays evidence', () => {
    const tmp = makeProject({
      'src/App.tsx': 'export const a="#2563eb #2563eb";',
      'src/tailwind.config.ts': 'export default { theme: { colors: { brand: "#7c3aed" } } };',
    });

    const report = analyzeProject(tmp);
    expect(report.suggestedBrandColor).toBe('#7c3aed');
  });
});
