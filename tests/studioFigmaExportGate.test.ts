import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { exportGatewayFigmaVariables } from '../src/studioGateway';

// Pattern audit (2026-12-27): CLI `tokens --export-figma` refuses a
// broken SSOT (wrong-kind values, missing/duplicate CSS variables,
// dangling aliases, unknown active theme) before exporting, but the
// studio Gateway download skipped every check: copying a token leaf
// and forgetting to rename `variable` exported 200 with the duplicate
// silently dropped, so Figma imported a palette missing blue-700.
function project(mutate: (doc: any) => void) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-figma-gate-'));
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  const doc = JSON.parse(
    fs.readFileSync(path.resolve(process.cwd(), 'tokens', 'tokens.json'), 'utf-8'),
  );
  mutate(doc);
  fs.writeFileSync(path.join(dir, 'tokens', 'tokens.json'), JSON.stringify(doc, null, 2));
  return dir;
}

describe('studio Figma variables download applies the CLI export gate', () => {
  it('refuses duplicate CSS variables instead of dropping one', () => {
    const dir = project((doc) => {
      doc.palette.color.blue['700'].variable = '--atom-palette-blue-600';
    });
    expect(() => exportGatewayFigmaVariables(dir)).toThrow(/중복 선언된 CSS 변수/);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('refuses a dangling alias instead of exporting it literally', () => {
    const dir = project((doc) => {
      doc.theme.semantic.primary.$value = '{palette.color.blue.999}';
    });
    expect(() => exportGatewayFigmaVariables(dir)).toThrow(/해결되지 않는 토큰 참조/);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('still exports a healthy SSOT', () => {
    const dir = project(() => {});
    const exported = exportGatewayFigmaVariables(dir);
    expect(exported.exported).toContain('--atom-palette-blue-700');
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
