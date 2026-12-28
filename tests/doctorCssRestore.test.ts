import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { applyDoctorFixes, runDoctorChecks, type DoctorFixers } from '../lib/services/doctor';
import { findStaleGeneratedCss } from '../lib/services/cssDriftAudit';
import { compileTokensToCss } from '../src/tokenCompiler';
import { ensureLocalCssLinked } from '../src/cssLinker';

const REPO = path.resolve(__dirname, '..');
const dirs: string[] = [];
const tmp = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-doctor-css-'));
  dirs.push(dir);
  return dir;
};
afterEach(() => {
  while (dirs.length) fs.rmSync(dirs.pop()!, { recursive: true, force: true });
});

const fixers: DoctorFixers = {
  pkgRoot: REPO,
  linkCss: ensureLocalCssLinked,
  writeMcpConfig: () => ({ path: '', created: false }),
  installComponent: () => undefined,
};

// A designer who switched themes (or edited tokens) and then lost
// css/atom-ui.css ran doctor --fix and got ok:true — but the repair
// copied the packaged default-theme bundle instead of compiling the
// project's own SSOT, so the screen silently reverted to the default
// theme and `atomsystem check` then failed on CSS drift. Restoring
// the bundle must compile the local tokens and keep the packaged
// universal component classes.
describe('doctor --fix CSS restore', () => {
  it('compiles the local SSOT theme instead of copying the packaged default bundle', () => {
    const dir = tmp();
    const tokens = JSON.parse(fs.readFileSync(path.join(REPO, 'tokens', 'tokens.json'), 'utf-8'));
    tokens.theme.activeThemeId = 'warm-orange';
    fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'tokens', 'tokens.json'), JSON.stringify(tokens));

    const fixed = applyDoctorFixes(dir, runDoctorChecks(dir), fixers);
    expect(fixed.join('\n')).toContain('css/atom-ui.css');

    const css = fs.readFileSync(path.join(dir, 'css', 'atom-ui.css'), 'utf-8');
    // The active preset section is warm-orange, not the packaged
    // ocean-blue default.
    expect(css).toContain('/* Active Theme Preset (warm-orange) */');
    // Component classes still ship in the restored bundle.
    expect(css).toContain('/* === Universal Component Classes === */');
    expect(css).toContain('.atom-btn {');
    // The restored bundle is exactly what check expects from the SSOT.
    expect(findStaleGeneratedCss(compileTokensToCss(tokens), { atomUiCss: css })).toEqual([]);
  });
});
