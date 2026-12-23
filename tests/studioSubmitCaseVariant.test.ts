import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { submitComponentSpec } from '../lib/services/studioRegistryServer';

const tempDirs: string[] = [];

function createTempProject(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-submit-case-'));
  tempDirs.push(dir);
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'css'), { recursive: true });
  fs.copyFileSync(
    path.resolve(process.cwd(), 'tokens', 'tokens.json'),
    path.join(dir, 'tokens', 'tokens.json')
  );
  fs.writeFileSync(path.join(dir, 'css', 'atom-ui.css'), ':root {}\n', 'utf-8');
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('submitComponentSpec with a case-variant component file', () => {
  it('keeps the existing variant file instead of creating a case-duplicate pair', () => {
    const proj = createTempProject();
    const uiDir = path.join(proj, 'components', 'ui');
    fs.mkdirSync(uiDir, { recursive: true });
    const userCode = 'export function MetricBadge() { return null; }\n// designer edit\n';
    fs.writeFileSync(path.join(uiDir, 'metricbadge.tsx'), userCode, 'utf-8');

    const res = submitComponentSpec(proj, {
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
    });

    expect(res.success).toBe(true);
    // No MetricBadge.tsx beside metricbadge.tsx: that pair cannot be
    // checked out on macOS/Windows.
    expect(fs.existsSync(path.join(uiDir, 'MetricBadge.tsx'))).toBe(false);
    expect(fs.readFileSync(path.join(uiDir, 'metricbadge.tsx'), 'utf-8')).toBe(userCode);
    // Barrel and registry point at the file that actually exists.
    const barrel = fs.readFileSync(path.join(uiDir, 'index.ts'), 'utf-8');
    expect(barrel).toContain("export * from './metricbadge';");
    expect(barrel).not.toContain('./MetricBadge');
    expect(res.component?.sourceFile).toBe('components/ui/metricbadge.tsx');
  });
});
