import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { submitComponentSpec } from '../lib/services/studioRegistryServer';
import { importAnalyzedProject } from '../src/projectAnalyzer';
import { runCli } from './helpers/runCli';

const REPO = path.resolve(__dirname, '..');
const cli = path.join(REPO, 'src', 'cli.ts');
const tempDirs: string[] = [];

// Residual of the specError regeneration-report audit: save/sync/install/
// theme report specErrors, but submit and analyze --import regenerate the
// manifest + AI guides through saveProjectRegistry and discarded its
// specErrors/templateErrors, reporting plain success while the guides
// list a component file that cannot build as usable.
function brokenProject(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-spec-error-submit-'));
  tempDirs.push(dir);
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'css'), { recursive: true });
  fs.copyFileSync(path.join(REPO, 'tokens', 'tokens.json'), path.join(dir, 'tokens', 'tokens.json'));
  fs.writeFileSync(path.join(dir, 'css', 'atom-ui.css'), ':root {}\n', 'utf-8');
  fs.mkdirSync(path.join(dir, 'components', 'ui'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'components', 'ui', 'Broken.tsx'), 'export function Broken( { return <div>\n');
  return dir;
}

const spec = {
  id: 'metric-badge',
  name: 'Metric Badge',
  category: 'Data',
  description: 'KPI delta indicator',
  types: [{ id: 'soft', name: 'Soft', whenToUse: 'KPI cards' }],
  variables: [
    {
      id: 'success',
      name: 'Success',
      tokenBindings: {
        background: '--atom-color-success-subtle',
        textColor: '--atom-color-success',
      },
    },
  ],
};

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('submit/import regeneration reports invalid component specs', () => {
  it('submitComponentSpec returns specErrors from the save', () => {
    const dir = brokenProject();
    const res = submitComponentSpec(dir, spec) as any;
    expect(res.success).toBe(true);
    expect(JSON.stringify(res.specErrors)).toContain('Broken.tsx');
    expect(Array.isArray(res.templateErrors)).toBe(true);
  });

  it('importAnalyzedProject returns specErrors from its saves', () => {
    const dir = brokenProject();
    const res = importAnalyzedProject(dir, { specs: [spec as any] }) as any;
    expect(res.importedComponents).toContain('metric-badge');
    expect(JSON.stringify(res.specErrors)).toContain('Broken.tsx');
    expect(Array.isArray(res.templateErrors)).toBe(true);
  });

  it('CLI submit exits 1 and reports specErrors in JSON', () => {
    const dir = brokenProject();
    fs.writeFileSync(path.join(dir, 'metric-badge.atom.json'), JSON.stringify(spec));
    const r = runCli([cli, 'submit', 'metric-badge.atom.json', '--json'], {
      cwd: dir,
      encoding: 'utf-8',
      timeout: 30000,
    });
    expect(r.status).toBe(1);
    const data = JSON.parse(r.stdout);
    expect(data.ok).toBe(false);
    expect(JSON.stringify(data.specErrors)).toContain('Broken.tsx');
  });

  it('studio submit/import UIs surface the warning instead of plain success', () => {
    const html = fs.readFileSync(path.join(REPO, 'src', 'studio', 'studioHtml.ts'), 'utf-8');
    expect(html).toContain('submitWarnings');
    const context = fs.readFileSync(
      path.join(REPO, 'components', 'studio', 'context', 'StudioContext.tsx'),
      'utf-8',
    );
    expect(context).toContain('submitWarnings');
    expect(context).toContain('importWarnings');
  });
});
