import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { importAnalyzedProject } from '../src/projectAnalyzer';

const tempDirs: string[] = [];

function createTempProject(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-import-atomic-'));
  tempDirs.push(dir);
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'css'), { recursive: true });
  fs.copyFileSync(
    path.resolve(process.cwd(), 'tokens', 'tokens.json'),
    path.join(dir, 'tokens', 'tokens.json')
  );
  fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
  fs.writeFileSync(
    path.join(dir, 'src', 'App.tsx'),
    'export const A = () => <button className="bg-[#654321]">hi</button>;\n',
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

const specFor = (id: string) => ({
  id,
  name: id,
  category: 'Feedback',
  description: 'import atomicity probe',
  types: [{ id: 'soft', name: 'Soft', whenToUse: 'probe' }],
  variables: [
    {
      id: 'primary',
      name: 'Primary',
      tokenBindings: {
        background: '--atom-color-primary-subtle',
        textColor: '--atom-color-primary',
      },
    },
  ],
});

describe('importAnalyzedProject spec failure atomicity', () => {
  it('refuses before the brand theme and source rewrites when a candidate id is already registered', () => {
    const proj = createTempProject();
    const tokensBefore = fs.readFileSync(path.join(proj, 'tokens', 'tokens.json'), 'utf-8');
    const sourceBefore = fs.readFileSync(path.join(proj, 'src', 'App.tsx'), 'utf-8');

    // analyze --import into an initialized project: the button candidate
    // collides with the registered Button. The import used to report the
    // collision ("Nothing was written") yet still activate the imported
    // brand theme and rewrite source files behind the failure.
    expect(() =>
      importAnalyzedProject(proj, {
        brandColor: '#654321',
        specs: [specFor('button') as never],
        applyToSourceFiles: true,
        targetFiles: ['src/App.tsx'],
      })
    ).toThrow(/already registered/);

    expect(fs.readFileSync(path.join(proj, 'tokens', 'tokens.json'), 'utf-8')).toBe(tokensBefore);
    expect(fs.readFileSync(path.join(proj, 'src', 'App.tsx'), 'utf-8')).toBe(sourceBefore);
    expect(fs.existsSync(path.join(proj, 'components', 'ui', 'Button.tsx'))).toBe(false);
  });

  it('refuses a batch whose later spec duplicates an earlier one before writing the first', () => {
    const proj = createTempProject();
    const tokensBefore = fs.readFileSync(path.join(proj, 'tokens', 'tokens.json'), 'utf-8');

    expect(() =>
      importAnalyzedProject(proj, {
        brandColor: '#654321',
        specs: [specFor('probe-chip') as never, specFor('probe-chip') as never],
      })
    ).toThrow(/probe-chip/);

    expect(fs.readFileSync(path.join(proj, 'tokens', 'tokens.json'), 'utf-8')).toBe(tokensBefore);
    expect(fs.existsSync(path.join(proj, 'components', 'ui', 'ProbeChip.tsx'))).toBe(false);
  });
});
