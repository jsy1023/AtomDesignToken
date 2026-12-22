import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { fixCompositionPlan } from '../lib/services/planFix';
import type { AtomManifest } from '../lib/services/atomManifest';
import { runCli } from './helpers/runCli';

const REPO = path.resolve(__dirname, '..');
const PLAN = { root: { component: 'buton', props: { children: '저장' } } };

// `plan --check` rejects a shape-wrong manifest through the Figma core
// (invalid-manifest), but `plan --fix` fed the raw JSON.parse result
// straight into fixCompositionPlan, which assumed manifest.components
// is an array of records: {"components":"x"} and {"components":[null]}
// crashed with a raw TypeError stack, and other invalid manifests
// still rewrote the plan file even though no fix could be trusted.
describe('plan --fix with a malformed manifest', () => {
  it('core fix reports invalid-manifest instead of throwing', () => {
    for (const bad of [
      { components: 'x' },
      { components: {} },
      { components: [null] },
      { components: [], tokens: { ids: '--atom-space-4' } },
      null,
      [],
    ]) {
      const result = fixCompositionPlan(PLAN, bad as unknown as AtomManifest);
      expect(result.ok).toBe(false);
      expect(result.report.errors.map((e) => e.code)).toContain('invalid-manifest');
    }
  });

  it('CLI exits 1 naming the manifest problem, writes nothing, no stack', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-plan-fix-bad-manifest-'));
    const file = path.join(dir, 'plan.json');
    const original = JSON.stringify(PLAN);
    fs.writeFileSync(file, original);
    fs.writeFileSync(path.join(dir, 'atom.manifest.json'), JSON.stringify({ components: 'x' }));
    const r = runCli(
      [path.join(REPO, 'src/cli.ts'), 'plan', '--fix', 'plan.json', '--json'],
      { cwd: dir, encoding: 'utf-8', timeout: 60_000 },
    );
    expect(r.status).toBe(1);
    expect(r.stderr).not.toContain('TypeError');
    const out = JSON.parse(r.stdout);
    expect(out.ok).toBe(false);
    expect(out.errors.map((e: { code: string }) => e.code)).toContain('invalid-manifest');
    expect(out.errors.map((e: { message: string }) => e.message).join(' ')).toContain('components is not an array');
    // The plan file is untouched: no fix is applied against a registry
    // that failed validation.
    expect(fs.readFileSync(file, 'utf-8')).toBe(original);
  });
});
