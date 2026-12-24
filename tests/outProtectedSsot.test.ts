import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const REPO = process.cwd();
const cli = path.join(REPO, 'src', 'cli.ts');
const run = (args: string[], cwd: string) => runCli([cli, ...args], { cwd, encoding: 'utf-8' });

const dirs: string[] = [];
const tmp = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-out-protected-'));
  dirs.push(dir);
  return dir;
};
afterEach(() => {
  while (dirs.length) fs.rmSync(dirs.pop()!, { recursive: true, force: true });
});

const seedProject = (dir: string) => {
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'css'), { recursive: true });
  fs.copyFileSync(path.join(REPO, 'tokens', 'tokens.json'), path.join(dir, 'tokens', 'tokens.json'));
  fs.copyFileSync(path.join(REPO, 'atom.manifest.json'), path.join(dir, 'atom.manifest.json'));
  fs.writeFileSync(path.join(dir, 'css', 'atom-ui.css'), '/* generated */\n');
  fs.writeFileSync(path.join(dir, 'css', 'tokens.css'), '/* generated */\n');
};
const read = (dir: string, rel: string) => fs.readFileSync(path.join(dir, rel), 'utf-8');

// The --out writers (plan --fix, tokens --cleanup/--export-figma,
// release --migration) accepted the project's own SSOT/generated files
// as the destination: `--export-figma --out=tokens/tokens.json`
// replaced the registry (palette/theme/components) with the DTCG
// export behind exit 0, and plan --fix did the same even when the
// fixed plan still failed validation. A report/export destination must
// never be a file the system itself owns; refuse before writing.
describe('--out protected SSOT destinations', () => {
  it('tokens --export-figma refuses --out=tokens/tokens.json and keeps the SSOT', () => {
    const dir = tmp();
    seedProject(dir);
    const before = read(dir, 'tokens/tokens.json');
    const r = run(['tokens', '--export-figma', '--out=tokens/tokens.json', '--json'], dir);
    expect(r.status, r.stdout + r.stderr).toBe(2);
    expect(r.stdout + r.stderr).toContain('tokens/tokens.json');
    expect(read(dir, 'tokens/tokens.json')).toBe(before);
  });

  it('tokens --cleanup refuses --out=atom.manifest.json and keeps the manifest', () => {
    const dir = tmp();
    seedProject(dir);
    const before = read(dir, 'atom.manifest.json');
    const r = run(['tokens', '--cleanup', '--out=atom.manifest.json'], dir);
    expect(r.status, r.stdout + r.stderr).toBe(2);
    expect(read(dir, 'atom.manifest.json')).toBe(before);
  });

  it('release --migration refuses --out=css/atom-ui.css and keeps the generated CSS', () => {
    const dir = tmp();
    seedProject(dir);
    const r = run(['release', '--migration=0.19.0..unreleased', '--out=css/atom-ui.css'], dir);
    expect(r.status, r.stdout + r.stderr).toBe(2);
    expect(read(dir, 'css/atom-ui.css')).toBe('/* generated */\n');
  });

  it('plan --fix refuses --out=tokens/tokens.json and keeps the SSOT', () => {
    const dir = tmp();
    seedProject(dir);
    const before = read(dir, 'tokens/tokens.json');
    fs.writeFileSync(
      path.join(dir, 'plan.json'),
      JSON.stringify({ version: 1, nodes: [{ component: 'button', children: '저장' }] }),
    );
    const r = run(['plan', '--fix', 'plan.json', '--out=tokens/tokens.json'], dir);
    expect(r.status, r.stdout + r.stderr).toBe(2);
    expect(read(dir, 'tokens/tokens.json')).toBe(before);
  });

  it('tokens --export-figma refuses a symlink --out that resolves to the SSOT', () => {
    const dir = tmp();
    seedProject(dir);
    const before = read(dir, 'tokens/tokens.json');
    try {
      fs.symlinkSync(path.join(dir, 'tokens', 'tokens.json'), path.join(dir, 'vars.json'));
    } catch {
      return; // platform without symlink permission
    }
    const r = run(['tokens', '--export-figma', '--out=vars.json'], dir);
    expect(r.status, r.stdout + r.stderr).toBe(2);
    expect(read(dir, 'tokens/tokens.json')).toBe(before);
  });

  it('tokens --export-figma still writes a normal --out file', () => {
    const dir = tmp();
    seedProject(dir);
    const r = run(['tokens', '--export-figma', '--out=figma-vars.json'], dir);
    expect(r.status, r.stdout + r.stderr).toBe(0);
    expect(fs.existsSync(path.join(dir, 'figma-vars.json'))).toBe(true);
  });
});
