import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { execCli } from './helpers/runCli';

/**
 * `add button button` (or the same item under two spellings, e.g.
 * `add dialog modal`) installed the item once, then re-processed the
 * duplicate and reported the file this very run just wrote as
 * "already installed — your file was kept", regenerating the manifest
 * again. Duplicates within one invocation are one request.
 */
const tempDirs: string[] = [];

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('CLI add deduplicates names within one invocation', () => {
  it('installs each item once however many times/spellings it is named', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-add-dup-'));
    tempDirs.push(dir);
    const cli = path.resolve(process.cwd(), 'src', 'cli.ts');

    const out = execCli([cli, 'add', 'button', 'Button', 'button.tsx', 'dialog', 'modal', 'heading', 'text'], {
      cwd: dir,
      encoding: 'utf-8',
      timeout: 60_000,
    });

    expect(fs.existsSync(path.join(dir, 'components', 'ui', 'Button.tsx'))).toBe(true);
    expect(fs.existsSync(path.join(dir, 'components', 'ui', 'Modal.tsx'))).toBe(true);
    expect(out).not.toContain('already installed');
    expect(out).not.toContain('already exists, kept your file');
    expect(out.match(/Added button component/g)).toHaveLength(1);
    expect(out.match(/Added modal component/g)).toHaveLength(1);
    // heading/text share Typography.tsx: text is not a pre-existing file.
    expect(out.match(/Added text component/g)).toHaveLength(1);
  });
});
