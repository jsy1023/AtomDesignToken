import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { normalizeLineEndings, readTextFileSync } from './helpers/readText';

// Sprint 1-5: on a CRLF checkout (Windows autocrlf) the six tests below
// compared raw file bytes against LF-generated docs/CSS or matched
// multi-line source patterns written with \n, so they failed even though
// nothing had drifted. Their reads now go through readTextFileSync,
// which normalizes CRLF/CR to LF.
const NORMALIZED_TESTS = [
  'formControlRefs.test.ts',
  'comboboxQueryReset.test.ts',
  'variantMatrix.test.ts',
  'componentExamples.test.ts',
  'componentTokenUsage.test.ts',
  'generatedCssDrift.test.ts',
];

describe('readTextFileSync line-ending normalization', () => {
  it('normalizes CRLF and lone CR to LF', () => {
    expect(normalizeLineEndings('a\r\nb\rc\n')).toBe('a\nb\nc\n');
    expect(normalizeLineEndings('no endings')).toBe('no endings');
  });

  it('reads a CRLF file as LF text', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-read-text-'));
    const file = path.join(tmp, 'doc.md');
    fs.writeFileSync(file, '# title\r\n\r\nbody\r\n');
    expect(readTextFileSync(file)).toBe('# title\n\nbody\n');
  });

  it('the six directive tests read files only through the helper', () => {
    for (const name of NORMALIZED_TESTS) {
      const src = readTextFileSync(path.join(__dirname, name));
      expect(src, `${name} must use readTextFileSync`).toContain('readTextFileSync');
      expect(src, `${name} must not raw-readFileSync`).not.toContain('readFileSync');
    }
  });
});
