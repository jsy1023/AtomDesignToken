import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const cli = path.join(process.cwd(), 'src', 'cli.ts');
const run = (args: string[], cwd: string) =>
  runCli([cli, ...args], { cwd, encoding: 'utf-8', timeout: 20000 });

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'atom-tokens-malformed-'));

function projectWithTokens(content: string): string {
  const dir = tmp();
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'css'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'tokens', 'tokens.json'), content);
  fs.writeFileSync(path.join(dir, 'css', 'atom-ui.css'), '/* existing css */\n');
  return dir;
}

// Pattern audit (2026-12-20): sync/submit already refuse a malformed SSOT,
// but the tokens readers only JSON.parse'd and cast. `build:tokens` with a
// shape-wrong tokens.json (`[]`, `{"tokens":"x"}`) overwrote
// css/atom-ui.css with an empty compile and exited 0 claiming success;
// unparseable JSON printed an error but still exited 0. `tokens --contrast`,
// `--contrast-options`, and `--export-figma` likewise reported empty
// results with exit 0, so a broken SSOT looked like a passing gate.
describe('tokens commands reject a malformed SSOT instead of empty success', () => {
  it('build:tokens refuses shape-wrong tokens.json and leaves CSS untouched', () => {
    for (const shape of ['[]', '"hello"', '{"tokens":"x"}', '{"theme":null}']) {
      const dir = projectWithTokens(shape);
      const result = run(['build:tokens'], dir);
      expect(result.status, shape).toBe(2);
      expect(result.stdout + result.stderr).toContain('tokens/tokens.json');
      expect(fs.readFileSync(path.join(dir, 'css', 'atom-ui.css'), 'utf-8')).toBe(
        '/* existing css */\n'
      );
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('build:tokens exits non-zero on unparseable tokens.json', () => {
    const dir = projectWithTokens('{bad json');
    const result = run(['build:tokens'], dir);
    expect(result.status).toBe(2);
    expect(fs.readFileSync(path.join(dir, 'css', 'atom-ui.css'), 'utf-8')).toBe(
      '/* existing css */\n'
    );
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('tokens --contrast / --contrast-options refuse a shape-wrong SSOT', () => {
    for (const args of [['tokens', '--contrast'], ['tokens', '--contrast-options']]) {
      const dir = projectWithTokens('[]');
      const result = run(args, dir);
      expect(result.status, args.join(' ')).toBe(2);
      expect(result.stdout + result.stderr).toContain('tokens/tokens.json');
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('tokens --export-figma refuses a shape-wrong SSOT and writes no output file', () => {
    const dir = projectWithTokens('{"tokens":"x"}');
    const result = run(['tokens', '--export-figma', '--out=figma.json'], dir);
    expect(result.status).toBe(2);
    expect(fs.existsSync(path.join(dir, 'figma.json'))).toBe(false);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('tokens --rename refuses a shape-wrong SSOT instead of reporting zero references', () => {
    const dir = projectWithTokens('[]');
    fs.copyFileSync(
      path.join(process.cwd(), 'atom.manifest.json'),
      path.join(dir, 'atom.manifest.json')
    );
    const result = run(['tokens', '--rename=--atom-bg-muted=--atom-bg-dim'], dir);
    expect(result.status).toBe(2);
    expect(result.stdout + result.stderr).toContain('tokens/tokens.json');
    expect(result.stdout).not.toContain('이름 변경 가능');
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('a valid SSOT still builds and audits', () => {
    const valid = fs.readFileSync(path.join(process.cwd(), 'tokens', 'tokens.json'), 'utf-8');
    const dir = projectWithTokens(valid);
    const build = run(['build:tokens'], dir);
    expect(build.status).toBe(0);
    expect(fs.readFileSync(path.join(dir, 'css', 'atom-ui.css'), 'utf-8')).toContain('--atom-');
    const contrast = run(['tokens', '--contrast'], dir);
    expect(contrast.status).toBe(0);
    expect(contrast.stdout).not.toContain('0쌍');
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
