import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { runDoctorChecks } from '../lib/services/doctor';
import { ensureLocalCssLinked } from '../src/cssLinker';

const REPO = path.resolve(__dirname, '..');

/** Project with SSOT + css/atom-ui.css present and one global CSS file. */
function project(globalCss: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-csslink-'));
  fs.mkdirSync(path.join(dir, 'app'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'css'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  fs.copyFileSync(path.join(REPO, 'tokens', 'tokens.json'), path.join(dir, 'tokens', 'tokens.json'));
  fs.copyFileSync(path.join(REPO, 'css', 'atom-ui.css'), path.join(dir, 'css', 'atom-ui.css'));
  fs.writeFileSync(path.join(dir, 'app', 'globals.css'), globalCss);
  return dir;
}

function globals(dir: string): string {
  return fs.readFileSync(path.join(dir, 'app', 'globals.css'), 'utf-8');
}

describe('atom-ui.css link detection', () => {
  it('a commented-out import is not a link: doctor fails and the linker inserts a real one', () => {
    const dir = project('/* @import "../css/atom-ui.css"; (removed) */\nbody { margin: 0; }\n');
    const check = runDoctorChecks(dir).find((c) => c.id === 'tokens-css');
    expect(check?.status).toBe('fail');
    expect(check?.detail).toContain('import 없음');

    const result = ensureLocalCssLinked(dir);
    expect(result.updatedFiles).toEqual(['app/globals.css']);
    expect(result.alreadyLinkedFiles).toEqual([]);
    // The comment is preserved and a real import now exists outside it.
    expect(globals(dir)).toContain('/* @import "../css/atom-ui.css"; (removed) */');
    expect(globals(dir).replace(/\/\*[\s\S]*?\*\//g, '')).toContain('@import "../css/atom-ui.css";');
  });

  it('a mention in a comment and a wrong-path import are not links', () => {
    const dir = project('/* atom-ui.css goes here */\n@import "./atom-ui.css";\nbody { margin: 0; }\n');
    const result = ensureLocalCssLinked(dir);
    expect(result.updatedFiles).toEqual(['app/globals.css']);
    expect(globals(dir)).toContain('@import "../css/atom-ui.css";');
  });

  it('real imports in url() form and with redundant segments count as linked', () => {
    for (const css of [
      "@import url('../css/atom-ui.css');\nbody { margin: 0; }\n",
      '@import "../css/./atom-ui.css";\nbody { margin: 0; }\n',
      '@import "../app/../css/atom-ui.css";\nbody { margin: 0; }\n',
    ]) {
      const dir = project(css);
      const result = ensureLocalCssLinked(dir);
      expect(result.alreadyLinkedFiles).toEqual(['app/globals.css']);
      expect(result.updatedFiles).toEqual([]);
      expect(globals(dir)).toBe(css);
      const check = runDoctorChecks(dir).find((c) => c.id === 'tokens-css');
      expect(check?.status).toBe('pass');
    }
  });

  it('a commented tailwind import does not bury the inserted import in the comment', () => {
    const dir = project('/* @import "tailwindcss"; */\nbody { margin: 0; }\n');
    const result = ensureLocalCssLinked(dir);
    expect(result.updatedFiles).toEqual(['app/globals.css']);
    expect(globals(dir).replace(/\/\*[\s\S]*?\*\//g, '')).toContain('@import "../css/atom-ui.css";');
  });

  it('an import after a style rule is invalid CSS, not a link: doctor fails and the linker inserts at the top', () => {
    const dir = project('body { margin: 0; }\n@import "../css/atom-ui.css";\n');
    const check = runDoctorChecks(dir).find((c) => c.id === 'tokens-css');
    expect(check?.status).toBe('fail');
    expect(check?.detail).toContain('import 없음');

    const result = ensureLocalCssLinked(dir);
    expect(result.updatedFiles).toEqual(['app/globals.css']);
    expect(result.alreadyLinkedFiles).toEqual([]);
    // The valid import lands before the first style rule.
    expect(globals(dir).startsWith('@import "../css/atom-ui.css";\nbody')).toBe(true);
    const after = runDoctorChecks(dir).find((c) => c.id === 'tokens-css');
    expect(after?.status).toBe('pass');
  });

  it('imports after @charset, an empty @layer statement, and other imports stay valid links', () => {
    const css = '@charset "utf-8";\n@layer base;\n@import "tailwindcss";\n@import "../css/atom-ui.css";\nbody { margin: 0; }\n';
    const dir = project(css);
    const result = ensureLocalCssLinked(dir);
    expect(result.alreadyLinkedFiles).toEqual(['app/globals.css']);
    expect(globals(dir)).toBe(css);
    const check = runDoctorChecks(dir).find((c) => c.id === 'tokens-css');
    expect(check?.status).toBe('pass');
  });

  it('a misplaced tailwind import does not pull the inserted import below the first rule', () => {
    const dir = project('body { margin: 0; }\n@import "tailwindcss";\n');
    const result = ensureLocalCssLinked(dir);
    expect(result.updatedFiles).toEqual(['app/globals.css']);
    expect(globals(dir).startsWith('@import "../css/atom-ui.css";\nbody')).toBe(true);
  });

  it('a misplaced package import is not upgraded in place; a valid local import is added', () => {
    const dir = project('body { margin: 0; }\n@import "atomsystem/css/atom-ui.css";\n');
    const result = ensureLocalCssLinked(dir);
    expect(result.updatedFiles).toEqual(['app/globals.css']);
    expect(globals(dir).startsWith('@import "../css/atom-ui.css";\nbody')).toBe(true);
  });

  it('a commented package import is not upgraded in place; a real local import is added', () => {
    const dir = project('/* @import "atomsystem/css/atom-ui.css"; */\nbody { margin: 0; }\n');
    const result = ensureLocalCssLinked(dir);
    expect(result.updatedFiles).toEqual(['app/globals.css']);
    expect(globals(dir)).toContain('/* @import "atomsystem/css/atom-ui.css"; */');
    expect(globals(dir).replace(/\/\*[\s\S]*?\*\//g, '')).toContain('@import "../css/atom-ui.css";');
  });
});
