import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { readHandlers } from '../src/mcp/handlers/readHandlers';

// An AI agent discovering components through MCP list_components sees prop
// names only. For a local component the manifest already records the real
// contract (required props, primitive types, literal options, non-scalar
// props), and plan validation enforces it — so a plan assembled from the
// list output alone is rejected for price="만원", tone="warm", or a scalar
// items, exactly the contract every other surface (plan, template,
// examples, AI instructions, --fix, studio preview) already exposes.
// get_component_spec spreads the whole manifest entry, but list_components
// is the discovery surface agents assemble from first.
function manifestWithLocalPriceTag(): AtomManifest {
  const manifest = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'atom.manifest.json'), 'utf-8'),
  ) as AtomManifest;
  const clone = structuredClone(manifest);
  const button = clone.components.find((c) => c.id === 'button')!;
  clone.components.push({
    ...structuredClone(button),
    id: 'price-tag',
    name: 'PriceTag (price-tag)',
    origin: 'local',
    sourcePath: 'components/PriceTag.tsx',
    installed: true,
    props: ['price', 'tone', 'items'],
    variants: [],
    types: [],
    statuses: [],
    requiredProps: ['price', 'tone', 'items'],
    propTypes: { price: 'number' },
    propOptions: { tone: ['hot', 'cold'] },
    nonScalarProps: { items: 'array' },
  });
  return clone;
}

describe('MCP list_components recorded prop contract', () => {
  it('lists the local component contract agents assemble plans from', () => {
    const project = {
      cwd: process.cwd(),
      manifest: manifestWithLocalPriceTag(),
    } as never;
    const list = readHandlers.list_components(project, { query: 'price-tag' }) as {
      components: Array<Record<string, unknown>>;
    };
    expect(list.components).toHaveLength(1);
    const entry = list.components[0];
    expect(entry.origin).toBe('local');
    expect(entry.requiredProps).toEqual(['price', 'tone', 'items']);
    expect(entry.propTypes).toEqual({ price: 'number' });
    expect(entry.propOptions).toEqual({ tone: ['hot', 'cold'] });
    expect(entry.nonScalarProps).toEqual({ items: 'array' });
  });

  it('does not invent contract fields for package components', () => {
    const project = {
      cwd: process.cwd(),
      manifest: manifestWithLocalPriceTag(),
    } as never;
    const list = readHandlers.list_components(project, { query: 'button' }) as {
      components: Array<Record<string, unknown>>;
    };
    const entry = list.components.find((c) => c.id === 'button')!;
    expect(entry.requiredProps).toBeUndefined();
    expect(entry.propTypes).toBeUndefined();
    expect(entry.propOptions).toBeUndefined();
    expect(entry.nonScalarProps).toBeUndefined();
  });
});
