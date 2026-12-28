import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { loadProjectRegistry } from '../lib/services/studioRegistryServer';

/** Consumer project with the given components/ui files and no SSOT yet. */
function projectWithUiFiles(files: Record<string, string>): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-discovered-syntax-'));
  fs.mkdirSync(path.join(dir, 'components', 'ui'), { recursive: true });
  for (const [file, code] of Object.entries(files)) {
    fs.writeFileSync(path.join(dir, 'components', 'ui', file), code);
  }
  return dir;
}

describe('auto-discovered component files must parse', () => {
  // sync auto-registers every components/ui/*.tsx whose text matches the
  // named-export pattern, and plan codegen emits
  // `import { Broken } from '@/components/ui/Broken'`. A syntactically
  // invalid file still matches `export function Broken(` in text, so it
  // registered behind sync/check success and plan validation accepted it
  // while the generated import could not build.
  it.each([
    ['unbalanced parameter list', 'export function Broken( { return <div />; }\n'],
    ['unclosed JSX tag', 'export const Broken = () => <div><span></div>;\n'],
    ['stray tokens after export', 'export const Broken = () => null; @@##\n'],
  ])('reports a file with %s instead of registering it silently', (_label, code) => {
    const loaded = loadProjectRegistry(projectWithUiFiles({ 'Broken.tsx': code }));
    const errors = loaded.specErrors.flatMap((e) => e.errors).join(' ');
    expect(errors).toContain('components/ui/Broken.tsx');
    expect(errors.toLowerCase()).toContain('syntax');
  });

  it('accepts valid TSX with types, generics, and JSX', () => {
    const loaded = loadProjectRegistry(
      projectWithUiFiles({
        'Broken.tsx':
          'type Props<T> = { value: T };\n' +
          'export function Broken<T>({ value }: Props<T>) {\n' +
          '  return <div data-value={String(value)}>{String(value)}</div>;\n' +
          '}\n',
      })
    );
    expect(loaded.specErrors).toEqual([]);
  });
});
