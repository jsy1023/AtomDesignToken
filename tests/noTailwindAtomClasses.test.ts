import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const REPO = process.cwd();
const TSX = path.join(REPO, 'node_modules/.bin/tsx');
const CLI = path.join(REPO, 'src/cli.ts');

describe('no-tailwind atom classes', () => {
  it('every atom-u-* class used by a shipped component or block is defined in css/atom-ui.css', () => {
    const css = fs.readFileSync(path.join(REPO, 'css/atom-ui.css'), 'utf-8');
    const defined = new Set([...css.matchAll(/\.(atom-u--?[a-z0-9][a-z0-9-]*)/g)].map((m) => m[1]));
    const missing: string[] = [];
    for (const dir of ['components/ui', 'components/blocks']) {
    for (const file of fs.readdirSync(path.join(REPO, dir))) {
      if (!file.endsWith('.tsx')) continue;
      const src = fs.readFileSync(path.join(REPO, dir, file), 'utf-8');
      for (const m of src.matchAll(/\b(atom-u--?[a-z0-9][a-z0-9-]*)/g)) {
        if (!defined.has(m[1])) missing.push(`${file}: ${m[1]}`);
      }
      // Conversion leftovers with no style behind them. A double dash
      // followed by a name is a negative utility (atom-u--mb-px), which
      // the defined-class check above already covers.
      if (/\batom-u--?(?=[\s"'`])/.test(src)) {
        missing.push(`${file}: empty atom-u- artifact`);
      }
    }
    }
    expect(missing).toEqual([]);
  });

  it('add does not warn about Tailwind for atom-only components', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-no-tailwind-add-'));
    const run = (args: string[]) => {
      const result = spawnSync(TSX, [CLI, ...args], { cwd: dir, encoding: 'utf-8' });
      if (result.status !== 0) {
        throw new Error(`${args.join(' ')} failed (${result.status})\n${result.stdout}\n${result.stderr}`);
      }
      return result.stdout;
    };
    try {
      run(['init', '--no-browser', '--no-tailwind', '--preset=none']);
      // Calendar/Container/Nav/Sidebar/Navbar/TokenSelect lay out with
      // atom-* classes only; atom-u-flex / atom-calendar-grid must not be
      // mistaken for Tailwind utilities.
      const out = run(['add', 'calendar', 'container', 'nav', 'sidebar', 'navbar', 'token-select']);
      expect(out).not.toContain('still uses Tailwind utilities');
      expect(out).toContain('calendar renders with atom CSS only');
      expect(out).toContain('container renders with atom CSS only');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
