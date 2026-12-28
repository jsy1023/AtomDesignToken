import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { buildAtomManifest } from '../lib/services/atomManifest';
import { missingComponentDeps } from '../lib/services/doctor';
import { loadProjectRegistry } from '../lib/services/studioRegistryServer';

/**
 * Encoding class audit, final surface (2026-12-27): installed
 * component/block sources in the user's project were still read as
 * UTF-8 by the doctor dep scan, the registry export/syntax checks,
 * and the manifest source scan. A component saved by PowerShell 5.1
 * (UTF-16LE default) made doctor report "의존성 완비" while its
 * support module was deleted, made the registry reject the file as a
 * syntax error, and dropped a custom component's real props from the
 * manifest. Reads now decode by BOM like every other authored file.
 */
const dirs: string[] = [];
const utf16le = (text: string) =>
  Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(text, 'utf16le')]);
const tmp = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-utf16-scan-'));
  dirs.push(dir);
  return dir;
};

afterEach(() => {
  while (dirs.length) fs.rmSync(dirs.pop()!, { recursive: true, force: true });
});

describe('UTF-16 installed component scan', () => {
  it('doctor sees support-module imports of a UTF-16 component', () => {
    const dir = tmp();
    const uiDir = path.join(dir, 'components', 'ui');
    fs.mkdirSync(uiDir, { recursive: true });
    fs.writeFileSync(
      path.join(uiDir, 'Sheet.tsx'),
      utf16le(
        "import { Button } from './Button';\n" +
          "import { atomLabels } from './labels';\n" +
          'export function Sheet() { return null; }\n',
      ),
    );
    fs.writeFileSync(
      path.join(uiDir, 'Button.tsx'),
      'export function Button() { return null; }\n',
    );
    // labels.ts deleted: doctor must name it instead of passing clean.
    const { missing } = missingComponentDeps(dir);
    expect(missing.sheet).toContain('labels');
  });

  it('registry and manifest read a UTF-16 custom component instead of rejecting it', () => {
    const dir = tmp();
    fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'css'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'components', 'ui'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'templates'), { recursive: true });
    fs.copyFileSync(
      path.resolve(process.cwd(), 'tokens', 'tokens.json'),
      path.join(dir, 'tokens', 'tokens.json'),
    );
    fs.writeFileSync(path.join(dir, 'css', 'atom-ui.css'), ':root { --bg-primary: #ffffff; }\n');
    fs.writeFileSync(path.join(dir, 'css', 'tokens.css'), ':root { --atom-space-4: 16px; }\n');
    fs.writeFileSync(
      path.join(dir, 'components', 'ui', 'PriceTag.tsx'),
      utf16le(
        'interface PriceTagProps {\n  label: string;\n}\n' +
          'export function PriceTag({ label }: PriceTagProps) {\n' +
          '  return <span>{label}</span>;\n}\n',
      ),
    );
    const { registry, specErrors } = loadProjectRegistry(dir);
    expect(specErrors).toEqual([]);
    const { manifest } = buildAtomManifest(dir, registry);
    const priceTag = manifest.components.find((c) => c.id === 'price-tag');
    expect(priceTag?.props).toContain('label');
    expect(priceTag?.requiredProps).toEqual(['label']);
    expect(priceTag?.exactProps).toBe(true);
  });
});
