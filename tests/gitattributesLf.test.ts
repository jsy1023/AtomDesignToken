import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();

// Sprint 1-2 (master directive 1218): pin text files to LF on every OS so a
// Windows checkout cannot introduce CRLF drift into hashes/manifest checks,
// while keeping tracked binaries untouched and Windows batch files CRLF.
describe('.gitattributes line-ending policy', () => {
  const file = path.join(root, '.gitattributes');

  it('exists and pins all text files to LF', () => {
    expect(fs.existsSync(file)).toBe(true);
    const lines = fs
      .readFileSync(file, 'utf8')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith('#'));
    expect(lines).toContain('* text=auto eol=lf');
  });

  it('marks tracked binary assets as binary (no EOL conversion)', () => {
    const content = fs.readFileSync(file, 'utf8');
    for (const ext of ['png', 'ico', 'mp4', 'webm', 'exe']) {
      expect(content).toMatch(new RegExp(`^\\*\\.${ext}\\s+binary\\s*$`, 'm'));
    }
  });

  it('keeps Windows batch scripts on CRLF', () => {
    const content = fs.readFileSync(file, 'utf8');
    expect(content).toMatch(/^\*\.cmd\s+text\s+eol=crlf\s*$/m);
    expect(content).toMatch(/^\*\.bat\s+text\s+eol=crlf\s*$/m);
  });
});
