import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  buildAtomManifest,
  checkManifestDrift,
  clearManifestCaches,
  writeAtomManifest,
} from '../lib/services/atomManifest';
import { loadProjectRegistry } from '../lib/services/studioRegistryServer';

const tempDirs: string[] = [];

function createProject(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-manifest-crossos-'));
  tempDirs.push(dir);
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'css'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'components', 'ui'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'templates'), { recursive: true });
  fs.copyFileSync(
    path.resolve(process.cwd(), 'tokens', 'tokens.json'),
    path.join(dir, 'tokens', 'tokens.json')
  );
  fs.writeFileSync(path.join(dir, 'css', 'atom-ui.css'), ':root {\n  --bg-primary: #ffffff;\n}\n');
  fs.writeFileSync(path.join(dir, 'css', 'tokens.css'), ':root {\n  --atom-space-4: 16px;\n}\n');
  fs.copyFileSync(
    path.resolve(process.cwd(), 'components', 'ui', 'Button.tsx'),
    path.join(dir, 'components', 'ui', 'Button.tsx')
  );
  fs.copyFileSync(
    path.resolve(process.cwd(), 'templates', 'dashboard.template.json'),
    path.join(dir, 'templates', 'dashboard.template.json')
  );
  fs.writeFileSync(
    path.join(dir, 'package.json'),
    JSON.stringify({ name: 'cross-os-project', version: '1.2.3' }),
    'utf-8'
  );
  return dir;
}

function toCrlf(absPath: string): void {
  const lf = fs.readFileSync(absPath, 'utf-8').replace(/\r\n/g, '\n');
  fs.writeFileSync(absPath, lf.replace(/\n/g, '\r\n'), 'utf-8');
}

afterEach(() => {
  clearManifestCaches();
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('manifest cross-OS hashing (Sprint 1-3)', () => {
  it('CRLF checkout of tracked text files produces identical hashes and no drift', () => {
    const proj = createProject();
    const { registry } = loadProjectRegistry(proj);
    const { manifest: lfManifest } = writeAtomManifest(proj, registry);
    expect(checkManifestDrift(proj, registry).ok).toBe(true);

    // Simulate a Windows checkout/editor rewriting every tracked file as CRLF.
    for (const relPath of Object.keys(lfManifest.hashes)) {
      toCrlf(path.join(proj, relPath));
    }
    clearManifestCaches();

    const { manifest: crlfManifest } = buildAtomManifest(proj, registry);
    expect(crlfManifest.hashes).toEqual(lfManifest.hashes);
    expect(crlfManifest.contentHash).toBe(lfManifest.contentHash);
    const button = crlfManifest.components.find((c) => c.id === 'button');
    expect(button?.sourceHash).toBe(
      lfManifest.components.find((c) => c.id === 'button')?.sourceHash
    );
    expect(crlfManifest.templates[0].hash).toBe(lfManifest.templates[0].hash);
    expect(checkManifestDrift(proj, registry).ok).toBe(true);
  });

  it('a real content edit still changes the hash (normalization is not lossy)', () => {
    const proj = createProject();
    const { registry } = loadProjectRegistry(proj);
    const { manifest: before } = writeAtomManifest(proj, registry);
    const cssPath = path.join(proj, 'css', 'atom-ui.css');
    fs.writeFileSync(cssPath, ':root {\r\n  --bg-primary: #000000;\r\n}\r\n', 'utf-8');
    clearManifestCaches();
    const { manifest: after } = buildAtomManifest(proj, registry);
    expect(after.hashes['css/atom-ui.css']).not.toBe(before.hashes['css/atom-ui.css']);
    expect(checkManifestDrift(proj, registry).changedPaths).toContain('css/atom-ui.css');
  });

  it('Windows backslash sourceFile becomes a POSIX sourcePath and hash key', () => {
    const proj = createProject();
    const { registry } = loadProjectRegistry(proj);
    const button = registry.components.find((c) => c.id === 'button');
    expect(button).toBeTruthy();
    button!.sourceFile = 'components\\ui\\Button.tsx';

    const { manifest } = buildAtomManifest(proj, registry);
    const entry = manifest.components.find((c) => c.id === 'button');
    expect(entry?.sourcePath).toBe('components/ui/Button.tsx');
    expect(entry?.installed).toBe(true);
    expect(entry?.sourceHash).toBeTruthy();
    expect(entry?.figma.componentSetName).toBe('Button');
    expect(Object.keys(manifest.hashes)).toContain('components/ui/Button.tsx');
    expect(Object.keys(manifest.hashes).some((key) => key.includes('\\'))).toBe(false);
  });
});
