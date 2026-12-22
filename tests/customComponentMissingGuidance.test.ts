import { createHash } from 'crypto';
import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { renderAiInstructions } from '../lib/services/aiInstructions';
import { planToReactCode } from '../lib/services/planCodegen';
import { canonicalStringify, type AtomManifest } from '../lib/services/atomManifest';
import { readHandlers } from '../src/mcp/handlers/readHandlers';
import { planHandlers } from '../src/mcp/handlers/planHandlers';

// A custom component registered via sync/submit lives in the SSOT and
// manifest but is not in the built-in install registry, so
// `atomsystem add price-card` fails with "Unknown item". When its source
// file is deleted, every surface that reports it as not installed must
// point at restoring the file, not at an add command that cannot work.
function manifestWithMissingCustom(): AtomManifest {
  const manifest = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'atom.manifest.json'), 'utf-8'),
  ) as AtomManifest;
  const clone = structuredClone(manifest);
  const button = clone.components.find((c) => c.id === 'button')!;
  clone.components.push({
    ...structuredClone(button),
    id: 'price-card',
    name: 'PriceCard (price-card)',
    sourcePath: 'components/ui/PriceCard.tsx',
    installed: false,
    sourceHash: null,
  });
  for (const c of clone.components) if (c.id === 'calendar') c.installed = false;
  const { contentHash: _stale, ...withoutHash } = clone;
  clone.contentHash = createHash('sha256').update(canonicalStringify(withoutHash)).digest('hex');
  return clone;
}

describe('missing custom component guidance', () => {
  it('plan --code header separates add-installable from custom components', () => {
    const manifest = manifestWithMissingCustom();
    const plan = {
      id: 'x',
      root: { component: 'price-card', children: [{ component: 'calendar' }] },
    } as never;
    const code = planToReactCode(plan, manifest);
    expect(code).toContain('npx atomsystem add calendar');
    expect(code).not.toContain('add price-card');
    expect(code).not.toContain('add calendar price-card');
    expect(code).toContain('components/ui/PriceCard.tsx');
  });

  it('AI instructions do not tell agents to add a custom component', () => {
    const block = renderAiInstructions(manifestWithMissingCustom());
    const priceRow = block.split('\n').find((line) => line.includes('| `price-card` |'))!;
    const calendarRow = block.split('\n').find((line) => line.includes('| `calendar` |'))!;
    expect(priceRow).not.toContain('add first');
    expect(priceRow).toContain('components/ui/PriceCard.tsx');
    expect(calendarRow).toContain('no (add first)');
  });

  it('MCP install commands are null for custom components', () => {
    const manifest = manifestWithMissingCustom();
    const project = {
      cwd: process.cwd(),
      manifest,
      tokens: JSON.parse(fs.readFileSync(path.join(process.cwd(), 'tokens/tokens.json'), 'utf-8')),
    } as never;
    const list = readHandlers.list_components(project, { query: 'price-card' }) as {
      components: Array<{ installCommand: string | null }>;
    };
    expect(list.components[0].installCommand).toBeNull();
    const spec = readHandlers.get_component_spec(project, { id: 'price-card' }) as {
      installCommand: string | null;
    };
    expect(spec.installCommand).toBeNull();
    const generated = planHandlers.generate_code_from_plan(project, {
      plan: { id: 'x', root: { component: 'price-card' } },
    }) as { installCommand: string | null; code: string };
    expect(generated.installCommand).toBeNull();
    expect(generated.code).toContain('components/ui/PriceCard.tsx');
    expect(generated.code).not.toContain('add price-card');
  });
});
