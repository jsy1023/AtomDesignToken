import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { loadProjectRegistry } from '../lib/services/studioRegistryServer';

/** Consumer project with the given components/ui files and no SSOT yet. */
function projectWithUiFiles(files: Record<string, string>): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-discovered-export-'));
  fs.mkdirSync(path.join(dir, 'components', 'ui'), { recursive: true });
  for (const [file, code] of Object.entries(files)) {
    fs.writeFileSync(path.join(dir, 'components', 'ui', file), code);
  }
  return dir;
}

describe('auto-discovered component files must export the registered name', () => {
  // sync auto-registers every components/ui/*.tsx and plan codegen emits
  // `import { Ghost } from '@/components/ui/Ghost'`. A file that does not
  // export that name registered behind a success result while the
  // generated import could not build — the same silent failure submit
  // already rejects for componentCode.
  it.each([
    ['empty file', ''],
    ['default export only', 'export default function Ghost() { return null; }\n'],
    ['differently named export', 'export function Other() { return null; }\n'],
    ['type-only export', 'export type Ghost = { x: number };\n'],
    ['unexported component', 'const Ghost = () => null;\n'],
  ])('reports a %s instead of registering it silently', (_label, code) => {
    const loaded = loadProjectRegistry(projectWithUiFiles({ 'Ghost.tsx': code }));
    const errors = loaded.specErrors.flatMap((e) => e.errors).join(' ');
    expect(errors).toContain('components/ui/Ghost.tsx');
    expect(errors).toContain('"Ghost"');
  });

  it('accepts a named value export, an export list alias, and a re-export', () => {
    const cases: Array<Record<string, string>> = [
      { 'Ghost.tsx': 'export const Ghost = () => null;\n' },
      { 'Ghost.tsx': 'const G = () => null;\nexport { G as Ghost };\n' },
      {
        'Ghost.tsx': "export * from './GhostImpl';\n",
        // GhostImpl.tsx is itself auto-registered, so it exports both.
        'GhostImpl.tsx':
          'export const Ghost = () => null;\nexport const GhostImpl = Ghost;\n',
      },
    ];
    for (const files of cases) {
      const loaded = loadProjectRegistry(projectWithUiFiles(files));
      expect(loaded.specErrors).toEqual([]);
    }
  });

  it('accepts the built-in name exceptions (RadioGroup, shared Typography/Layout)', () => {
    const loaded = loadProjectRegistry(
      projectWithUiFiles({
        'Radio.tsx': 'export const RadioGroup = () => null;\n',
        'Typography.tsx':
          'export const Heading = () => null;\nexport const Text = () => null;\nexport const Eyebrow = () => null;\n',
        'Layout.tsx':
          'export const Layout = () => null;\nexport const Section = () => null;\nexport const Split = () => null;\nexport const Grid = () => null;\nexport const Stack = () => null;\n',
        'Sidebar.tsx': 'export const Sidebar = () => null;\n',
        'SideMenu.tsx': "export * from './Sidebar';\n",
      })
    );
    expect(loaded.specErrors).toEqual([]);
  });

  it('reports a built-in file whose export was renamed away', () => {
    const loaded = loadProjectRegistry(
      projectWithUiFiles({ 'Button.tsx': 'export const Btn = () => null;\n' })
    );
    const errors = loaded.specErrors.flatMap((e) => e.errors).join(' ');
    expect(errors).toContain('components/ui/Button.tsx');
    expect(errors).toContain('"Button"');
  });
});
