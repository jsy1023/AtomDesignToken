import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { runDoctorChecks } from '../lib/services/doctor';
import { runCli } from './helpers/runCli';

const REPO = path.resolve(__dirname, '..');
const ssot = JSON.parse(fs.readFileSync(path.join(REPO, 'tokens', 'tokens.json'), 'utf-8'));

function brokenProject(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-broken-ref-'));
  fs.mkdirSync(path.join(dir, 'tokens'));
  const broken = JSON.parse(JSON.stringify(ssot));
  // Active preset overrides primary in the contrast audit, so the broken
  // semantic reference was invisible: doctor and tokens --contrast both
  // passed while `check` failed on the same SSOT.
  broken.theme.semantic.primary.$value = '{palette.color.blue.999}';
  fs.writeFileSync(path.join(dir, 'tokens', 'tokens.json'), JSON.stringify(broken));
  return dir;
}

describe('broken token reference in doctor / contrast gate', () => {
  it('doctor contrast check fails and names the unresolved reference', () => {
    const dir = brokenProject();
    const contrast = runDoctorChecks(dir).find((c) => c.id === 'contrast');
    expect(contrast?.status).toBe('fail');
    expect(contrast?.detail).toContain('palette.color.blue.999');
  });

  it('tokens --contrast exits non-zero and names the unresolved reference', () => {
    const dir = brokenProject();
    const r = runCli(['src/cli.ts', 'tokens', '--contrast', `--cwd=${dir}`], { cwd: REPO });
    expect(r.status).not.toBe(0);
    expect(`${r.stdout}\n${r.stderr}`).toContain('palette.color.blue.999');
  });
});
