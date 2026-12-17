import { describe, expect, it } from 'vitest';
import fs from 'fs';
import path from 'path';
import { AI_REFERENCE_PIPELINE, FRAMEWORK_SNIPPETS } from '../lib/data/libraryGuideData';

/**
 * The guide page presents framework snippets as copy-paste code that
 * works with only `atomsystem/css/atom-ui.css` imported (init's default
 * mode has no Tailwind). Every class those snippets name must exist in
 * the shipped CSS — Tailwind utilities (flex, p-6, text-(--text-muted))
 * and invented names (atom-caption, atom-modal-backdrop) paste in
 * unstyled with no error telling the user why.
 */
describe('guide code snippets', () => {
  const css = fs.readFileSync(path.join(process.cwd(), 'css/atom-ui.css'), 'utf-8');
  const defined = new Set([...css.matchAll(/\.([a-zA-Z][\w-]*)/g)].map((m) => m[1]));

  function missingClasses(snippet: string): string[] {
    const missing: string[] = [];
    for (const m of snippet.matchAll(/class(?:Name)?="([^"]*)"/g)) {
      for (const cls of m[1].split(/\s+/).filter(Boolean)) {
        if (!defined.has(cls)) missing.push(cls);
      }
    }
    return missing;
  }

  it('every framework snippet class is defined in css/atom-ui.css', () => {
    const missing: string[] = [];
    for (const snippet of FRAMEWORK_SNIPPETS) {
      for (const cls of missingClasses(snippet.code)) {
        missing.push(`${snippet.id}: ${cls}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it('every AI pipeline output snippet class is defined in css/atom-ui.css', () => {
    const missing: string[] = [];
    for (const step of AI_REFERENCE_PIPELINE.steps) {
      for (const cls of missingClasses(step.outputCode)) {
        missing.push(`${step.step}: ${cls}`);
      }
    }
    expect(missing).toEqual([]);
  });
});
