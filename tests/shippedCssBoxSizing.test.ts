import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { readTextFileSync } from './helpers/readText';

/**
 * Consumers may link only css/atom-ui.css (HTML codegen guidance, Tailwind
 * optional). Without a preflight, width:100% + padding components
 * (.atom-container, inputs, panels) overflow horizontally because the
 * shipped CSS never set box-sizing. The bundle must scope border-box to
 * atom classes (and their internals) without a global * reset that would
 * restyle the host app.
 */
const REPO = process.cwd();

describe('shipped CSS box-sizing', () => {
  const layout = readTextFileSync(path.join(REPO, 'css/base/layout.css'));
  const bundle = readTextFileSync(path.join(REPO, 'css/atom-ui.css'));

  it('scopes border-box to atom classes in the base source and bundle', () => {
    for (const css of [layout, bundle]) {
      expect(css).toMatch(
        /\[class\^="atom-"\][^{]*\{[^}]*box-sizing:\s*border-box/,
      );
    }
  });

  it('does not ship a global * box-sizing reset', () => {
    expect(fs.existsSync(path.join(REPO, 'css/base/layout.css'))).toBe(true);
    expect(bundle).not.toMatch(/(^|\n)\*\s*(,\s*\*::(before|after)\s*)?\{[^}]*box-sizing/);
  });
});
