import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  loadProjectRegistry,
  saveProjectRegistry,
  submitComponentSpec,
} from '../lib/services/studioRegistryServer';
import { runCli } from './helpers/runCli';

const cli = path.join(process.cwd(), 'src', 'cli.ts');
const run = (args: string[], cwd: string) =>
  runCli([cli, ...args], { cwd, encoding: 'utf-8', timeout: 20000 });

const dirs: string[] = [];
const tmp = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-registry-shape-'));
  dirs.push(dir);
  return dir;
};
afterEach(() => {
  while (dirs.length) fs.rmSync(dirs.pop()!, { recursive: true, force: true });
});

// saveProjectRegistry is the central writer behind sync, submit,
// analyze --import, studio save, and init, but it never checked the
// shape of its destinations: with css/atom-ui.css as a directory it
// wrote tokens/tokens.json and css/tokens.css first, then died with a
// raw EISDIR stack, leaving a half-saved project. submit scaffolded
// the component file before hitting the same wall. Every destination
// (SSOT, both CSS files, manifest, existing AI guides) is now checked
// before the first write.
describe('registry save destination shape', () => {
  it('refuses when css/atom-ui.css is a directory, writing nothing', () => {
    const dir = tmp();
    fs.mkdirSync(path.join(dir, 'css', 'atom-ui.css'), { recursive: true });
    const { registry } = loadProjectRegistry(dir);
    expect(() => saveProjectRegistry(dir, registry)).toThrow(/atom-ui\.css/);
    expect(fs.existsSync(path.join(dir, 'tokens', 'tokens.json'))).toBe(false);
    expect(fs.existsSync(path.join(dir, 'css', 'tokens.css'))).toBe(false);
    expect(fs.existsSync(path.join(dir, 'atom.manifest.json'))).toBe(false);
  });

  it('refuses when atom.manifest.json is a directory instead of writing SSOT/CSS first', () => {
    const dir = tmp();
    fs.mkdirSync(path.join(dir, 'atom.manifest.json'));
    const { registry } = loadProjectRegistry(dir);
    expect(() => saveProjectRegistry(dir, registry)).toThrow(/atom\.manifest\.json/);
    expect(fs.existsSync(path.join(dir, 'tokens', 'tokens.json'))).toBe(false);
    expect(fs.existsSync(path.join(dir, 'css', 'atom-ui.css'))).toBe(false);
  });

  it('refuses when tokens is a regular file', () => {
    const dir = tmp();
    fs.writeFileSync(path.join(dir, 'tokens'), 'not a directory\n');
    const { registry } = loadProjectRegistry(dir);
    expect(() => saveProjectRegistry(dir, registry)).toThrow(/tokens/);
    expect(fs.readFileSync(path.join(dir, 'tokens'), 'utf-8')).toBe('not a directory\n');
    expect(fs.existsSync(path.join(dir, 'css'))).toBe(false);
  });

  it('submit refuses before scaffolding when a save destination is blocked', () => {
    const dir = tmp();
    fs.mkdirSync(path.join(dir, 'css', 'atom-ui.css'), { recursive: true });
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
    expect((result.errors || []).join(' ')).toContain('atom-ui.css');
    expect(fs.existsSync(path.join(dir, 'components', 'ui', 'RatingChip.tsx'))).toBe(false);
    expect(fs.existsSync(path.join(dir, 'tokens', 'tokens.json'))).toBe(false);
  });

  it('submit refuses when the component destination itself is a directory', () => {
    const dir = tmp();
    fs.mkdirSync(path.join(dir, 'components', 'ui', 'RatingChip.tsx'), { recursive: true });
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
    expect((result.errors || []).join(' ')).toContain('RatingChip.tsx');
    expect(fs.existsSync(path.join(dir, 'tokens', 'tokens.json'))).toBe(false);
  });

  it('CLI sync exits 2 naming the blocked path, without a raw stack', () => {
    const dir = tmp();
    fs.mkdirSync(path.join(dir, 'css', 'atom-ui.css'), { recursive: true });
    const r = run(['sync'], dir);
    expect(r.status, r.stdout + r.stderr).toBe(2);
    expect(r.stdout + r.stderr).toContain('atom-ui.css');
    expect(r.stdout + r.stderr).not.toContain('EISDIR');
    expect(fs.existsSync(path.join(dir, 'tokens', 'tokens.json'))).toBe(false);
  });
});
