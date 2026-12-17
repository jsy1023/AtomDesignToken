import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const CLI = path.join(process.cwd(), 'node_modules/.bin/tsx');
const ENTRY = path.join(process.cwd(), 'src/cli.ts');

function runInit(flag: string) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-init-'));
  const out = execFileSync(CLI, [ENTRY, 'init', '--no-browser', flag], { cwd: dir, encoding: 'utf-8' });
  const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'atom.manifest.json'), 'utf-8'));
  return { dir, out, manifest };
}

describe('init tailwind choice', () => {
  it('--no-tailwind records styling.tailwind=false and skips Tailwind guidance', () => {
    const { out, manifest } = runInit('--no-tailwind');
    expect(manifest.styling.tailwind).toBe(false);
    expect(out).toContain('No-Tailwind mode');
    expect(out).not.toContain('install tailwindcss');
  });

  it('--tailwind records styling.tailwind=true with setup guidance', () => {
    const { out, manifest } = runInit('--tailwind');
    expect(manifest.styling.tailwind).toBe(true);
    expect(out).toContain('install tailwindcss');
    // Packaged blocks are atom CSS only; init must not claim they need
    // Tailwind (that sent block users through an unnecessary install).
    expect(out).toContain('blocks render with atom CSS only');
    expect(out).not.toContain('blocks still use Tailwind');
  });

  it('default init needs no Tailwind: components are atom CSS only', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-init-default-'));
    const out = execFileSync(CLI, [ENTRY, 'init', '--no-browser', '--preset=minimal'], { cwd: dir, encoding: 'utf-8' });
    const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'atom.manifest.json'), 'utf-8'));
    expect(manifest.styling.tailwind).toBe(false);
    expect(out).toContain('No-Tailwind mode');
    expect(out).not.toContain('install tailwindcss');
  });

  it('re-init without a flag keeps the recorded Tailwind choice', () => {
    const { dir } = runInit('--tailwind');
    const out = execFileSync(CLI, [ENTRY, 'init', '--no-browser', '--preset=minimal'], { cwd: dir, encoding: 'utf-8' });
    const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'atom.manifest.json'), 'utf-8'));
    expect(manifest.styling.tailwind).toBe(true);
    expect(out).toContain('blocks render with atom CSS only');
    expect(out).not.toContain('blocks still use Tailwind');
  });

  it('add respects no-tailwind mode for migrated components', () => {
    const { dir } = runInit('--no-tailwind');
    const out = execFileSync(CLI, [ENTRY, 'add', 'button'], { cwd: dir, encoding: 'utf-8' });
    expect(out).toContain('atom CSS only');
    const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'atom.manifest.json'), 'utf-8'));
    expect(manifest.styling.tailwind).toBe(false);
  });
});
