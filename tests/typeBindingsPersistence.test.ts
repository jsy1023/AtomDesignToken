import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { AtomTokenSystem } from '../lib/tokens/AtomTokenSystem';

// Codex PR #26 P2: a submitted spec's typeBindings survived validation
// but saveProjectRegistry serialized through fromStudioComponents,
// which only wrote tokenBindings — the type-scoped overrides vanished
// from tokens.json behind a successful submit. They now round-trip as
// typeTokens on the variable node.
const loadDoc = () =>
  JSON.parse(fs.readFileSync(path.join(process.cwd(), 'tokens/tokens.json'), 'utf-8'));

describe('typeBindings persistence', () => {
  it('round-trips type-scoped overrides through the SSOT document', () => {
    const registry = AtomTokenSystem.fromDocument(loadDoc()).toRegistry();
    const comp = registry.components.find((c) => (c.types?.length ?? 0) > 0 && c.variables.length > 0);
    expect(comp).toBeTruthy();
    const typeId = comp!.types![0].id;
    comp!.variables[0].typeBindings = {
      [typeId]: { background: '--atom-palette-blue-600' },
    };

    const saved = AtomTokenSystem.fromStudioRegistry(registry).toDocument() as any;
    const node = saved.components[comp!.id].variables[comp!.variables[0].id];
    expect(node.typeTokens?.[typeId]?.background?.$value).toBe('{palette.color.blue.600}');

    const reloaded = AtomTokenSystem.fromDocument(saved).components
      .toStudioComponents()
      .find((c) => c.id === comp!.id);
    expect(reloaded?.variables[0].typeBindings?.[typeId]?.background).toBe(
      '--atom-palette-blue-600'
    );
  });
});
