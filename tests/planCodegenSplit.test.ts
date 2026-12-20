import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import {
  PLAN_CODE_FORMATS,
  atAliasStatus,
  missingInstalledComponents,
  planToCode,
  planToHtmlCode,
  planToReactCode,
  planToVueCode,
} from '../lib/services/planCodegen';

// 1219 Task 5: lib/services/planCodegen.ts is a facade; the React, HTML/Vue,
// alias, and shared emitters live in lib/services/planCodegen/*, each
// <=500 lines, with the public API unchanged.
describe('planCodegen module split (1219 Task 5)', () => {
  const root = process.cwd();
  const lineCount = (rel: string) =>
    fs.readFileSync(path.join(root, rel), 'utf8').split('\n').length;

  it('keeps the facade and every emitter module at or under 500 lines', () => {
    for (const rel of [
      'lib/services/planCodegen.ts',
      'lib/services/planCodegen/shared.ts',
      'lib/services/planCodegen/react.ts',
      'lib/services/planCodegen/reactSupport.ts',
      'lib/services/planCodegen/alias.ts',
      'lib/services/planCodegen/html.ts',
      'lib/services/planCodegen/htmlShared.ts',
      'lib/services/planCodegen/htmlForm.ts',
      'lib/services/planCodegen/htmlDisplay.ts',
      'lib/services/planCodegen/htmlStructured.ts',
    ]) {
      expect(lineCount(rel), rel).toBeLessThanOrEqual(500);
    }
  });

  it('keeps the public API surface intact', () => {
    expect(PLAN_CODE_FORMATS).toEqual(['react', 'html', 'vue']);
    for (const fn of [
      planToCode,
      planToReactCode,
      planToHtmlCode,
      planToVueCode,
      atAliasStatus,
      missingInstalledComponents,
    ]) {
      expect(typeof fn).toBe('function');
    }
  });
});
