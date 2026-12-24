import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { submitComponentSpec, loadProjectRegistry } from '../lib/services/studioRegistryServer';

const tempDirs: string[] = [];

function createTempProject(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-submit-guard-'));
  tempDirs.push(dir);
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'css'), { recursive: true });
  fs.copyFileSync(
    path.resolve(process.cwd(), 'tokens', 'tokens.json'),
    path.join(dir, 'tokens', 'tokens.json')
  );
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
  }
});

const collidingSpec = {
  id: 'button',
  name: 'Rating Chip',
  category: 'Feedback',
  description: '별점 평가 칩',
  types: [{ id: 'soft', name: 'Soft', whenToUse: '상품 카드' }],
  variables: [
    {
      id: 'primary',
      name: 'Primary',
      tokenBindings: { background: '--atom-color-primary-subtle', textColor: '--atom-color-primary' },
    },
  ],
};

describe('submitComponentSpec with an already-registered id', () => {
  it('refuses before writing instead of silently replacing the registration', () => {
    const proj = createTempProject();
    const before = loadProjectRegistry(proj).registry.components.find((c) => c.id === 'button');
    expect(before).toBeTruthy();
    const tokensBefore = fs.readFileSync(path.join(proj, 'tokens', 'tokens.json'), 'utf-8');

    const res = submitComponentSpec(proj, collidingSpec);

    expect(res.success).toBe(false);
    expect((res.errors || []).join(' ')).toContain('button');
    expect((res.errors || []).join(' ')).toContain('overwriteCode');
    // Nothing written: SSOT untouched, no scaffold file.
    expect(fs.readFileSync(path.join(proj, 'tokens', 'tokens.json'), 'utf-8')).toBe(tokensBefore);
    expect(fs.existsSync(path.join(proj, 'components', 'ui', 'Button.tsx'))).toBe(false);
    const after = loadProjectRegistry(proj).registry.components.find((c) => c.id === 'button');
    expect(after?.name).toBe(before?.name);
  });

  it('registers a baseline id into a fresh project with no SSOT on disk', () => {
    // analyze --import into a project that was never init-ed: the
    // baseline seed is not a registration, so importing the project's
    // own button must succeed instead of demanding overwriteCode.
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-submit-fresh-'));
    tempDirs.push(dir);
    expect(loadProjectRegistry(dir).existsOnDisk).toBe(false);

    const res = submitComponentSpec(dir, collidingSpec);

    expect(res.success).toBe(true);
    const after = loadProjectRegistry(dir).registry.components.find((c) => c.id === 'button');
    expect(after?.name).toBe('Rating Chip');
  });

  it('still updates the registration when overwriteCode is explicit', () => {
    const proj = createTempProject();
    const res = submitComponentSpec(proj, { ...collidingSpec, overwriteCode: true });
    expect(res.success).toBe(true);
    const after = loadProjectRegistry(proj).registry.components.find((c) => c.id === 'button');
    expect(after?.name).toBe('Rating Chip');
  });
});
