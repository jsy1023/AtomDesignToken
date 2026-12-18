import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const COMMANDS = [
  'init', 'add', 'list', 'studio', 'refactor', 'build:tokens',
  'manifest', 'plan', 'tokens', 'bundle', 'instructions', 'mcp', 'doctor', 'ci',
];
const READMES = ['README.md', 'README.ko.md', 'README.ja.md'];

describe('README command sync (en/ko/ja)', () => {
  for (const file of READMES) {
    it(`${file} documents every CLI command`, () => {
      const text = fs.readFileSync(path.join(process.cwd(), file), 'utf-8');
      for (const cmd of COMMANDS) {
        expect(text, `${file} missing: atomsystem ${cmd}`).toContain(`atomsystem ${cmd}`);
      }
    });
  }
});
