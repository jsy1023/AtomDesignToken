import { createHash } from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { canonicalStringify, type AtomManifest } from '../lib/services/atomManifest';
import { runCli } from './helpers/runCli';

// plan --code warns about components that are not installed yet, but it
// trusted the manifest's `installed` flag. Deleting components/ui/Button.tsx
// (or pulling a component file without regenerating the manifest) left the
// flag stale, so generated code imported a missing file with no warning —
// or warned to add a component that was already on disk.
function fixture(installedFlag: boolean, fileOnDisk: boolean): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-plan-stale-'));
  const manifest = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'atom.manifest.json'), 'utf-8'),
  ) as AtomManifest;
  const button = manifest.components.find((c) => c.id === 'button')!;
  button.installed = installedFlag;
  const { contentHash: _stale, ...withoutHash } = manifest;
  manifest.contentHash = createHash('sha256').update(canonicalStringify(withoutHash)).digest('hex');
  fs.writeFileSync(path.join(dir, 'atom.manifest.json'), JSON.stringify(manifest));
  fs.writeFileSync(
    path.join(dir, 'plan.json'),
    JSON.stringify({ id: 'probe', root: { component: 'button', props: { children: '예약' } } }),
  );
  if (fileOnDisk) {
    fs.mkdirSync(path.join(dir, 'components', 'ui'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'components', 'ui', 'Button.tsx'), 'export function Button() { return null; }\n');
  }
  return dir;
}

describe('plan --code installed state vs disk', () => {
  it('warns when the manifest says installed but the source file is gone', () => {
    const dir = fixture(true, false);
    const r = runCli(['src/cli.ts', 'plan', '--code', 'plan.json', `--cwd=${dir}`], { cwd: process.cwd() });
    expect(r.status).toBe(0);
    expect(`${r.stdout}\n${r.stderr}`).toContain('npx atomsystem add button');
  });

  it('does not warn when the file is on disk but the manifest flag is stale', () => {
    const dir = fixture(false, true);
    const r = runCli(['src/cli.ts', 'plan', '--code', 'plan.json', `--cwd=${dir}`], { cwd: process.cwd() });
    expect(r.status).toBe(0);
    expect(`${r.stdout}\n${r.stderr}`).not.toContain('npx atomsystem add button');
  });
});
