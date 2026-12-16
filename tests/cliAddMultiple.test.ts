import { execFileSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';

/**
 * Dogfood friction (2026-12-15): `atomsystem add bottom-nav sheet tabs`
 * silently installed only the first component. Every named item must be
 * installed.
 */
const tempDirs: string[] = [];

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('CLI add with multiple names', () => {
  it('installs every named component', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-add-multi-'));
    tempDirs.push(dir);
    const cli = path.resolve(process.cwd(), 'src', 'cli.ts');
    const out = execFileSync('npx', ['tsx', cli, 'add', 'bottom-nav', 'sheet', 'tabs'], {
      cwd: dir,
      encoding: 'utf-8',
      timeout: 60_000,
    });
    for (const file of ['BottomNav.tsx', 'Sheet.tsx', 'Tabs.tsx']) {
      expect(fs.existsSync(path.join(dir, 'components', 'ui', file))).toBe(true);
    }
    expect(out.match(/✅ Added/g)?.length).toBe(3);
  }, 90_000);
});
