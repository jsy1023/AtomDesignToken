import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import {
  extractStudioDelimitedStyles,
  writeBundledCssAssets,
} from '../lib/services/cssBundleWriter';

const STUDIO_BLOCK = [
  '/* === Studio Registered Component Styles Start === */',
  '.atom-custom { color: var(--atom-color-primary); }',
  '/* === Studio Registered Component Styles End === */',
].join('\n');

describe('writeBundledCssAssets studio style preservation', () => {
  it('preserves the existing studio block when build:tokens regenerates CSS', () => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-css-'));
    fs.mkdirSync(path.join(cwd, 'css'), { recursive: true });
    fs.writeFileSync(
      path.join(cwd, 'css', 'atom-ui.css'),
      `:root { --old: 1; }\n\n${STUDIO_BLOCK}\n`,
    );

    const result = writeBundledCssAssets(cwd, ':root { --atom-color-primary: blue; }');

    expect(result.fullCss).toContain(STUDIO_BLOCK);
    expect(fs.readFileSync(result.cssPath, 'utf-8')).toContain('.atom-custom');
    expect(fs.readFileSync(result.tokensCssPath, 'utf-8')).not.toContain('.atom-custom');
  });

  it('lets an explicit empty block clear studio styles', () => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-css-'));
    fs.mkdirSync(path.join(cwd, 'css'), { recursive: true });
    fs.writeFileSync(path.join(cwd, 'css', 'atom-ui.css'), `${STUDIO_BLOCK}\n`);

    const result = writeBundledCssAssets(cwd, ':root {}', { customStylesBlock: '' });

    expect(result.fullCss).not.toContain('.atom-custom');
  });

  it('extracts only a complete delimited block', () => {
    expect(extractStudioDelimitedStyles(`x\n${STUDIO_BLOCK}\ny`)).toBe(STUDIO_BLOCK);
    expect(extractStudioDelimitedStyles('/* === Studio Registered Component Styles Start === */')).toBeNull();
  });
});
