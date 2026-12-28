import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  loadProjectRegistry,
  saveProjectRegistry,
} from '../lib/services/studioRegistryServer';
import { applyGatewayTheme } from '../src/studioGateway';

const dirs: string[] = [];
const tmp = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-studio-symlink-'));
  dirs.push(dir);
  return dir;
};
afterEach(() => {
  while (dirs.length) fs.rmSync(dirs.pop()!, { recursive: true, force: true });
});

// The gateway/MCP write paths refuse destinations that resolve through
// a symlink to outside the project, but the main studio save/sync path
// only checked destination shape: a cloned project with
// AGENTS.md -> ~/notes/AGENTS.md (or tokens/tokens.json linked out)
// had the outside file overwritten behind a success response, with
// filesWritten naming only the project-relative path.
describe('studio save symlink confinement', () => {
  it('confined save refuses an AI guide symlinked outside, writing nothing', () => {
    const dir = tmp();
    const outside = tmp();
    const outsideFile = path.join(outside, 'AGENTS.md');
    fs.writeFileSync(outsideFile, 'my notes\n');
    fs.symlinkSync(outsideFile, path.join(dir, 'AGENTS.md'));
    const { registry } = loadProjectRegistry(dir);
    expect(() =>
      saveProjectRegistry(dir, registry, { confineToProject: true })
    ).toThrow(/AGENTS\.md.*outside the project/);
    expect(fs.readFileSync(outsideFile, 'utf-8')).toBe('my notes\n');
    expect(fs.existsSync(path.join(dir, 'tokens', 'tokens.json'))).toBe(false);
  });

  it('confined save refuses tokens.json symlinked outside', () => {
    const dir = tmp();
    const outside = tmp();
    const outsideFile = path.join(outside, 'other.json');
    const { registry } = loadProjectRegistry(dir);
    saveProjectRegistry(dir, registry);
    fs.copyFileSync(path.join(dir, 'tokens', 'tokens.json'), outsideFile);
    fs.rmSync(path.join(dir, 'tokens', 'tokens.json'));
    fs.symlinkSync(outsideFile, path.join(dir, 'tokens', 'tokens.json'));
    const before = fs.readFileSync(outsideFile, 'utf-8');
    expect(() =>
      saveProjectRegistry(dir, registry, { confineToProject: true })
    ).toThrow(/tokens\/tokens\.json.*outside the project/);
    expect(fs.readFileSync(outsideFile, 'utf-8')).toBe(before);
  });

  it('unconfined (CLI) save keeps the shared-symlink policy', () => {
    const dir = tmp();
    const outside = tmp();
    const outsideFile = path.join(outside, 'AGENTS.md');
    fs.writeFileSync(outsideFile, '# shared\n');
    fs.symlinkSync(outsideFile, path.join(dir, 'AGENTS.md'));
    const { registry } = loadProjectRegistry(dir);
    expect(() => saveProjectRegistry(dir, registry)).not.toThrow();
    expect(fs.readFileSync(outsideFile, 'utf-8')).toContain('# shared');
  });

  it('gateway theme refuses tokens.json symlinked outside', () => {
    const dir = tmp();
    const outside = tmp();
    const { registry } = loadProjectRegistry(dir);
    saveProjectRegistry(dir, registry);
    const outsideFile = path.join(outside, 'tokens.json');
    fs.copyFileSync(path.join(dir, 'tokens', 'tokens.json'), outsideFile);
    fs.rmSync(path.join(dir, 'tokens', 'tokens.json'));
    fs.symlinkSync(outsideFile, path.join(dir, 'tokens', 'tokens.json'));
    const before = fs.readFileSync(outsideFile, 'utf-8');
    expect(() => applyGatewayTheme(dir, registry.activeThemeId ?? 'ocean-blue')).toThrow(
      /outside the project/
    );
    expect(fs.readFileSync(outsideFile, 'utf-8')).toBe(before);
  });
});
