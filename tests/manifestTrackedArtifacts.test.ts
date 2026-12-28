import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { checkManifestDrift, writeAtomManifest } from '../lib/services/atomManifest';
import { loadProjectRegistry } from '../lib/services/studioRegistryServer';

const tempDirs: string[] = [];

function createProject(withArtifacts: boolean): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-manifest-artifacts-'));
  tempDirs.push(dir);
  for (const sub of ['tokens', 'css', 'components/ui', 'components/blocks', 'templates']) {
    fs.mkdirSync(path.join(dir, sub), { recursive: true });
  }
  fs.copyFileSync(
    path.resolve(process.cwd(), 'tokens', 'tokens.json'),
    path.join(dir, 'tokens', 'tokens.json')
  );
  fs.writeFileSync(path.join(dir, 'css', 'atom-ui.css'), ':root { --bg-primary: #ffffff; }\n');
  fs.copyFileSync(
    path.resolve(process.cwd(), 'components', 'ui', 'Button.tsx'),
    path.join(dir, 'components', 'ui', 'Button.tsx')
  );
  if (withArtifacts) {
    // Files atomsystem itself copies next to the components: the support
    // module Button imports, the barrel every "@/components/ui" import
    // resolves through, and an installed block.
    fs.copyFileSync(
      path.resolve(process.cwd(), 'components', 'ui', 'labels.ts'),
      path.join(dir, 'components', 'ui', 'labels.ts')
    );
    fs.writeFileSync(
      path.join(dir, 'components', 'ui', 'index.ts'),
      "export * from './Button';\n"
    );
    fs.writeFileSync(
      path.join(dir, 'components', 'blocks', 'CardListBlock.tsx'),
      'export function CardListBlock() { return null; }\n'
    );
    // Guidance init/skill install copies and AGENTS.md points the AI at.
    for (const doc of ['atom.design.md', 'atom.components.md', 'atom.blocks.md', 'atom.uxPattern.md']) {
      fs.writeFileSync(path.join(dir, doc), `# ${doc}\n`);
    }
    fs.mkdirSync(path.join(dir, '.agents', 'skills', 'atomsystem'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.agents', 'skills', 'atomsystem', 'SKILL.md'), '# skill\n');
  }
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

describe('manifest tracked artifacts', () => {
  it('hashes installed support modules, the barrel and blocks so deleting one is drift', () => {
    const proj = createProject(true);
    const { registry } = loadProjectRegistry(proj);
    const { manifest } = writeAtomManifest(proj, registry);

    expect(manifest.hashes['components/ui/labels.ts']).toBeTruthy();
    expect(manifest.hashes['components/ui/index.ts']).toBeTruthy();
    expect(manifest.hashes['components/blocks/CardListBlock.tsx']).toBeTruthy();
    expect(manifest.hashes['atom.design.md']).toBeTruthy();
    expect(manifest.hashes['atom.components.md']).toBeTruthy();
    expect(manifest.hashes['atom.blocks.md']).toBeTruthy();
    expect(manifest.hashes['atom.uxPattern.md']).toBeTruthy();
    expect(manifest.hashes['.agents/skills/atomsystem/SKILL.md']).toBeTruthy();
    expect(checkManifestDrift(proj, registry).ok).toBe(true);

    // Button imports ./labels: deleting it breaks the build, so the
    // check gate must not keep reporting sync.
    fs.rmSync(path.join(proj, 'components', 'ui', 'labels.ts'));
    let drift = checkManifestDrift(proj, registry);
    expect(drift.ok).toBe(false);
    expect(drift.missingPaths).toContain('components/ui/labels.ts');

    fs.copyFileSync(
      path.resolve(process.cwd(), 'components', 'ui', 'labels.ts'),
      path.join(proj, 'components', 'ui', 'labels.ts')
    );
    writeAtomManifest(proj, registry);
    fs.rmSync(path.join(proj, 'components', 'ui', 'index.ts'));
    drift = checkManifestDrift(proj, registry);
    expect(drift.ok).toBe(false);
    expect(drift.missingPaths).toContain('components/ui/index.ts');

    fs.writeFileSync(path.join(proj, 'components', 'ui', 'index.ts'), "export * from './Button';\n");
    writeAtomManifest(proj, registry);
    fs.appendFileSync(path.join(proj, 'components', 'blocks', 'CardListBlock.tsx'), '// edit\n');
    drift = checkManifestDrift(proj, registry);
    expect(drift.ok).toBe(false);
    expect(drift.changedPaths).toContain('components/blocks/CardListBlock.tsx');

    // AGENTS.md sends the AI to atom.design.md / the installed skill:
    // deleting that guidance must not keep passing the check gate.
    writeAtomManifest(proj, registry);
    fs.rmSync(path.join(proj, 'atom.design.md'));
    drift = checkManifestDrift(proj, registry);
    expect(drift.ok).toBe(false);
    expect(drift.missingPaths).toContain('atom.design.md');
  });

  it('does not report artifacts that were never installed as missing', () => {
    const proj = createProject(false);
    const { registry } = loadProjectRegistry(proj);
    const { manifest } = writeAtomManifest(proj, registry);

    expect(manifest.hashes['components/ui/labels.ts']).toBeUndefined();
    expect(manifest.hashes['components/ui/index.ts']).toBeUndefined();
    expect(manifest.hashes['components/blocks/CardListBlock.tsx']).toBeUndefined();
    expect(manifest.hashes['atom.design.md']).toBeUndefined();
    expect(manifest.hashes['.agents/skills/atomsystem/SKILL.md']).toBeUndefined();
    expect(checkManifestDrift(proj, registry).ok).toBe(true);
  });
});
