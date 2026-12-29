import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { applyDoctorFixes, runDoctorChecks, type DoctorFixers } from '../lib/services/doctor';

const REPO = path.resolve(__dirname, '..');
const ssot = JSON.parse(fs.readFileSync(path.join(REPO, 'tokens', 'tokens.json'), 'utf-8'));

// A semantic edit the active preset overrides: `check` fails and
// build:tokens refuses, but doctor's contrast audit read the semantic
// values and passed, and --fix regenerated the manifest around the
// diverged SSOT, reporting the project healthy while the designer's
// brand color never reached the screen.
function divergedProject(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-doctor-divergence-'));
  fs.mkdirSync(path.join(dir, 'tokens'));
  fs.mkdirSync(path.join(dir, 'css'));
  const diverged = JSON.parse(JSON.stringify(ssot));
  diverged.theme.semantic.primary.$value = '#7c3aed';
  fs.writeFileSync(path.join(dir, 'tokens', 'tokens.json'), JSON.stringify(diverged));
  fs.writeFileSync(path.join(dir, 'css', 'atom-ui.css'), ':root {}\n');
  return dir;
}

const fixers: DoctorFixers = {
  pkgRoot: REPO,
  linkCss: () => ({ updatedFiles: [], alreadyLinkedFiles: [], foundCssFiles: [] }),
  writeMcpConfig: () => ({ path: '', created: false }),
  installComponent: () => undefined,
};

describe('doctor on a semantic/preset diverged SSOT', () => {
  it('contrast check fails and names the overridden semantic edit', () => {
    const dir = divergedProject();
    const contrast = runDoctorChecks(dir).find((c) => c.id === 'contrast');
    expect(contrast?.status).toBe('fail');
    expect(contrast?.fixable).toBe(false);
    expect(contrast?.detail).toContain('theme.semantic.primary');
    expect(contrast?.hint).toContain('theme --set=');
  });

  it('--fix does not regenerate the manifest around the diverged SSOT', () => {
    const dir = divergedProject();
    const fixed = applyDoctorFixes(dir, runDoctorChecks(dir), fixers);
    expect(fixed.some((line) => line.includes('atom.manifest.json'))).toBe(false);
    expect(fs.existsSync(path.join(dir, 'atom.manifest.json'))).toBe(false);
    const contrast = runDoctorChecks(dir).find((c) => c.id === 'contrast');
    expect(contrast?.status).toBe('fail');
  });
});
