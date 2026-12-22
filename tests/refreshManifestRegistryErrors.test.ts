import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

/**
 * `manifest`/`sync` exit 1 when a template file is malformed or a
 * *.atom.json spec is invalid, because the regenerated manifest drops
 * them. The other writers that regenerate the same manifest through
 * refreshManifest (add, recipe --apply, init, build:tokens) used to
 * print at most a template warning, never mention the invalid spec,
 * and exit 0 — so the documented init -> add flow claimed success
 * while the user's template/component silently vanished from the
 * manifest and AI guides.
 */
const tempDirs: string[] = [];

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
  }
});

function projectWithBadTemplateAndSpec(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-refresh-errors-'));
  tempDirs.push(dir);
  fs.mkdirSync(path.join(dir, 'templates'), { recursive: true });
  fs.writeFileSync(
    path.join(dir, 'templates', 'broken.template.json'),
    JSON.stringify({ id: 'broken', root: { component: 'section', children: 'not-an-array' } }),
  );
  const ui = path.join(dir, 'components', 'ui');
  fs.mkdirSync(ui, { recursive: true });
  fs.writeFileSync(path.join(ui, 'truncated.atom.json'), '{ "id": "truncated", ');
  return dir;
}

describe('manifest-regenerating writers surface template/spec errors', () => {
  it('add exits 1 naming the malformed template and invalid spec', () => {
    const dir = projectWithBadTemplateAndSpec();
    const cli = path.resolve(process.cwd(), 'src', 'cli.ts');
    const res = runCli([cli, 'add', 'button'], { cwd: dir, timeout: 60_000 });
    const out = `${res.stdout}\n${res.stderr}`;
    expect(out).toContain('templates/broken.template.json');
    expect(out).toContain('components/ui/truncated.atom.json');
    expect(res.status).toBe(1);
    // The component itself still installed; only the verdict changes.
    expect(fs.existsSync(path.join(dir, 'components', 'ui', 'Button.tsx'))).toBe(true);
  }, 90_000);

  it('build:tokens exits 1 naming the malformed template and invalid spec', () => {
    const dir = projectWithBadTemplateAndSpec();
    fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
    fs.copyFileSync(
      path.resolve(process.cwd(), 'tokens', 'tokens.json'),
      path.join(dir, 'tokens', 'tokens.json'),
    );
    const cli = path.resolve(process.cwd(), 'src', 'cli.ts');
    const res = runCli([cli, 'build:tokens'], { cwd: dir, timeout: 60_000 });
    const out = `${res.stdout}\n${res.stderr}`;
    expect(out).toContain('templates/broken.template.json');
    expect(out).toContain('components/ui/truncated.atom.json');
    expect(res.status).toBe(1);
  }, 90_000);
});
