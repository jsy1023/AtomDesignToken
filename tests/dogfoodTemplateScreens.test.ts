import { describe, expect, it } from 'vitest';
import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';

/**
 * Dogfood round 3: every template-gallery screen generated via
 * `plan --code` must compile against the real components, and must not
 * mount with a Sheet already open covering the screen.
 */
describe('dogfood template screens', () => {
  it('generated screens for all templates compile; sheet starts closed', () => {
    const dir = path.join(process.cwd(), '.tmp-dogfood-screens');
    fs.mkdirSync(dir, { recursive: true });
    try {
      const templates = fs
        .readdirSync(path.join(process.cwd(), 'templates'))
        .filter((f) => f.endsWith('.template.json'));
      expect(templates.length).toBeGreaterThanOrEqual(3);
      for (const t of templates) {
        const code = execFileSync(
          'npx',
          ['tsx', 'src/cli.ts', 'plan', '--code', path.join('templates', t)],
          { encoding: 'utf-8' },
        );
        expect(code).not.toContain(' isOpen ');
        expect(code).not.toMatch(/#[0-9a-fA-F]{6}/);
        fs.writeFileSync(path.join(dir, t.replace('.template.json', '.tsx')), code);
      }
      fs.writeFileSync(
        path.join(dir, 'tsconfig.json'),
        JSON.stringify({ extends: '../tsconfig.json', include: ['./*.tsx'], exclude: [] }),
      );
      execFileSync('npx', ['tsc', '--noEmit', '-p', path.join(dir, 'tsconfig.json')], {
        encoding: 'utf-8',
      });
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }, 120_000);
});
