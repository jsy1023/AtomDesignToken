import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const cli = path.join(process.cwd(), 'src', 'cli.ts');
const run = (args: string[], cwd: string) =>
  runCli([cli, ...args], { cwd, encoding: 'utf-8', timeout: 60000 });

// Pattern audit (2026-12-20): every other writing command refuses up
// front when a destination exists with the wrong shape, but
// `theme --set` (applyThemeById) wrote tokens/tokens.json first and
// only then crashed on css/atom-ui.css / atom.manifest.json /
// AGENTS.md being a directory — a partial write that left the active
// theme changed while the CSS and manifest still described the old
// one, reported as a raw EISDIR message.
function bareProject(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-theme-shape-'));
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
  return dir;
}

function activeTheme(dir: string): string {
  return JSON.parse(fs.readFileSync(path.join(dir, 'tokens', 'tokens.json'), 'utf-8'))
    .theme.activeThemeId;
}

describe('theme --set refuses blocked destinations before writing', () => {
  it('css/atom-ui.css as a directory: exit 2, names the path, tokens unchanged', () => {
    const dir = bareProject();
    try {
      fs.mkdirSync(path.join(dir, 'css', 'atom-ui.css'), { recursive: true });
      const set = run(['theme', '--set=b'], dir);
      expect(set.status).toBe(2);
      expect(set.stderr).toContain('css/atom-ui.css exists but is not a regular file');
      expect(set.stderr).not.toContain('EISDIR');
      expect(activeTheme(dir)).toBe('a');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }, 60000);

  it('css/tokens.css as a directory: exit 2, tokens unchanged', () => {
    const dir = bareProject();
    try {
      fs.mkdirSync(path.join(dir, 'css', 'tokens.css'), { recursive: true });
      const set = run(['theme', '--set=b'], dir);
      expect(set.status).toBe(2);
      expect(set.stderr).toContain('css/tokens.css exists but is not a regular file');
      expect(activeTheme(dir)).toBe('a');
      expect(fs.existsSync(path.join(dir, 'css', 'atom-ui.css'))).toBe(false);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }, 60000);

  it('atom.manifest.json as a directory: exit 2 before any write', () => {
    const dir = bareProject();
    try {
      fs.mkdirSync(path.join(dir, 'atom.manifest.json'));
      const set = run(['theme', '--set=b'], dir);
      expect(set.status).toBe(2);
      expect(set.stderr).toContain('atom.manifest.json exists but is not a regular file');
      expect(activeTheme(dir)).toBe('a');
      expect(fs.existsSync(path.join(dir, 'css'))).toBe(false);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }, 60000);

  it('AGENTS.md as a directory with a manifest present: exit 2 before any write', () => {
    const dir = bareProject();
    try {
      fs.writeFileSync(path.join(dir, 'atom.manifest.json'), '{}\n');
      fs.mkdirSync(path.join(dir, 'AGENTS.md'));
      const set = run(['theme', '--set=b'], dir);
      expect(set.status).toBe(2);
      expect(set.stderr).toContain('AGENTS.md exists but is not a regular file');
      expect(activeTheme(dir)).toBe('a');
      expect(fs.existsSync(path.join(dir, 'css'))).toBe(false);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }, 60000);
});
