import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { loadProjectRegistry } from '../lib/services/studioRegistryServer';
import { runDoctorChecks } from '../lib/services/doctor';
import { runCli as spawnTsx } from './helpers/runCli';

const REPO = path.resolve(__dirname, '..');

const validSpec = {
  id: 'rating-chip',
  name: 'Rating Chip',
  category: 'Feedback',
  description: 'Semantic rating badge',
  types: [{ id: 'soft', name: 'Soft', whenToUse: 'Inline labels' }],
  variables: [
    { id: 'primary', name: 'Primary', tokenBindings: { background: '--atom-color-primary' } },
  ],
};

/** Project with one valid, one invalid, and one unparseable *.atom.json spec. */
function projectWithBadSpecs(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-spec-errors-'));
  const ui = path.join(dir, 'components', 'ui');
  fs.mkdirSync(ui, { recursive: true });
  fs.writeFileSync(path.join(ui, 'rating-chip.atom.json'), JSON.stringify(validSpec));
  fs.writeFileSync(
    path.join(ui, 'broken-chip.atom.json'),
    JSON.stringify({ ...validSpec, id: 'broken-chip', componentcode: 'export const X = 1;' })
  );
  fs.writeFileSync(path.join(ui, 'truncated.atom.json'), '{ "id": "truncated", ');
  return dir;
}

describe('invalid *.atom.json discovery', () => {
  it('reports invalid and unparseable specs instead of silently skipping them', () => {
    const dir = projectWithBadSpecs();
    const loaded = loadProjectRegistry(dir);
    // The valid spec still registers; the bad ones must be named with reasons.
    expect(loaded.registry.components.some((c) => c.id === 'rating-chip')).toBe(true);
    expect(loaded.registry.components.some((c) => c.id === 'broken-chip')).toBe(false);
    const byFile = Object.fromEntries(loaded.specErrors.map((e) => [e.file, e.errors.join(' ')]));
    expect(Object.keys(byFile).sort()).toEqual([
      'components/ui/broken-chip.atom.json',
      'components/ui/truncated.atom.json',
    ]);
    expect(byFile['components/ui/broken-chip.atom.json']).toContain('"componentcode"');
    expect(byFile['components/ui/truncated.atom.json']).toMatch(/JSON/i);
  });

  it('doctor fails the manifest check naming the bad spec files', () => {
    const dir = projectWithBadSpecs();
    const check = runDoctorChecks(dir).find((c) => c.id === 'manifest-drift');
    expect(check?.status).toBe('fail');
    expect(check?.detail).toContain('components/ui/broken-chip.atom.json');
    expect(check?.detail).toContain('components/ui/truncated.atom.json');
  });

  it('manifest --check exits 1 naming the bad spec files', () => {
    const dir = projectWithBadSpecs();
    const result = spawnTsx([path.join(REPO, 'src/cli.ts'), 'manifest', '--check'], {
      cwd: dir,
      encoding: 'utf-8',
      timeout: 120_000,
    });
    expect(result.status).toBe(1);
    expect(`${result.stdout}\n${result.stderr}`).toContain('components/ui/broken-chip.atom.json');
    expect(`${result.stdout}\n${result.stderr}`).toContain('components/ui/truncated.atom.json');
  });
});
