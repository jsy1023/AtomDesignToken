import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { scanAndRefactorDirectory } from '../src/refactorEngine';
import { scanSlopTargets } from '../lib/services/slopScan';

// Pattern audit (2026-12-31): analyze scans 16 source extensions, but
// the refactor gate scanned only 6 and the slop gate 8. A hardcoded
// hex in a .scss/.less/.vue/.svelte/.astro/.mts screen passed
// `refactor --check` (and the CI guard built on it) as clean, so the
// gate reported success over files it never opened.
const tempDirs: string[] = [];

function fixture(files: Record<string, string>): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-scan-ext-'));
  tempDirs.push(dir);
  for (const [rel, content] of Object.entries(files)) {
    const full = path.join(dir, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content, 'utf-8');
  }
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    fs.rmSync(tempDirs.pop()!, { recursive: true, force: true });
  }
});

const HEX = '#3182f6';

describe('refactor scan extensions', () => {
  it('scans stylesheet, SFC, and module-variant sources like analyze does', () => {
    const dir = fixture({
      'src/card.scss': `.card { color: ${HEX}; }\n`,
      'src/card.sass': `.card\n  color: ${HEX}\n`,
      'src/card.less': `@brand: ${HEX};\n.card { color: @brand; }\n`,
      'src/Card.vue': `<template><div class="card">x</div></template>\n<style>.card { color: ${HEX}; }</style>\n`,
      'src/Card.svelte': `<div class="card">x</div>\n<style>.card { color: ${HEX}; }</style>\n`,
      'src/Card.astro': `---\n---\n<div class="card">x</div>\n<style>.card { color: ${HEX}; }</style>\n`,
      'src/theme.mts': `export const cls = "text-[${HEX}]";\n`,
      'src/theme.cts': `export const cls = "text-[${HEX}]";\n`,
      'src/theme.mjs': `export const cls = "text-[${HEX}]";\n`,
      'src/theme.cjs': `module.exports = "text-[${HEX}]";\n`,
      'src/Card.TSX': `export const cls = "text-[${HEX}]";\n`,
    });

    const report = scanAndRefactorDirectory(dir, { fix: false });

    expect(report.scannedFiles).toBe(11);
    expect(report.totalMatches).toBeGreaterThanOrEqual(11);
  });

  it('rewrites a hardcoded hex in scss and vue sources on --fix', () => {
    const dir = fixture({
      'src/card.scss': `.card { color: ${HEX}; }\n`,
      'src/Card.vue': `<template><div>x</div></template>\n<style>.card { color: ${HEX}; }</style>\n`,
    });

    const report = scanAndRefactorDirectory(dir, { fix: true });

    expect(report.fixedFiles).toBe(2);
    expect(fs.readFileSync(path.join(dir, 'src/card.scss'), 'utf-8')).toContain('var(--accent-primary)');
    expect(fs.readFileSync(path.join(dir, 'src/Card.vue'), 'utf-8')).toContain('var(--accent-primary)');
  });

  it('flags raw html tags in SFC templates', () => {
    const dir = fixture({
      'src/Card.vue': `<template><button>save</button></template>\n`,
      'src/Card.svelte': `<button>save</button>\n`,
      'src/Card.astro': `---\n---\n<button>save</button>\n`,
    });

    const report = scanAndRefactorDirectory(dir, { fix: false, rawHtmlHints: true });

    expect(report.scannedFiles).toBe(3);
    expect(report.totalMatches).toBeGreaterThanOrEqual(3);
  });
});

describe('slop scan extensions', () => {
  it('scans stylesheet, SFC, and module-variant sources like analyze does', () => {
    const dir = fixture({
      'src/card.scss': `.card { background: linear-gradient(red, blue); }\n`,
      'src/card.less': `.card { background: linear-gradient(red, blue); }\n`,
      'src/Card.svelte': `<div class="bg-gradient-to-r">x</div>\n`,
      'src/Card.astro': `---\n---\n<div class="bg-gradient-to-r">x</div>\n`,
      'src/theme.mts': `export const cls = "bg-gradient-to-r";\n`,
      'src/theme.cjs': `module.exports = "bg-gradient-to-r";\n`,
    });

    const result = scanSlopTargets(dir, ['src']);

    expect(result.scannedFiles).toBe(6);
    expect(result.findings.length).toBeGreaterThan(0);
  });
});
