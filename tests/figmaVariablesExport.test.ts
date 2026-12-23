import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { exportFigmaVariables, resolveTokenValue } from '../lib/services/figmaVariablesExport';
import type { AtomManifest } from '../lib/services/atomManifest';
import { runCli } from './helpers/runCli';

const REPO = path.resolve(__dirname, '..');
const ssot = JSON.parse(fs.readFileSync(path.join(REPO, 'tokens', 'tokens.json'), 'utf-8'));
const manifest = JSON.parse(fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8')) as AtomManifest;

describe('figma variables DTCG export', () => {
  it('exports exactly the manifest token ids with resolved values', () => {
    const result = exportFigmaVariables(ssot);
    expect(result.exported).toEqual([...manifest.tokens.ids].sort());
    const primary = result.tokens['--atom-color-primary'];
    expect(primary.$type).toBe('color');
    expect(primary.$value).toMatch(/^#[0-9a-f]{6}$/i);
    expect(primary.$extensions['com.figma'].variableName).toBe('atom/color/primary');
    expect(primary.$extensions['com.atomsystem'].sourcePath).toBe(`theme.presets.${ssot.theme.activeThemeId}.tokens.primary`);
    // Composite typography references resolve recursively.
    const display = result.tokens['--atom-font-display'];
    expect((display.$value as Record<string, unknown>).fontSize).toMatch(/px$/);
    // No unresolved references anywhere.
    expect(JSON.stringify(result.tokens)).not.toContain('{palette.');
    expect(JSON.stringify(result.tokens)).not.toContain('{theme.');
  });


  it('exports the active theme preset values, not the base semantic colors', () => {
    // theme --set=dark-cyber recompiles CSS with the preset overlaid on
    // :root, but the Figma export read only theme.semantic, so a designer
    // importing variables after applying a dark brand theme silently got
    // the light base palette (white bg, blue.600 primary) in Figma.
    const dark = JSON.parse(JSON.stringify(ssot));
    dark.theme.activeThemeId = 'dark-cyber';
    const result = exportFigmaVariables(dark);
    const palette = (path: string) =>
      path.split('.').reduce((node: any, key: string) => node[key], dark.palette.color).$value;
    expect(result.tokens['--atom-color-primary'].$value).toBe(palette('blue.400'));
    expect(result.tokens['--atom-bg-primary'].$value).toBe(palette('gray.900'));
    expect(result.tokens['--atom-text-primary'].$value).toBe(palette('gray.50'));
    // Light primary fill needs dark on-primary text, as compiled CSS emits.
    expect(result.tokens['--atom-text-on-primary'].$value).toBe(palette('gray.900'));
    expect(result.tokens['--atom-color-primary'].$extensions['com.atomsystem'].sourcePath)
      .toBe('theme.presets.dark-cyber.tokens.primary');
    expect(result.exported).toEqual([...manifest.tokens.ids].sort());
  });

  it('is deterministic and survives reference cycles', () => {
    expect(exportFigmaVariables(ssot)).toEqual(exportFigmaVariables(ssot));
    const cyclic = { a: { $value: '{b}', $type: 'color', variable: '--a' }, b: { $value: '{a}', $type: 'color', variable: '--b' } };
    expect(resolveTokenValue('{a}', cyclic)).toBe('{a}');
    expect(exportFigmaVariables(cyclic).exported).toEqual(['--a', '--b']);
  });

  it('CLI tokens --export-figma writes DTCG JSON', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-figma-vars-'));
    const out = path.join(dir, 'variables.json');
    const r = runCli(['src/cli.ts', 'tokens', '--export-figma', `--out=${out}`], {
      cwd: REPO,
      encoding: 'utf-8',
      timeout: 60_000,
    });
    expect(r.status).toBe(0);
    const written = JSON.parse(fs.readFileSync(out, 'utf-8'));
    expect(written.exported).toHaveLength(manifest.tokens.ids.length);
    expect(written.$schema).toContain('design-tokens');
  });

  it('CLI tokens --export-figma --json prints the DTCG object on stdout', () => {
    const r = runCli(['src/cli.ts', 'tokens', '--export-figma', '--json'], {
      cwd: REPO,
      encoding: 'utf-8',
      timeout: 60_000,
    });
    expect(r.status).toBe(0);
    const printed = JSON.parse(r.stdout);
    expect(printed.exported).toHaveLength(manifest.tokens.ids.length);
    expect(printed.$schema).toContain('design-tokens');
  });

  it('CLI tokens --export-figma --out=<file> --json reports one JSON object', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-figma-vars-json-'));
    const out = path.join(dir, 'variables.json');
    const r = runCli(['src/cli.ts', 'tokens', '--export-figma', `--out=${out}`, '--json'], {
      cwd: REPO,
      encoding: 'utf-8',
      timeout: 60_000,
    });
    expect(r.status).toBe(0);
    const report = JSON.parse(r.stdout);
    expect(report.ok).toBe(true);
    expect(report.out).toBe(out);
    expect(report.count).toBe(manifest.tokens.ids.length);
    expect(report.exported).toHaveLength(manifest.tokens.ids.length);
    expect(typeof report.skipped).toBe('number');
    expect(r.stderr).toContain('Figma variables');
    expect(JSON.parse(fs.readFileSync(out, 'utf-8')).exported).toHaveLength(manifest.tokens.ids.length);
  });

  it('CLI tokens --export-figma --out=- --json is a stdout conflict', () => {
    const r = runCli(['src/cli.ts', 'tokens', '--export-figma', '--out=-', '--json'], {
      cwd: REPO,
      encoding: 'utf-8',
      timeout: 60_000,
    });
    expect(r.status).toBe(2);
    expect(JSON.parse(r.stdout).ok).toBe(false);
  });
});
