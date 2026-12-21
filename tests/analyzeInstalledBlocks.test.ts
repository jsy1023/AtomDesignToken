import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, it, expect } from 'vitest';
import { analyzeProject } from '../src/projectAnalyzer';

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-analyze-blocks-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    fs.rmSync(tempDirs.pop()!, { recursive: true, force: true });
  }
});

describe('analyzeProject installed components/blocks', () => {
  it('does not turn already-installed atom blocks into import candidates', () => {
    const tmp = makeTempDir();
    const blocksDir = path.join(tmp, 'components', 'blocks');
    const appDir = path.join(tmp, 'app');
    fs.mkdirSync(blocksDir, { recursive: true });
    fs.mkdirSync(appDir, { recursive: true });

    // Blocks installed by `atomsystem add` are registered assets, like
    // components/ui. Scanning them made analyze report card-list-block /
    // file-explorer-block as existing-component candidates, and
    // `analyze --import` scaffolded copies into components/ui while the
    // raw <button> sample inside FileExplorerBlock overwrote the rich
    // registered Button spec in the SSOT with an empty extracted one.
    fs.writeFileSync(
      path.join(blocksDir, 'CardListBlock.tsx'),
      'export function CardListBlock() { return <div style={{ color: "#ff0000" }}>cards</div>; }',
      'utf-8'
    );
    fs.writeFileSync(
      path.join(blocksDir, 'FileExplorerBlock.tsx'),
      'const sample = "<button>OK</button>"; export function FileExplorerBlock() { return <div>{sample}</div>; }',
      'utf-8'
    );
    // A block the user wrote themselves is still a real candidate.
    fs.writeFileSync(
      path.join(blocksDir, 'PromoBannerBlock.tsx'),
      'export function PromoBannerBlock() { return <section>sale</section>; }',
      'utf-8'
    );
    fs.writeFileSync(
      path.join(appDir, 'page.tsx'),
      'export default function Page() { return <select><option>A</option></select>; }',
      'utf-8'
    );

    const report = analyzeProject(tmp);
    const candidateIds = report.candidates.map((c) => c.id);

    expect(candidateIds).not.toContain('card-list-block');
    expect(candidateIds).not.toContain('file-explorer-block');
    expect(candidateIds).not.toContain('button');
    expect(candidateIds).toContain('promo-banner-block');
    expect(candidateIds).toContain('select');
    // Colors hard-coded inside installed blocks are not brand evidence.
    expect(report.brandColorDetected).toBe(false);
  });

  it('still analyzes an explicitly uploaded snippet under components/blocks', () => {
    const report = analyzeProject(process.cwd(), {
      files: [
        {
          name: 'components/blocks/CardListBlock.tsx',
          content: 'export function CardListBlock() { return <button>OK</button>; }',
        },
      ],
    });

    expect(report.candidates.map((c) => c.id)).toContain('button');
  });
});
