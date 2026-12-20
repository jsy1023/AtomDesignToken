import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const cli = path.join(process.cwd(), 'src', 'cli.ts');
const run = (args: string[], cwd: string) =>
  runCli([cli, ...args], { cwd, encoding: 'utf-8', timeout: 20000 });

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'atom-refactor-target-'));

// Pattern audit (2026-12-19): handleRefactor silently skipped target
// directories that do not exist. `refactor srcc --check` scanned 0 files
// and exited 0, so a typo (or running the ci-init guard workflow in a
// src/-only project, where none of the default app/components/css/lib
// directories exist) turned the zero-hardcoding CI gate into a false
// green. `--fix` with one good and one mistyped target fixed the good
// one and still claimed success.
describe('refactor target directories must exist', () => {
  it('rejects a mistyped explicit target instead of passing --check with 0 files', () => {
    const dir = tmp();
    fs.mkdirSync(path.join(dir, 'src'));
    fs.writeFileSync(path.join(dir, 'src', 'a.tsx'), 'export const c = "#ff0000";\n');
    const r = run(['refactor', 'srcc', '--check'], dir);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('srcc');
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('rejects before fixing anything when one of several targets is missing', () => {
    const dir = tmp();
    fs.mkdirSync(path.join(dir, 'app'));
    const file = path.join(dir, 'app', 'page.tsx');
    const original = 'export const s = { color: "#3b82f6" };\n';
    fs.writeFileSync(file, original);
    const r = run(['refactor', 'app', 'srcc', '--fix'], dir);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('srcc');
    expect(fs.readFileSync(file, 'utf-8')).toBe(original);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('rejects the default scan when none of the default directories exist', () => {
    const dir = tmp();
    fs.mkdirSync(path.join(dir, 'work'));
    const r = run(['refactor', '--check'], dir);
    expect(r.status).toBe(2);
    expect(r.stderr).toMatch(/app/);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('still scans existing explicit and default targets', () => {
    const dir = tmp();
    fs.mkdirSync(path.join(dir, 'src'));
    fs.writeFileSync(path.join(dir, 'src', 'a.tsx'), 'export const c = 1;\n');
    expect(run(['refactor', 'src', '--check'], dir).status).toBe(0);
    fs.mkdirSync(path.join(dir, 'app'));
    fs.writeFileSync(path.join(dir, 'app', 'page.tsx'), 'export const c = 1;\n');
    expect(run(['refactor', '--check'], dir).status).toBe(0);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  // `init` always creates css/atom-ui.css, so the "no default directory"
  // guard above never fires in an initialized src/- or pages/-layout
  // project: the default scan found only the ignored atom-ui.css, scanned
  // 0 files, and the ci-init guard passed while src/page.tsx hardcoded.
  it('scans src/ and pages/ layouts by default after init created css/', () => {
    for (const layout of ['src', 'pages']) {
      const dir = tmp();
      fs.mkdirSync(path.join(dir, 'css'), { recursive: true });
      fs.writeFileSync(path.join(dir, 'css', 'atom-ui.css'), ':root {}\n');
      fs.mkdirSync(path.join(dir, layout));
      fs.writeFileSync(
        path.join(dir, layout, 'page.tsx'),
        'export const s = { color: "#3182f6" };\n',
      );
      const r = run(['refactor', '--check'], dir);
      expect(r.status, layout).toBe(1);
      expect(r.stdout, layout).toContain('page.tsx');
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('refuses to pass --check when the scan found no files at all', () => {
    const dir = tmp();
    fs.mkdirSync(path.join(dir, 'css'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'css', 'atom-ui.css'), ':root {}\n');
    const r = run(['refactor', '--check'], dir);
    expect(r.status).toBe(2);
    expect(r.stderr).toMatch(/0/);
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
