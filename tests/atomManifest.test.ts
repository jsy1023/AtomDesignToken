import fs from 'fs';
import os from 'os';
import path from 'path';
import type { AddressInfo } from 'net';
import { afterEach, describe, expect, it } from 'vitest';
import {
  buildAtomManifest,
  checkManifestDrift,
  readAtomManifest,
  resolveManifestPaths,
  validateTemplate,
  verifyAtomManifestChecksum,
  writeAtomManifest,
} from '../lib/services/atomManifest';
import { loadProjectRegistry, saveProjectRegistry } from '../lib/services/studioRegistryServer';
import { startLocalTokenStudio } from '../src/studioServer';

const tempDirs: string[] = [];

function createGeneralProject(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-manifest-'));
  tempDirs.push(dir);
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'css'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'components', 'ui'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'templates'), { recursive: true });
  fs.copyFileSync(
    path.resolve(process.cwd(), 'tokens', 'tokens.json'),
    path.join(dir, 'tokens', 'tokens.json')
  );
  fs.writeFileSync(path.join(dir, 'css', 'atom-ui.css'), ':root { --bg-primary: #ffffff; }\n');
  fs.writeFileSync(path.join(dir, 'css', 'tokens.css'), ':root { --atom-space-4: 16px; }\n');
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
    JSON.stringify({ name: 'general-project', version: '1.2.3' }),
    'utf-8'
  );
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('atom.manifest.json contract', () => {
  it('generates a deterministic manifest linking SSOT, components, templates and Figma names', () => {
    const proj = createGeneralProject();
    const { registry } = loadProjectRegistry(proj);

    const first = buildAtomManifest(proj, registry);
    const second = buildAtomManifest(proj, registry);
    expect(first.templateErrors).toEqual([]);
    expect(second.manifest.contentHash).toBe(first.manifest.contentHash);
    expect(JSON.stringify(second.manifest)).toBe(JSON.stringify(first.manifest));

    const manifest = first.manifest;
    expect(manifest.schemaVersion).toBe(1);
    expect(manifest.studio.port).toBe(4000);
    expect(manifest.ssot.tokens).toBe('tokens/tokens.json');
    expect(manifest.outputs.css).toEqual(['css/tokens.css', 'css/atom-ui.css']);
    expect(manifest.tokens.ids).toContain('--atom-color-primary');
    expect(manifest.tokens.ids).toContain('--atom-space-4');

    const button = manifest.components.find((c) => c.id === 'button');
    expect(button?.sourcePath).toBe('components/ui/Button.tsx');
    expect(button?.installed).toBe(true);
    expect(button?.sourceHash).toBeTruthy();
    expect(button?.variants).toContain('primary');
    expect(button?.types).toContain('solid');
    expect(button?.tokenBindings.primary.background).toBe('--atom-color-primary');
    expect(button?.figma.componentSetName).toBe('Button');
    expect(button?.figma.variantProperties.variant).toContain('primary');

    expect(manifest.templates).toHaveLength(1);
    expect(manifest.templates[0].id).toBe('dashboard');
    expect(manifest.templates[0].componentRefs).toContain('button');
    expect(manifest.templates[0].tokenRefs).toContain('--atom-space-4');
    expect(manifest.hashes['tokens/tokens.json']).toBeTruthy();
    expect(manifest.hashes['templates/dashboard.template.json']).toBeTruthy();
  });

  it('detects drift when project files change outside the studio', () => {
    const proj = createGeneralProject();
    const { registry } = loadProjectRegistry(proj);

    expect(checkManifestDrift(proj, registry).manifestExists).toBe(false);
    writeAtomManifest(proj, registry);
    expect(checkManifestDrift(proj, registry).ok).toBe(true);

    fs.appendFileSync(path.join(proj, 'components', 'ui', 'Button.tsx'), '\n// local edit\n');
    const drift = checkManifestDrift(proj, registry);
    expect(drift.ok).toBe(false);
    expect(drift.changedPaths).toContain('components/ui/Button.tsx');

    writeAtomManifest(proj, registry);
    expect(checkManifestDrift(proj, registry).ok).toBe(true);
  });

  it('fails template validation on unknown component, prop, variant and token references', () => {
    const proj = createGeneralProject();
    const { registry } = loadProjectRegistry(proj);
    const { manifest } = buildAtomManifest(proj, registry);

    const errors = validateTemplate(
      {
        id: 'broken',
        name: 'Broken',
        layout: { gapToken: '--atom-space-999' },
        root: {
          component: 'card',
          children: [
            { component: 'does-not-exist' },
            {
              component: 'button',
              props: { variant: 'neon', madeUpProp: true },
              tokenRefs: ['--atom-color-nope'],
            },
          ],
        },
      },
      manifest.components,
      manifest.tokens.ids,
      'templates/broken.template.json'
    );

    expect(errors.join('\n')).toContain('unknown token "--atom-space-999"');
    expect(errors.join('\n')).toContain('unknown component "does-not-exist"');
    expect(errors.join('\n')).toContain('unknown prop "madeUpProp"');
    expect(errors.join('\n')).toContain('unknown variant "neon"');
    expect(errors.join('\n')).toContain('unknown token "--atom-color-nope"');
  });

  it('rejects a hand-edited manifest whose contentHash was left unchanged', () => {
    const proj = createGeneralProject();
    const { registry } = loadProjectRegistry(proj);
    writeAtomManifest(proj, registry);
    expect(checkManifestDrift(proj, registry).ok).toBe(true);

    const manifestPath = path.join(proj, 'atom.manifest.json');
    const tampered = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
    tampered.ssot.tokens = 'tokens/elsewhere.json';
    fs.writeFileSync(manifestPath, `${JSON.stringify(tampered, null, 2)}\n`, 'utf-8');

    expect(verifyAtomManifestChecksum(tampered)).toBe(false);
    expect(readAtomManifest(proj)).toBeNull();
    // The studio must not follow the tampered path.
    expect(resolveManifestPaths(proj).tokensRelPath).toBe('tokens/tokens.json');
    const drift = checkManifestDrift(proj, registry);
    expect(drift.ok).toBe(false);
    expect(drift.manifestExists).toBe(true);
    expect(drift.changedPaths).toContain('atom.manifest.json');
  });

  it('honors the persisted studio port by default and lets an explicit port win', async () => {
    const proj = createGeneralProject();
    const { registry } = loadProjectRegistry(proj);
    writeAtomManifest(proj, registry, { port: 47831 });
    expect(resolveManifestPaths(proj).studioPort).toBe(47831);

    const closeStudio = async (studio: ReturnType<typeof startLocalTokenStudio>) => {
      studio.closeAllConnections?.();
      await new Promise<void>((resolve) => studio.close(() => resolve()));
    };
    const waitListening = async (studio: ReturnType<typeof startLocalTokenStudio>) => {
      await new Promise<void>((resolve) => {
        if (studio.listening) resolve();
        else studio.once('listening', () => resolve());
      });
      return (studio.address() as AddressInfo).port;
    };

    const persisted = startLocalTokenStudio({ cwd: proj });
    try {
      expect(await waitListening(persisted)).toBe(47831);
    } finally {
      await closeStudio(persisted);
    }

    const explicit = startLocalTokenStudio({ cwd: proj, port: 0 });
    try {
      expect(await waitListening(explicit)).not.toBe(47831);
    } finally {
      await closeStudio(explicit);
    }
  });

  it('rejects malformed token references without a CSS-variable prefix', () => {
    const proj = createGeneralProject();
    const { registry } = loadProjectRegistry(proj);
    const { manifest } = buildAtomManifest(proj, registry);

    const errors = validateTemplate(
      {
        id: 'typos',
        name: 'Typos',
        layout: { gapToken: 'space-4', direction: 'column' },
        tokenRefs: ['atom-space-4'],
        root: {
          component: 'button',
          props: { variant: 'primary', children: 'Save' },
          layout: { paddingToken: 16 },
          tokenRefs: ['--atom-space-4'],
        },
      },
      manifest.components,
      manifest.tokens.ids,
      'templates/typos.template.json'
    );

    const joined = errors.join('\n');
    expect(joined).toContain('malformed token reference "space-4"');
    expect(joined).toContain('malformed token reference "atom-space-4"');
    expect(joined).toContain('malformed token reference 16');
    // Legitimate non-token values are not flagged.
    expect(joined).not.toContain('column');
    expect(joined).not.toContain('Save');
    expect(joined).not.toContain('unknown token');
  });

  it('regenerates the manifest on studio registry save', () => {
    const proj = createGeneralProject();
    const { registry } = loadProjectRegistry(proj);
    const saved = saveProjectRegistry(proj, registry);
    expect(saved.filesWritten).toContain('atom.manifest.json');
    expect(saved.templateErrors).toEqual([]);
    expect(fs.existsSync(path.join(proj, 'atom.manifest.json'))).toBe(true);
    const reloaded = loadProjectRegistry(proj);
    expect(checkManifestDrift(proj, reloaded.registry).ok).toBe(true);
  });

  it('repeated registry saves are byte-identical and refresh AI instructions', () => {
    // Regression: saveProjectRegistry stamped updatedAt=now on every save,
    // so build:lib on a clean CI checkout rewrote tokens.json, changed the
    // manifest contentHash, and left AGENTS.md etc. stale (release gate).
    const proj = createGeneralProject();
    fs.writeFileSync(path.join(proj, 'AGENTS.md'), '# Fixture\n', 'utf-8');
    const first = saveProjectRegistry(proj, loadProjectRegistry(proj).registry);
    const snapshot = () =>
      ['tokens/tokens.json', 'atom.manifest.json', 'css/atom-ui.css', 'AGENTS.md'].map((f) =>
        fs.readFileSync(path.join(proj, f), 'utf-8')
      );
    const before = snapshot();
    expect(before[3]).toContain('AtomSystem registry (generated from atom.manifest.json)');
    expect(first.filesWritten).toContain('AGENTS.md');

    const second = saveProjectRegistry(proj, loadProjectRegistry(proj).registry);
    expect(snapshot()).toEqual(before);
    expect(second.filesWritten).not.toContain('AGENTS.md');
  });

  it('exposes manifest and drift status from the studio server', async () => {
    const proj = createGeneralProject();
    const { registry } = loadProjectRegistry(proj);
    writeAtomManifest(proj, registry);

    const studio = startLocalTokenStudio({ port: 0, cwd: proj });
    await new Promise<void>((resolve) => {
      if (studio.listening) resolve();
      else studio.once('listening', () => resolve());
    });
    const addr = studio.address() as AddressInfo;
    try {
      const res = await fetch(`http://127.0.0.1:${addr.port}/api/studio/manifest`);
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.success).toBe(true);
      expect(data.manifest.ssot.tokens).toBe('tokens/tokens.json');
      expect(data.manifest.templates[0].id).toBe('dashboard');
      expect(data.drift.manifestExists).toBe(true);
      expect(data.drift.templateErrors).toEqual([]);
      expect(data.drift.ok).toBe(true);
    } finally {
      studio.closeAllConnections?.();
      await new Promise<void>((resolve) => studio.close(() => resolve()));
    }
  });
});
