import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { compileTokensToCss } from '../src/tokenCompiler';
import { writeBundledCssAssets } from '../lib/services/cssBundleWriter';
import { normalizeLineEndings, readTextFileSync } from './helpers/readText';

/**
 * The packaged css/atom-ui.css + css/tokens.css are generated files that
 * `atomsystem init` copies verbatim into user projects. Nothing used to
 * fail when tokens/tokens.json or css/base/*.css changed without a
 * regeneration, so a stale bundle (old token values, missing utility
 * classes) could ship silently. Regenerate in a temp copy of css/ —
 * exactly what `atomsystem build:tokens` does, including preserving the
 * studio-registered block — and require byte equality with the committed
 * files. On failure: run `npx tsx src/cli.ts build:tokens` and commit
 * the regenerated CSS together with the source change.
 */
const REPO = process.cwd();

function regenerate(tokens: Record<string, any>) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-css-drift-'));
  fs.cpSync(path.join(REPO, 'css'), path.join(tmp, 'css'), { recursive: true });
  const result = writeBundledCssAssets(tmp, compileTokensToCss(tokens));
  return {
    atomUiCss: normalizeLineEndings(result.fullCss),
    tokensCss: readTextFileSync(result.tokensCssPath),
  };
}

describe('generated CSS drift guard', () => {
  const tokens = JSON.parse(
    readTextFileSync(path.join(REPO, 'tokens/tokens.json')),
  );
  const committedAtomUi = readTextFileSync(path.join(REPO, 'css/atom-ui.css'));
  const committedTokens = readTextFileSync(path.join(REPO, 'css/tokens.css'));

  it('committed css/atom-ui.css and css/tokens.css match regeneration from the SSOT', () => {
    const generated = regenerate(tokens);
    expect(
      generated.atomUiCss,
      'css/atom-ui.css is stale: run `npx tsx src/cli.ts build:tokens` and commit the result',
    ).toBe(committedAtomUi);
    expect(
      generated.tokensCss,
      'css/tokens.css is stale: run `npx tsx src/cli.ts build:tokens` and commit the result',
    ).toBe(committedTokens);
  });

  it('actually detects a token change that was not regenerated', () => {
    const mutated = JSON.parse(JSON.stringify(tokens));
    mutated.palette.color.blue['600'].$value = '#ff0000';
    const generated = regenerate(mutated);
    expect(generated.atomUiCss).not.toBe(committedAtomUi);
    expect(generated.atomUiCss).toContain('--atom-palette-blue-600: #ff0000;');
  });
});
