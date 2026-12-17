import { execFileSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';

/**
 * Dogfood friction (2026-12-16): `atomsystem add modal` silently
 * overwrote the already-installed Modal.tsx — and its Button.tsx
 * dependency — discarding edits the user made to their installed
 * copies. Existing files must be kept unless --force is explicit.
 */
const tempDirs: string[] = [];

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('CLI add keeps existing component files', () => {
  it('keeps customized target and dependency files, overwrites only with --force', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-add-keep-'));
    tempDirs.push(dir);
    const cli = path.resolve(process.cwd(), 'src', 'cli.ts');
    const tsx = path.resolve(process.cwd(), 'node_modules', '.bin', 'tsx');
    const add = (...names: string[]) =>
      execFileSync(tsx, [cli, 'add', ...names], { cwd: dir, encoding: 'utf-8', timeout: 60_000 });

    add('modal');
    const modal = path.join(dir, 'components', 'ui', 'Modal.tsx');
    const button = path.join(dir, 'components', 'ui', 'Button.tsx');
    fs.appendFileSync(modal, '\n// MY MODAL CUSTOMIZATION\n');
    fs.appendFileSync(button, '\n// MY BUTTON CUSTOMIZATION\n');

    // Re-adding the same component keeps both files and says so.
    const again = add('modal');
    expect(fs.readFileSync(modal, 'utf-8')).toContain('MY MODAL CUSTOMIZATION');
    expect(fs.readFileSync(button, 'utf-8')).toContain('MY BUTTON CUSTOMIZATION');
    expect(again).toContain('already installed');
    expect(again).toContain('--force');

    // Adding another component that depends on Button keeps Button too.
    add('toast');
    expect(fs.readFileSync(button, 'utf-8')).toContain('MY BUTTON CUSTOMIZATION');
    expect(fs.existsSync(path.join(dir, 'components', 'ui', 'Toast.tsx'))).toBe(true);

    // --force is the explicit overwrite opt-in.
    add('modal', '--force');
    expect(fs.readFileSync(modal, 'utf-8')).not.toContain('MY MODAL CUSTOMIZATION');
    expect(fs.readFileSync(button, 'utf-8')).not.toContain('MY BUTTON CUSTOMIZATION');
  }, 90_000);
});
