import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, it, expect } from 'vitest';
import { analyzeProject, tokenizeComponentSource } from '../src/projectAnalyzer';

const tempDirs: string[] = [];

function makeProject(files: Record<string, string>): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-analyze-comment-'));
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

describe('analyze ignores comment evidence', () => {
  it('a retired color mentioned in comments does not outvote the color in use', () => {
    const tmp = makeProject({
      'src/App.tsx': [
        '// 옛 브랜드 #ff0000 #ff0000 #ff0000',
        '/* 이전 테마: --brand: #ff0000, bg-red-600, rounded-full */',
        'export function App(){return <main style={{color:"#2563eb"}}>',
        '  {/* 예전 버튼 <button className="bg-red-600">삭제</button> */}',
        '  <button style={{background:"#2563eb"}}>저장</button></main>}',
      ].join('\n'),
    });

    const report = analyzeProject(tmp);
    expect(report.suggestedBrandColor).toBe('#2563eb');
    expect(report.extractedColors.map((c) => c.value)).not.toContain('#ff0000');
    expect(report.extractedColors.map((c) => c.value)).not.toContain('#dc2626');
    expect(report.extractedRadii).toEqual([]);
    // The real <button> is still a candidate; the commented one adds nothing.
    const button = report.candidates.find((c) => c.id === 'button');
    expect(button?.occurrences).toBe(1);
  });

  it('a declared brand color inside a CSS/SCSS comment is not a declaration', () => {
    const tmp = makeProject({
      'src/app.css': '/* --brand: #ff0000 (폐기) */\n.btn{background:#0d9488}.link{color:#0d9488}',
      'src/legacy.scss': '// $primary-color: #ff0000\n.old{color:#111827}',
    });

    const report = analyzeProject(tmp);
    expect(report.suggestedBrandColor).toBe('#0d9488');
    expect(report.extractedColors.map((c) => c.value)).not.toContain('#ff0000');
  });

  it('a raw tag shown inside a code-sample string is not a component candidate', () => {
    const tmp = makeProject({
      'src/Docs.tsx':
        'const sample = "<button className=\\"bg-blue-600\\">예시</button>";\n' +
        'export function Docs(){return <pre>{sample}</pre>}',
    });

    const report = analyzeProject(tmp);
    expect(report.candidates.map((c) => c.id)).not.toContain('button');
  });

  it('tokenize rewrites real code but leaves comments byte-identical', () => {
    const code = [
      '// 옛 브랜드 #3182f6 는 기록용',
      'const url = "https://example.com"; const brand = "#3182f6";',
      '/* #3182f6 */ export const A = () => <div style={{color:"#3182f6"}} />;',
    ].join('\n');

    const result = tokenizeComponentSource(code);
    expect(result.appliedCount).toBe(2);
    expect(result.tokenizedCode).toContain('// 옛 브랜드 #3182f6 는 기록용');
    expect(result.tokenizedCode).toContain('/* #3182f6 */');
    expect(result.tokenizedCode).toContain('const brand = "var(--accent-primary)"');
    expect(result.tokenizedCode).toContain('color:"var(--accent-primary)"');
  });
});
