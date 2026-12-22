import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import {
  findMalformedSsotFiles,
  loadProjectRegistry,
  saveProjectRegistry,
} from '../lib/services/studioRegistryServer';
import { runCli } from './helpers/runCli';

const cli = path.join(process.cwd(), 'src', 'cli.ts');
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'atom-malformed-legacy-'));

// Pattern audit (2026-12-21): findMalformedSsotFiles shape-checks
// tokens/tokens.json (valid JSON that is not a unified document counts as
// malformed) but only JSON-parsed the legacy tokens/studio.registry.json.
// A shape-wrong legacy registry (`[]`, `{"components":"x"}`) loaded as the
// baseline registry, so `atomsystem sync` exited 0 and wrote a default
// tokens/tokens.json while the user's legacy components/theme were
// silently dropped. The legacy file must get the same shape check while
// no valid SSOT exists; partial-but-well-typed legacy files still load.
describe('shape-wrong legacy registry is malformed for writes', () => {
  it.each([
    ['array root', '[]'],
    ['string root', '"my-registry"'],
    ['components not an array', JSON.stringify({ components: 'button' })],
    ['component entries not objects', JSON.stringify({ components: [42] })],
    ['statusTokens not an array', JSON.stringify({ statusTokens: { id: 'x' } })],
    ['paletteVariables entries not objects', JSON.stringify({ paletteVariables: ['--atom-x'] })],
    ['activeThemeId not a string', JSON.stringify({ activeThemeId: 42 })],
  ])('%s blocks save and sync without writing defaults', (_label, content) => {
    const dir = tmp();
    fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
    const legacyPath = path.join(dir, 'tokens', 'studio.registry.json');
    fs.writeFileSync(legacyPath, content);

    expect(findMalformedSsotFiles(dir)).toEqual(['tokens/studio.registry.json']);
    const { registry } = loadProjectRegistry(dir);
    expect(() => saveProjectRegistry(dir, registry)).toThrow(/tokens\/studio\.registry\.json/);
    expect(fs.readFileSync(legacyPath, 'utf-8')).toBe(content);
    expect(fs.existsSync(path.join(dir, 'tokens', 'tokens.json'))).toBe(false);

    const r = runCli([cli, 'sync'], { cwd: dir, encoding: 'utf-8', timeout: 20000 });
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('tokens/studio.registry.json');
    expect(fs.existsSync(path.join(dir, 'tokens', 'tokens.json'))).toBe(false);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('partial but well-typed legacy registry still loads and saves', () => {
    const dir = tmp();
    fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
    fs.writeFileSync(
      path.join(dir, 'tokens', 'studio.registry.json'),
      JSON.stringify({ activeThemeId: 'ocean-blue', components: [] }),
    );
    expect(findMalformedSsotFiles(dir)).toEqual([]);
    const { registry } = loadProjectRegistry(dir);
    expect(() => saveProjectRegistry(dir, registry)).not.toThrow();
    expect(fs.existsSync(path.join(dir, 'tokens', 'tokens.json'))).toBe(true);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('shape-wrong legacy registry is ignored once a valid SSOT exists', () => {
    const dir = tmp();
    fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'tokens', 'studio.registry.json'), '[]');
    fs.copyFileSync(
      path.join(process.cwd(), 'tokens', 'tokens.json'),
      path.join(dir, 'tokens', 'tokens.json'),
    );
    expect(findMalformedSsotFiles(dir)).toEqual([]);
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
