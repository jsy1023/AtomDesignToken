import { describe, expect, it } from 'vitest';
import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { GALLERY_COMPONENTS } from '../lib/data/components';

/**
 * The homepage component gallery shows a copy-paste React snippet per
 * component. Those snippets must compile against the real components:
 * lowercase import paths (@/components/ui/button) fail on case-sensitive
 * file systems, and invented exports/props (Dialog, SheetContent,
 * dismissible, pulse, ...) leave the user stuck at their first paste.
 */
describe('gallery react snippets', () => {
  it('every snippet typechecks against the real components', () => {
    expect(GALLERY_COMPONENTS.length).toBeGreaterThanOrEqual(30);
    const dir = path.join(process.cwd(), '.tmp-gallery-snippets');
    fs.mkdirSync(dir, { recursive: true });
    try {
      for (const c of GALLERY_COMPONENTS) {
        fs.writeFileSync(path.join(dir, `${c.id}.tsx`), `${c.reactSnippet}\n`);
      }
      fs.writeFileSync(
        path.join(dir, 'tsconfig.json'),
        JSON.stringify({
          extends: '../tsconfig.json',
          include: ['./*.tsx'],
          exclude: [],
          compilerOptions: {
            paths: {
              '@/*': ['../*'],
              'atomsystem/components/*': ['../components/ui/*'],
            },
          },
        }),
      );
      execFileSync(
        path.join(process.cwd(), 'node_modules', '.bin', 'tsc'),
        ['--noEmit', '-p', path.join(dir, 'tsconfig.json')],
        { encoding: 'utf-8' },
      );
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }, 120_000);
});
