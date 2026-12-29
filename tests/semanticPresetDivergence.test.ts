import fs from 'fs';
import http from 'http';
import os from 'os';
import path from 'path';
import type { AddressInfo } from 'net';
import { afterEach, describe, expect, it } from 'vitest';
import { findSemanticPresetDivergence } from '../lib/services/tokenReferenceAudit';
import { loadProjectRegistry, saveProjectRegistry } from '../lib/services/studioRegistryServer';
import { startLocalTokenStudio } from '../src/studioServer';
import { applyThemeById } from '../src/themeFloatingServer';
import { runCli } from './helpers/runCli';

const REPO = path.resolve(__dirname, '..');
const ssot = JSON.parse(fs.readFileSync(path.join(REPO, 'tokens', 'tokens.json'), 'utf-8'));

// Editing theme.semantic.primary in the SSOT (or saving it from the
// studio) used to compile and check clean while the active preset
// block, emitted after the semantic block in :root, silently won —
// the designer's brand color never reached the screen or the Figma
// export, and every gate reported success.
function diverged() {
  const doc = JSON.parse(JSON.stringify(ssot));
  doc.theme.semantic.primary.$value = '#7c3aed';
  return doc;
}

const servers: http.Server[] = [];
afterEach(async () => {
  while (servers.length > 0) {
    const server = servers.pop()!;
    server.closeAllConnections?.();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

async function startStudio(cwd: string): Promise<string> {
  const server = startLocalTokenStudio({ port: 0, cwd });
  servers.push(server);
  await new Promise<void>((resolve) => {
    if (server.listening) resolve();
    else server.once('listening', () => resolve());
  });
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

describe('semantic vs active preset divergence', () => {
  it('the shipped SSOT semantic layer agrees with its active preset', () => {
    expect(findSemanticPresetDivergence(ssot)).toEqual([]);
    const none = JSON.parse(JSON.stringify(ssot));
    delete none.theme.activeThemeId;
    expect(findSemanticPresetDivergence(none)).toEqual([]);
  });

  it('equivalent hex spellings are not divergence', () => {
    const doc = {
      theme: {
        activeThemeId: 'ocean-blue',
        presets: { 'ocean-blue': { tokens: { primary: { $value: '#ffffff' } } } },
        semantic: { primary: { $value: '#FFF' } },
      },
    };
    expect(findSemanticPresetDivergence(doc)).toEqual([]);
    doc.theme.semantic.primary.$value = '#ffffffff';
    expect(findSemanticPresetDivergence(doc)).toEqual([]);
    doc.theme.semantic.primary.$value = '#ffffff80';
    expect(findSemanticPresetDivergence(doc)).toHaveLength(1);
  });

  it('names a semantic edit the active preset would silently override', () => {
    expect(findSemanticPresetDivergence(diverged())).toEqual([
      expect.objectContaining({
        semanticPath: 'theme.semantic.primary',
        presetPath: 'theme.presets.ocean-blue.tokens.primary',
        semanticValue: '#7c3aed',
      }),
    ]);
  });

  it('check --json and build:tokens refuse instead of reporting success', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-divergence-'));
    fs.mkdirSync(path.join(dir, 'tokens'));
    fs.writeFileSync(path.join(dir, 'tokens', 'tokens.json'), JSON.stringify(diverged()));

    const check = runCli(['src/cli.ts', 'check', '--json', `--cwd=${dir}`], { cwd: REPO });
    expect(check.status).toBe(1);
    const report = JSON.parse(check.stdout);
    expect(report.activeTheme.ok).toBe(false);
    expect(report.activeTheme.divergence).toHaveLength(1);

    const build = runCli(['src/cli.ts', 'build:tokens', '--json', `--cwd=${dir}`], { cwd: REPO });
    expect(build.status).not.toBe(0);
    expect(`${build.stdout}\n${build.stderr}`).toContain('theme.semantic.primary');
    expect(fs.existsSync(path.join(dir, 'css', 'atom-ui.css'))).toBe(false);
  });

  it('studio token and registry saves refuse instead of reporting success', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-divergence-studio-'));
    fs.mkdirSync(path.join(dir, 'tokens'));
    fs.mkdirSync(path.join(dir, 'css'));
    const tokensPath = path.join(dir, 'tokens', 'tokens.json');
    fs.writeFileSync(tokensPath, JSON.stringify(ssot, null, 2));
    fs.writeFileSync(path.join(dir, 'css', 'atom-ui.css'), ':root {}\n');
    const before = fs.readFileSync(tokensPath, 'utf-8');
    const base = await startStudio(dir);

    // The studio quick-token editor writes theme.semantic.primary and
    // toasts success; the active preset block then paints over it.
    const tokenRes = await fetch(`${base}/api/tokens`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(diverged()),
    });
    const tokenJson = (await tokenRes.json()) as { success?: boolean; error?: string };
    expect(tokenRes.status).toBe(400);
    expect(tokenJson.success).toBe(false);
    expect(tokenJson.error).toContain('theme.semantic.primary');
    expect(fs.readFileSync(tokensPath, 'utf-8')).toBe(before);

    // A registry save over an already-diverged SSOT must not re-emit
    // the preset value behind a success toast either.
    fs.writeFileSync(tokensPath, JSON.stringify(diverged(), null, 2));
    const divergedBefore = fs.readFileSync(tokensPath, 'utf-8');
    const { registry } = loadProjectRegistry(dir);
    const saveRes = await fetch(`${base}/api/studio/save`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ registry }),
    });
    const saveJson = (await saveRes.json()) as { success?: boolean; error?: string };
    expect(saveRes.status).toBe(400);
    expect(saveJson.success).toBe(false);
    expect(saveJson.error).toContain('theme.semantic.primary');
    expect(fs.readFileSync(tokensPath, 'utf-8')).toBe(divergedBefore);
  });

  it('registry save after a theme switch materializes semantic instead of refusing', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-divergence-switch-'));
    fs.mkdirSync(path.join(dir, 'tokens'));
    fs.mkdirSync(path.join(dir, 'css'));
    fs.writeFileSync(path.join(dir, 'tokens', 'tokens.json'), JSON.stringify(ssot, null, 2));
    fs.writeFileSync(path.join(dir, 'css', 'atom-ui.css'), ':root {}\n');

    // The studio theme manager saves the registry with the newly
    // selected theme; the rendered semantic layer still describes
    // ocean-blue, which is stale state, not a semantic edit.
    const { registry } = loadProjectRegistry(dir);
    registry.activeThemeId = 'warm-orange';
    saveProjectRegistry(dir, registry);

    const doc = JSON.parse(fs.readFileSync(path.join(dir, 'tokens', 'tokens.json'), 'utf-8'));
    expect(doc.theme.activeThemeId).toBe('warm-orange');
    expect(findSemanticPresetDivergence(doc)).toEqual([]);
    expect(doc.theme.semantic.primary.$value).toBe(
      doc.theme.presets['warm-orange'].tokens.primary.$value,
    );
  });

  it('applying a theme materializes semantic and reports overwritten edits', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-divergence-apply-'));
    fs.mkdirSync(path.join(dir, 'tokens'));
    fs.writeFileSync(path.join(dir, 'tokens', 'tokens.json'), JSON.stringify(diverged(), null, 2));

    const applied = applyThemeById(dir, 'warm-orange');
    expect(applied.overwrittenSemantic).toEqual([
      expect.objectContaining({ semanticPath: 'theme.semantic.primary', semanticValue: '#7c3aed' }),
    ]);
    const doc = JSON.parse(fs.readFileSync(path.join(dir, 'tokens', 'tokens.json'), 'utf-8'));
    expect(doc.theme.activeThemeId).toBe('warm-orange');
    // Semantic now matches the applied preset, so no divergence remains
    // and a later semantic edit is the only thing that can create one.
    expect(findSemanticPresetDivergence(doc)).toEqual([]);
    expect(doc.theme.semantic.primary.$value).toBe(
      doc.theme.presets['warm-orange'].tokens.primary.$value,
    );
  });
});
