import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { execCli } from './helpers/runCli';

/**
 * Dogfood friction (2026-12-16): re-running `atomsystem init` in an
 * existing project silently overwrote tokens/tokens.json (the user's
 * edited brand colors), css/atom-ui.css, and the spec docs with packaged
 * defaults — no warning, no backup. `add` already keeps existing files;
 * init must too, with --force as the explicit overwrite opt-in.
 */
const tempDirs: string[] = [];

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('CLI init keeps existing project files', () => {
  it('keeps edited tokens/CSS/specs on re-init, overwrites only with --force', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-init-keep-'));
    tempDirs.push(dir);
    const cli = path.resolve(process.cwd(), 'src', 'cli.ts');
    const init = (...extra: string[]) =>
      execCli([cli, 'init', '--yes', '--preset=minimal', ...extra], {
        cwd: dir,
        encoding: 'utf-8',
        timeout: 60_000,
      });

    init();
    const tokens = path.join(dir, 'tokens', 'tokens.json');
    const css = path.join(dir, 'css', 'atom-ui.css');
    const spec = path.join(dir, 'atom.design.md');
    // Simulate the user customizing their brand color in the SSOT.
    const edited = fs.readFileSync(tokens, 'utf-8').replace('#1b64da', '#ff0000');
    expect(edited).toContain('#ff0000');
    fs.writeFileSync(tokens, edited);
    fs.appendFileSync(css, '\n/* MY CSS CUSTOMIZATION */\n');
    fs.appendFileSync(spec, '\nMY SPEC NOTE\n');
    const button = path.join(dir, 'components', 'ui', 'Button.tsx');
    fs.appendFileSync(button, '\n// MY BUTTON EDIT\n');

    const again = init();
    expect(fs.readFileSync(tokens, 'utf-8')).toContain('#ff0000');
    expect(fs.readFileSync(css, 'utf-8')).toContain('MY CSS CUSTOMIZATION');
    expect(fs.readFileSync(spec, 'utf-8')).toContain('MY SPEC NOTE');
    expect(fs.readFileSync(button, 'utf-8')).toContain('MY BUTTON EDIT');
    expect(again).toContain('kept your file');
    expect(again).toContain('--force');

    init('--force');
    expect(fs.readFileSync(tokens, 'utf-8')).not.toContain('#ff0000');
    expect(fs.readFileSync(css, 'utf-8')).not.toContain('MY CSS CUSTOMIZATION');
    expect(fs.readFileSync(spec, 'utf-8')).not.toContain('MY SPEC NOTE');
    // --force is the explicit reset opt-in: the report already lists
    // components as installed/written, so the files must actually reset.
    expect(fs.readFileSync(button, 'utf-8')).not.toContain('MY BUTTON EDIT');
  }, 120_000);
});
