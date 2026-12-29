import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const cli = path.join(process.cwd(), 'src', 'cli.ts');
const run = (args: string[], cwd: string) =>
  runCli([cli, ...args], { cwd, encoding: 'utf-8', timeout: 60000 });

const dirs: string[] = [];
function themedProject(activeThemeId: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-analyze-theme-switch-'));
  dirs.push(dir);
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
  fs.copyFileSync(
    path.join(process.cwd(), 'tokens', 'tokens.json'),
    path.join(dir, 'tokens', 'tokens.json')
  );
  // Apply the theme the real way so semantic tokens sync with the preset
  // bindings (hand-editing activeThemeId alone trips the divergence gate).
  const themed = run(['theme', `--set=${activeThemeId}`], dir);
  if (themed.status !== 0) throw new Error(`theme --set failed: ${themed.stderr}`);
  fs.writeFileSync(
    path.join(dir, 'src', 'App.tsx'),
    'export const App = () => <div style={{ color: "#ff6f0f" }}>x</div>;\n'
  );
  return dir;
}

afterEach(() => {
  for (const dir of dirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

// A designer who already picked a theme (dark-cyber) and re-runs
// `analyze --import` to register new component candidates silently lost
// that choice: the import activated the detected-brand theme and the
// report (filesWritten only, ok:true) never named the switch or the
// previous theme, so there was nothing to restore from. theme --set
// already reports previousThemeId; the import must do the same.
describe('analyze --import reports the theme switch it performs', () => {
  it('--json names previous/active theme and the applied brand color', () => {
    const dir = themedProject('dark-cyber');
    const r = run(['analyze', '--import', '--json'], dir);
    expect(r.status).toBe(0);
    const out = JSON.parse(r.stdout);
    expect(out.ok).toBe(true);
    expect(out.previousThemeId).toBe('dark-cyber');
    expect(out.activeThemeId).toBe('imported-project-theme');
    expect(out.brandColor).toBe('#ff6f0f');
    const doc = JSON.parse(fs.readFileSync(path.join(dir, 'tokens', 'tokens.json'), 'utf-8'));
    expect(doc.theme.activeThemeId).toBe('imported-project-theme');
  });

  it('human log warns about the switch and how to restore the old theme', () => {
    const dir = themedProject('dark-cyber');
    const r = run(['analyze', '--import'], dir);
    expect(r.status).toBe(0);
    const text = `${r.stdout}\n${r.stderr}`;
    expect(text).toContain('dark-cyber');
    expect(text).toContain('theme --set=dark-cyber');
  });
});
