import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { buildAtomManifest } from '../lib/services/atomManifest';
import { fixCompositionPlan } from '../lib/services/planFix';
import { loadProjectRegistry } from '../lib/services/studioRegistryServer';

const tempDirs: string[] = [];
afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
  }
});

function localManifest() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-local-fix-'));
  tempDirs.push(dir);
  for (const d of ['tokens', 'css', 'components/ui', 'templates']) {
    fs.mkdirSync(path.join(dir, d), { recursive: true });
  }
  fs.copyFileSync(
    path.resolve(process.cwd(), 'tokens/tokens.json'),
    path.join(dir, 'tokens/tokens.json'),
  );
  fs.writeFileSync(path.join(dir, 'css/atom-ui.css'), ':root{--bg-primary:#fff}\n');
  fs.writeFileSync(path.join(dir, 'css/tokens.css'), ':root{--atom-space-4:16px}\n');
  fs.writeFileSync(
    path.join(dir, 'components/ui/PriceTag.tsx'),
    "interface PriceTagProps { price: number; soldOut: boolean; tone: 'hot' | 'cold'; level: 1 | 2 | 3; label?: string; }\n" +
      'export function PriceTag({ price }: PriceTagProps) { return <span>{price}</span>; }\n',
  );
  const { registry } = loadProjectRegistry(dir);
  return buildAtomManifest(dir, registry).manifest;
}

describe('local component plan auto-fix', () => {
  it('fixes recorded option casing and unambiguous scalar type spellings', () => {
    const manifest = localManifest();
    const result = fixCompositionPlan(
      {
        id: 'probe',
        root: {
          component: 'price-tag',
          props: { price: '12000', soldOut: 'true', tone: 'Hot', level: '2', label: 12000 },
        },
      },
      manifest as any,
    );
    expect(result.ok).toBe(true);
    expect((result.fixed as any).root.props).toEqual({
      price: 12000,
      soldOut: true,
      tone: 'hot',
      level: 2,
      label: '12000',
    });
  });

  it('leaves values with no unambiguous recorded-type spelling untouched', () => {
    const manifest = localManifest();
    const result = fixCompositionPlan(
      {
        id: 'probe',
        root: {
          component: 'price-tag',
          props: { price: '만원', soldOut: 'yes', tone: 'warm', level: '9' },
        },
      },
      manifest as any,
    );
    expect(result.ok).toBe(false);
    expect((result.fixed as any).root.props).toEqual({
      price: '만원',
      soldOut: 'yes',
      tone: 'warm',
      level: '9',
    });
  });
});
