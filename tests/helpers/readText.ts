import fs from 'node:fs';

/**
 * Read a text file with line endings normalized to LF.
 *
 * On a CRLF checkout (Windows autocrlf) raw reads carry \r\n, which breaks
 * exact comparisons against LF-generated docs/CSS and multi-line source
 * patterns written with \n — false drift, not a real change. Tests that
 * compare file contents should read through here instead of
 * fs.readFileSync(..., 'utf-8').
 */
export function normalizeLineEndings(text: string): string {
  return text.replace(/\r\n?/g, '\n');
}

export function readTextFileSync(filePath: string): string {
  return normalizeLineEndings(fs.readFileSync(filePath, 'utf-8'));
}
