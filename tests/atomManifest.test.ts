import fs from 'fs';
import os from 'os';
import path from 'path';
import type { AddressInfo } from 'net';
import { afterEach, describe, expect, it } from 'vitest';
import {
  buildAtomManifest,
  checkManifestDrift,
  validateTemplate,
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
