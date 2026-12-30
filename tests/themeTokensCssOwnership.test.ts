import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const cli = path.join(process.cwd(), 'src', 'cli.ts');
const run = (args: string[], cwd: string) =>
  runCli([cli, ...args], { cwd, encoding: 'utf-8', timeout: 60000 });

// Consumer theme flow (2026-12-29): css/tokens.css is a generated output
// (manifest outputs.css, build:tokens, theme apply all write it), but init
// never created or mentioned it and theme --set omitted it from
// filesWritten. A project that already had its own css/tokens.css saw it
// silently replaced by the first theme switch, with a success report that
// never named the file.
describe('css/tokens.css ownership in init and theme --set', () => {
  it('init creates css/tokens.css and reports it; theme --set reports rewriting it', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-tokens-css-'));
    try {
      const init = run(['init', '--no-tailwind', '--preset=none', '--json'], dir);
      expect(init.status, init.stderr).toBe(0);
      const initJson = JSON.parse(init.stdout.slice(init.stdout.indexOf('{')));
      expect(fs.existsSync(path.join(dir, 'css', 'tokens.css'))).toBe(true);
      expect(initJson.filesWritten).toContain('css/tokens.css');

      const doc = JSON.parse(fs.readFileSync(path.join(dir, 'tokens', 'tokens.json'), 'utf-8'));
      const other = Object.keys(doc.theme.presets).find((id) => id !== doc.theme.activeThemeId);
      const set = run(['theme', `--set=${other}`, '--json'], dir);
      expect(set.status, set.stderr).toBe(0);
      const setJson = JSON.parse(set.stdout.slice(set.stdout.indexOf('{')));
      expect(setJson.filesWritten).toContain('css/tokens.css');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }, 120000);

  it('init keeps a pre-existing css/tokens.css and reports it as kept, not written', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-tokens-css-kept-'));
    try {
      fs.mkdirSync(path.join(dir, 'css'), { recursive: true });
      fs.writeFileSync(path.join(dir, 'css', 'tokens.css'), '/* mine */\n:root { --brand: #123456; }\n');
      const init = run(['init', '--no-tailwind', '--preset=none', '--json'], dir);
      expect(init.status, init.stderr).toBe(0);
      const initJson = JSON.parse(init.stdout.slice(init.stdout.indexOf('{')));
      expect(fs.readFileSync(path.join(dir, 'css', 'tokens.css'), 'utf-8')).toContain('/* mine */');
      expect(initJson.filesWritten).not.toContain('css/tokens.css');
      expect(initJson.filesKept).toContain('css/tokens.css');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }, 120000);
});
