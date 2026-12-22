import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const read = (rel: string) => fs.readFileSync(path.join(root, rel), 'utf8');

function tsxFiles(dir: string): string[] {
  return fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((entry) => {
    const rel = path.join(dir, entry.name);
    if (entry.isDirectory()) return rel === path.join('components', 'ui') ? [] : tsxFiles(rel);
    return entry.name.endsWith('.tsx') ? [rel] : [];
  });
}

// Site links that open a new tab showed only an external-link icon, so a
// screen-reader user got no warning that activating the link would move
// them to a new tab (WCAG 3.2.5 / G200). Every target="_blank" link on
// the site must carry a localized sr-only "(opens in new tab)" hint.
describe('external links announce the new tab', () => {
  it('every site target="_blank" link has an sr-only opensInNewTab hint', () => {
    const missing: string[] = [];
    for (const file of [...tsxFiles('app'), ...tsxFiles('components')]) {
      const source = read(file);
      for (const match of source.matchAll(/target="_blank"/g)) {
        const end = source.indexOf('</a>', match.index);
        const window = source.slice(match.index, end === -1 ? match.index + 700 : end);
        if (!window.includes('sr-only') || !window.includes('opensInNewTab')) {
          missing.push(`${file}:${source.slice(0, match.index).split('\n').length}`);
        }
      }
    }
    expect(missing).toEqual([]);
  });

  it('the hint is localized in all three message catalogs', () => {
    for (const locale of ['ko', 'en', 'ja']) {
      const messages = JSON.parse(read(`messages/${locale}.json`));
      expect(messages.accessibility?.opensInNewTab, locale).toBeTruthy();
    }
  });
});
