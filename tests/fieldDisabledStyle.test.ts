import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const REPO = process.cwd();
const read = (p: string) => fs.readFileSync(path.join(REPO, p), 'utf8');

/**
 * Pattern audit (2026-12-19): Select trigger and DatePicker input dim
 * when disabled, but the text fields (Input, Textarea, Combobox,
 * NativeSelect) had no :disabled rule at all. Their base rules set
 * color/background from tokens, which overrides the UA disabled graying,
 * so a disabled field rendered identical to an enabled one — users kept
 * clicking a field that could not take input (criteria 1, 4, 5).
 * Every text field must declare a disabled treatment (muted surface,
 * muted text, not-allowed cursor) in css/base and in the shipped bundle.
 */
const FIELDS = [
  '.atom-input',
  '.atom-textarea',
  '.atom-combobox-input',
  '.atom-native-select',
];

function disabledRule(css: string, selector: string): string | null {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = css.match(
    new RegExp(`${escaped}:disabled(?:\\s*,[^,{]+)*\\s*\\{([^}]*)\\}`),
  );
  return m ? m[1] : null;
}

describe('text field disabled style', () => {
  const base = ['css/base/forms.css', 'css/base/surfaces.css']
    .map(read)
    .join('\n');
  const bundle = read('css/atom-ui.css');

  for (const field of FIELDS) {
    it(`${field}:disabled dims the field in css/base`, () => {
      const rule = disabledRule(base, field);
      expect(rule, `${field}:disabled rule missing`).not.toBeNull();
      expect(rule).toContain('cursor: not-allowed');
      expect(rule).toContain('var(--atom-text-muted)');
      expect(rule).toContain('var(--atom-bg-muted)');
    });

    it(`${field}:disabled ships in css/atom-ui.css`, () => {
      expect(disabledRule(bundle, field)).not.toBeNull();
    });
  }
});
