import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, it, expect } from 'vitest';
import { analyzeProject } from '../src/projectAnalyzer';

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-analyze-subfolder-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    fs.rmSync(tempDirs.pop()!, { recursive: true, force: true });
  }
});

// Studio import lets the user scan a subfolder (targetPath) instead of the
// project root. Path classification used paths relative to that subfolder,
// so scanning "components" turned the already-installed components/ui and
// registered blocks back into import candidates (raw <button>/<input>
// patterns whose empty specs would overwrite the registered ones) while a
// custom component under components/ was missed entirely because its
// subfolder-relative path no longer looked like a components/ path.
function makeProject(): string {
  const tmp = makeTempDir();
  const uiDir = path.join(tmp, 'components', 'ui');
  const blocksDir = path.join(tmp, 'components', 'blocks');
  const customDir = path.join(tmp, 'components', 'custom');
  const cssDir = path.join(tmp, 'css');
  for (const dir of [uiDir, blocksDir, customDir, cssDir]) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(
    path.join(uiDir, 'Button.tsx'),
    'export function Button() { return <button style={{ color: "#ff0000" }}>OK</button>; }',
    'utf-8'
  );
  fs.writeFileSync(
    path.join(blocksDir, 'FileExplorerBlock.tsx'),
    'const sample = "<input />"; export function FileExplorerBlock() { return <div>{sample}</div>; }',
    'utf-8'
  );
  fs.writeFileSync(
    path.join(customDir, 'PriceCard.tsx'),
    'export function PriceCard() { return <div>price</div>; }',
    'utf-8'
  );
  fs.writeFileSync(path.join(cssDir, 'atom-ui.css'), ':root { --atom-color-primary: #ff0000; }', 'utf-8');
  fs.writeFileSync(path.join(cssDir, 'brand.css'), '.brand { color: #7c3aed; }', 'utf-8');
  return tmp;
}

describe('analyzeProject subfolder targetPath', () => {
  it('keeps installed ui/blocks excluded and finds custom components when scanning components/', () => {
    const tmp = makeProject();
    const report = analyzeProject(tmp, { targetPath: 'components' });
    const candidateIds = report.candidates.map((c) => c.id);

    expect(candidateIds).not.toContain('button');
    expect(candidateIds).not.toContain('input');
    expect(candidateIds).not.toContain('file-explorer-block');
    expect(candidateIds).toContain('price-card');
    // Colors hard-coded inside installed components are not brand evidence.
    expect(report.brandColorDetected).toBe(false);
  });

  it('keeps installed blocks excluded when scanning components/blocks directly', () => {
    const tmp = makeProject();
    fs.writeFileSync(
      path.join(tmp, 'components', 'blocks', 'PromoBannerBlock.tsx'),
      'export function PromoBannerBlock() { return <section>sale</section>; }',
      'utf-8'
    );
    const report = analyzeProject(tmp, { targetPath: 'components/blocks' });
    const candidateIds = report.candidates.map((c) => c.id);

    expect(candidateIds).not.toContain('input');
    expect(candidateIds).not.toContain('file-explorer-block');
    expect(candidateIds).toContain('promo-banner-block');
  });

  it('does not count the installed atom-ui.css as brand evidence when scanning css/', () => {
    const tmp = makeProject();
    const report = analyzeProject(tmp, { targetPath: 'css' });

    expect(report.extractedColors.map((c) => c.value)).not.toContain('#ff0000');
    expect(report.extractedColors.map((c) => c.value)).toContain('#7c3aed');
  });

  it('still analyzes an explicit single-file target inside components/ui', () => {
    const tmp = makeProject();
    const report = analyzeProject(tmp, { targetPath: 'components/ui/Button.tsx' });

    expect(report.candidates.map((c) => c.id)).toContain('button');
  });
});
