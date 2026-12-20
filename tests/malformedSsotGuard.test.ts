import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import {
  findMalformedSsotFiles,
  loadProjectRegistry,
  saveProjectRegistry,
  submitComponentSpec,
} from '../lib/services/studioRegistryServer';
import { runCli } from './helpers/runCli';

const cli = path.join(process.cwd(), 'src', 'cli.ts');
const run = (args: string[], cwd: string) =>
  runCli([cli, ...args], { cwd, encoding: 'utf-8', timeout: 20000 });

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'atom-malformed-ssot-'));
const BROKEN = '{"custom": "my-theme",,,BROKEN';

function brokenProject(): { dir: string; tokensPath: string } {
  const dir = tmp();
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  const tokensPath = path.join(dir, 'tokens', 'tokens.json');
  fs.writeFileSync(tokensPath, BROKEN);
  return { dir, tokensPath };
}

// Pattern audit (2026-12-20): loadProjectRegistry falls back to the
// baseline registry when tokens/tokens.json is malformed (merge-conflict
// markers, a truncated edit), and saveProjectRegistry then overwrote the
// broken-but-recoverable file with defaults. `atomsystem sync` in such a
// project exited 0 claiming "Synchronized" while silently destroying the
// user's custom tokens/theme. Writes must refuse until the file is fixed;
// reads keep the baseline fallback so studio/doctor can still report.
describe('malformed SSOT is never overwritten with defaults', () => {
  it('reports the malformed SSOT file and saveProjectRegistry refuses', () => {
    const { dir, tokensPath } = brokenProject();
    expect(findMalformedSsotFiles(dir)).toEqual(['tokens/tokens.json']);
    const { registry } = loadProjectRegistry(dir);
    expect(() => saveProjectRegistry(dir, registry)).toThrow(/tokens\/tokens\.json/);
    expect(fs.readFileSync(tokensPath, 'utf-8')).toBe(BROKEN);
    expect(fs.existsSync(path.join(dir, 'atom.manifest.json'))).toBe(false);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('treats valid JSON that is not a unified tokens document as malformed for writes', () => {
    const dir = tmp();
    fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
    const tokensPath = path.join(dir, 'tokens', 'tokens.json');
    fs.writeFileSync(tokensPath, JSON.stringify({ palette: { color: {} } }));
    expect(findMalformedSsotFiles(dir)).toEqual(['tokens/tokens.json']);
    const { registry } = loadProjectRegistry(dir);
    expect(() => saveProjectRegistry(dir, registry)).toThrow(/tokens\/tokens\.json/);
    expect(JSON.parse(fs.readFileSync(tokensPath, 'utf-8'))).toEqual({ palette: { color: {} } });
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('submit refuses before scaffolding a component file', () => {
    const { dir, tokensPath } = brokenProject();
    const result = submitComponentSpec(dir, {
      id: 'rating-chip',
      name: 'RatingChip',
      category: 'Feedback',
      description: 'chip',
      types: [{ id: 'solid', name: 'Solid', whenToUse: 'rating summary' }],
      variables: [
        {
          id: 'warning',
          name: 'Warning',
          tokenBindings: {
            background: '--atom-color-warning-subtle',
            textColor: '--atom-color-warning',
          },
        },
      ],
    });
    expect(result.success).toBe(false);
    expect((result.errors || []).join(' ')).toContain('tokens/tokens.json');
    expect(fs.existsSync(path.join(dir, 'components', 'ui', 'RatingChip.tsx'))).toBe(false);
    expect(fs.readFileSync(tokensPath, 'utf-8')).toBe(BROKEN);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('CLI sync exits 2 and leaves the broken file untouched', () => {
    const { dir, tokensPath } = brokenProject();
    const r = run(['sync'], dir);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('tokens/tokens.json');
    expect(fs.readFileSync(tokensPath, 'utf-8')).toBe(BROKEN);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('CLI analyze --import exits 2 instead of importing over the broken file', () => {
    const { dir, tokensPath } = brokenProject();
    const r = run(['analyze', '--import'], dir);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('tokens/tokens.json');
    expect(fs.readFileSync(tokensPath, 'utf-8')).toBe(BROKEN);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('a malformed legacy registry blocks writes only when no valid SSOT exists', () => {
    const dir = tmp();
    fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'tokens', 'studio.registry.json'), BROKEN);
    expect(findMalformedSsotFiles(dir)).toEqual(['tokens/studio.registry.json']);
    // Once a valid SSOT exists the legacy file is ignored entirely.
    fs.copyFileSync(
      path.join(process.cwd(), 'tokens', 'tokens.json'),
      path.join(dir, 'tokens', 'tokens.json')
    );
    expect(findMalformedSsotFiles(dir)).toEqual([]);
    const { registry } = loadProjectRegistry(dir);
    expect(() => saveProjectRegistry(dir, registry)).not.toThrow();
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('absent or empty SSOT still bootstraps (sync in a fresh project)', () => {
    const dir = tmp();
    expect(findMalformedSsotFiles(dir)).toEqual([]);
    const r = run(['sync'], dir);
    expect(r.status, r.stderr).toBe(0);
    expect(fs.existsSync(path.join(dir, 'tokens', 'tokens.json'))).toBe(true);
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
