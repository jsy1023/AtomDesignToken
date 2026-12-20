import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const cli = path.join(process.cwd(), 'src', 'cli.ts');
const run = (args: string[], cwd: string) =>
  runCli([cli, ...args], { cwd, encoding: 'utf-8', timeout: 60000 });

// Pattern audit (2026-12-20): MCP apply_theme and the studio gateway
// resync the manifest + AI instructions after applying a theme, but the
// CLI `theme --set` (and the floating theme server, which shares
// applyThemeById) did not. The documented init -> theme --set -> check
// flow failed its own check with manifest drift the CLI itself created.
describe('theme --set leaves no manifest drift behind', () => {
  it('init -> theme --set=<other> -> check passes', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-theme-resync-'));
    try {
      const init = run(['init', '--no-tailwind', '--preset=none'], dir);
      expect(init.status, init.stderr).toBe(0);

      const doc = JSON.parse(fs.readFileSync(path.join(dir, 'tokens', 'tokens.json'), 'utf-8'));
      const other = Object.keys(doc.theme.presets).find((id) => id !== doc.theme.activeThemeId);
      expect(other).toBeTruthy();

      const set = run(['theme', `--set=${other}`], dir);
      expect(set.status, set.stderr).toBe(0);

      const check = run(['check'], dir);
      expect(check.status, `${check.stdout}\n${check.stderr}`).toBe(0);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }, 120000);

  it('theme --set in a bare tokens-only project creates no manifest', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-theme-bare-'));
    try {
      fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
      fs.writeFileSync(
        path.join(dir, 'tokens', 'tokens.json'),
        JSON.stringify({
          theme: {
            activeThemeId: 'a',
            presets: {
              a: { name: 'A', mode: 'light', tokens: {} },
              b: { name: 'B', mode: 'dark', tokens: {} },
            },
          },
        }),
      );
      const set = run(['theme', '--set=b'], dir);
      expect(set.status, set.stderr).toBe(0);
      expect(fs.existsSync(path.join(dir, 'atom.manifest.json'))).toBe(false);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }, 60000);
});
