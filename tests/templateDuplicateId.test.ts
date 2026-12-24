import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { buildAtomManifest } from '../lib/services/atomManifest';
import { loadProjectRegistry } from '../lib/services/studioRegistryServer';

// Copying a template file to customize it (dashboard.template.json ->
// my-dashboard.template.json) and editing the plan but not the id used to
// build a manifest with two "dashboard" templates and pass `check` as
// "templates valid". AI instructions then listed the same id twice and
// every id lookup (studio, MCP, Figma plan tab) silently picked the
// first file, so the designer's customized template never took effect.
const tempDirs: string[] = [];
afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
  }
});

function writeTemplate(dir: string, file: string, id: string, name: string) {
  fs.writeFileSync(
    path.join(dir, 'templates', file),
    JSON.stringify({
      id,
      name,
      root: { component: 'button', props: { children: name } },
    }),
    'utf-8'
  );
}

describe('duplicate template id', () => {
  it('reports the duplicate and keeps only the first template in the manifest', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-template-dup-'));
    tempDirs.push(dir);
    fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'templates'), { recursive: true });
    fs.copyFileSync(
      path.resolve(process.cwd(), 'tokens', 'tokens.json'),
      path.join(dir, 'tokens', 'tokens.json')
    );
    writeTemplate(dir, 'dashboard.template.json', 'dashboard', 'Dashboard');
    writeTemplate(dir, 'my-dashboard.template.json', 'dashboard', 'My Dashboard');

    const { registry } = loadProjectRegistry(dir);
    const { manifest, templateErrors } = buildAtomManifest(dir, registry);

    const joined = templateErrors.join('\n');
    expect(joined).toContain('duplicate template id "dashboard"');
    expect(joined).toContain('templates/dashboard.template.json');
    expect(joined).toContain('templates/my-dashboard.template.json');
    expect(manifest.templates.filter((t) => t.id === 'dashboard')).toHaveLength(1);
    expect(manifest.templates[0]?.path).toBe('templates/dashboard.template.json');
  });

  it('still accepts distinct template ids', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-template-dup-'));
    tempDirs.push(dir);
    fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'templates'), { recursive: true });
    fs.copyFileSync(
      path.resolve(process.cwd(), 'tokens', 'tokens.json'),
      path.join(dir, 'tokens', 'tokens.json')
    );
    writeTemplate(dir, 'dashboard.template.json', 'dashboard', 'Dashboard');
    writeTemplate(dir, 'my-dashboard.template.json', 'my-dashboard', 'My Dashboard');

    const { registry } = loadProjectRegistry(dir);
    const { manifest, templateErrors } = buildAtomManifest(dir, registry);

    expect(templateErrors).toEqual([]);
    expect(manifest.templates.map((t) => t.id)).toEqual(['dashboard', 'my-dashboard']);
  });
});
