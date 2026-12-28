import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { AtomTokenSystem } from '../lib/tokens/AtomTokenSystem';

// Regression: the AA fill-color change (primary blue.600, success
// emerald.700, danger rose.600, warning amber.700) updated preset/component
// $value aliases but left targetVariable at the old 500 step. Hydration
// preferred targetVariable, so the next build/registry save silently
// rewrote $value back to 500. $value is the SSOT; targetVariable is derived.
const loadDoc = () =>
  JSON.parse(fs.readFileSync(path.join(process.cwd(), 'tokens/tokens.json'), 'utf-8'));

describe('stale targetVariable does not override $value alias', () => {
  it('preset hydration derives palette binding from $value', () => {
    const doc = loadDoc();
    const preset = doc.theme.presets['ocean-blue'];
    expect(preset.tokens.primary.$value).toBe('{palette.color.blue.600}');
    preset.tokens.primary.targetVariable = '--atom-palette-blue-500';
    preset.tokens.statusSuccess.targetVariable = '--atom-palette-emerald-500';

    const theme = AtomTokenSystem.fromDocument(doc).theme.getPreset('ocean-blue');
    expect(theme?.paletteBindings?.primary).toBe('--atom-palette-blue-600');
    expect(theme?.paletteBindings?.statusSuccess).toBe('--atom-palette-emerald-700');
  });

  it('component bindings derive from $value', () => {
    const doc = loadDoc();
    // Find a component binding pointing at a palette alias and stale it.
    let mutated: { comp: string; varId: string; prop: string } | undefined;
    for (const [comp, node] of Object.entries<any>(doc.components)) {
      for (const [varId, v] of Object.entries<any>(node.variables || {})) {
        for (const [prop, b] of Object.entries<any>(v.tokens || {})) {
          if (b.$value === '{palette.color.emerald.700}') {
            b.targetVariable = '--atom-palette-emerald-500';
            mutated = { comp, varId, prop };
            break;
          }
        }
        if (mutated) break;
      }
      if (mutated) break;
    }
    expect(mutated).toBeTruthy();

    const system = AtomTokenSystem.fromDocument(doc);
    const detail = system.components.resolveBinding(mutated!.comp, mutated!.varId, mutated!.prop);
    expect(detail?.targetVariable).toBe('--atom-palette-emerald-700');
    const studio = system.components
      .toStudioComponents()
      .find((c) => c.id === mutated!.comp);
    const variable = studio?.variables.find((v) => v.id === mutated!.varId);
    expect(variable?.tokenBindings[mutated!.prop]).toBe('--atom-palette-emerald-700');
  });

  // An alias that resolves nowhere (typo'd palette step) must not fall
  // back to targetVariable either: hydration then looks healthy, the
  // next sync rewrites $value back to the old step, and the designer's
  // edit disappears behind a success report instead of the unresolved
  // reference gate refusing the save.
  it('unresolved preset alias does not fall back to targetVariable', () => {
    const doc = loadDoc();
    const preset = doc.theme.presets['ocean-blue'];
    preset.tokens.primary.$value = '{palette.color.nonexistent.999}';
    expect(preset.tokens.primary.targetVariable).toBe('--atom-palette-blue-600');

    const theme = AtomTokenSystem.fromDocument(doc).theme.getPreset('ocean-blue');
    expect(theme?.paletteBindings?.primary).toBeUndefined();
    expect(theme?.colors.primary).toBe('{palette.color.nonexistent.999}');
  });

  it('unresolved component alias does not fall back to targetVariable', () => {
    const doc = loadDoc();
    const binding =
      doc.components.button.variables.primary.tokens.background;
    binding.$value = '{theme.semantic.nonexistent}';
    expect(binding.targetVariable).toBe('--atom-color-primary');

    const system = AtomTokenSystem.fromDocument(doc);
    const detail = system.components.resolveBinding('button', 'primary', 'background');
    expect(detail?.targetVariable).toBe('');
    const studio = system.components
      .toStudioComponents()
      .find((c) => c.id === 'button');
    const variable = studio?.variables.find((v) => v.id === 'primary');
    expect(variable?.tokenBindings.background).toBe('{theme.semantic.nonexistent}');
  });

  it('committed SSOT targetVariable matches its $value alias everywhere', () => {
    const doc = loadDoc();
    const system = AtomTokenSystem.fromDocument(doc);
    const mismatches: string[] = [];
    const check = (where: string, leaf: any) => {
      if (!leaf?.$value || !leaf?.targetVariable) return;
      const derived = system.resolver.getVariableByPath(leaf.$value);
      if (derived && derived !== leaf.targetVariable) {
        mismatches.push(`${where}: $value=${leaf.$value} targetVariable=${leaf.targetVariable}`);
      }
    };
    for (const [id, preset] of Object.entries<any>(doc.theme.presets)) {
      for (const [key, leaf] of Object.entries<any>(preset.tokens || {})) {
        check(`preset ${id}.${key}`, leaf);
      }
    }
    for (const [comp, node] of Object.entries<any>(doc.components)) {
      for (const [varId, v] of Object.entries<any>(node.variables || {})) {
        for (const [prop, leaf] of Object.entries<any>(v.tokens || {})) {
          check(`component ${comp}.${varId}.${prop}`, leaf);
        }
      }
    }
    expect(mismatches).toEqual([]);
  });
});
