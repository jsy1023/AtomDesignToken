import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { buildAtomManifest } from '../lib/services/atomManifest';
import { loadProjectRegistry } from '../lib/services/studioRegistryServer';
import { planToCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

const tempDirs: string[] = [];
afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
  }
});

function localManifest() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-local-html-'));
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
    "interface PriceTagProps { price: number; soldOut: boolean; tone: 'hot' | 'cold'; items: string[]; label?: string; }\n" +
      'export function PriceTag({ price }: PriceTagProps) { return <span>{price}</span>; }\n',
  );
  const { registry } = loadProjectRegistry(dir);
  return buildAtomManifest(dir, registry).manifest;
}

describe('local component HTML/Vue codegen', () => {
  it('preserves scalar local props instead of emitting an empty box', () => {
    const manifest = localManifest();
    const plan: any = {
      id: 'probe',
      root: {
        component: 'price-tag',
        props: { price: 12000, soldOut: true, tone: 'hot', label: '특가' },
      },
    };
    expect(validateCompositionRequest(plan, manifest as any).report.ok).toBe(true);
    for (const format of ['html', 'vue'] as const) {
      const code = planToCode(plan, manifest as any, format);
      expect(code).toContain('data-atom-component="price-tag"');
      expect(code).toContain('data-atom-prop-price="12000"');
      expect(code).toContain('data-atom-prop-sold-out="true"');
      expect(code).toContain('data-atom-prop-tone="hot"');
      expect(code).toContain('data-atom-prop-label="특가"');
    }
  });

  it('does not add data-atom-prop attrs to package components', () => {
    const manifest = localManifest();
    const plan: any = {
      id: 'probe',
      root: { component: 'badge', props: { children: '신규' } },
    };
    const code = planToCode(plan, manifest as any, 'html');
    expect(code).not.toContain('data-atom-prop-');
  });
});
