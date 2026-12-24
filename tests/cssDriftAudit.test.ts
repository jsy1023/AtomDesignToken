import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { findStaleGeneratedCss } from '../lib/services/cssDriftAudit';
import { runCli } from './helpers/runCli';

const REPO = path.resolve(__dirname, '..');

describe('generated CSS drift audit', () => {
  it('names the first token variable that no longer matches the SSOT', () => {
    const compiled = ':root {\n  --atom-palette-blue-600: #7c3aed;\n}\n';
    const bundle = ':root {\n  --atom-palette-blue-600: #1b64da;\n}\n\n/* === Universal Component Classes === */\n.atom-btn {}\n';
    expect(findStaleGeneratedCss(compiled, { atomUiCss: bundle })).toEqual([{
      file: 'css/atom-ui.css',
      variable: '--atom-palette-blue-600',
      expected: '#7c3aed',
      actual: '#1b64da',
    }]);
  });

  it('accepts a bundle whose token section matches, whatever follows it', () => {
    const compiled = ':root {\n  --atom-palette-blue-600: #1b64da;\n}\n';
    const bundle = `${compiled}\n/* === Universal Component Classes === */\n.atom-btn { color: red; }\n`;
    expect(findStaleGeneratedCss(compiled, { atomUiCss: bundle, tokensCss: compiled })).toEqual([]);
    // No local generated CSS (package import) is doctor's concern, not drift.
    expect(findStaleGeneratedCss(compiled, {})).toEqual([]);
  });

  it('check fails when a token edit was not compiled into the screen CSS', () => {
    // A designer edits the SSOT, regenerates manifest + instructions as
    // the guidance says, and `check` used to pass while css/atom-ui.css
    // still carried the old color — the screen never changed and Figma
    // export (which reads the SSOT) diverged from it silently.
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-css-drift-check-'));
    const cli = (...argv: string[]) => runCli([path.join(REPO, 'src/cli.ts'), ...argv], { cwd: dir });
    expect(cli('init', '--no-browser').status).toBe(0);
    const tokensPath = path.join(dir, 'tokens', 'tokens.json');
    const tokens = JSON.parse(fs.readFileSync(tokensPath, 'utf-8'));
    tokens.palette.color.blue['600'].$value = '#7c3aed';
    fs.writeFileSync(tokensPath, JSON.stringify(tokens, null, 2));
    expect(cli('manifest').status).toBe(0);
    expect(cli('instructions', '--target=all', '--write').status).toBe(0);

    const stale = cli('check');
    expect(stale.status).toBe(1);
    expect(`${stale.stdout}\n${stale.stderr}`).toContain('css/atom-ui.css');
    expect(`${stale.stdout}\n${stale.stderr}`).toContain('--atom-palette-blue-600');
    expect(`${stale.stdout}\n${stale.stderr}`).toContain('build:tokens');

    expect(cli('build:tokens').status).toBe(0);
    expect(cli('check').status).toBe(0);
  }, 120000);
});
