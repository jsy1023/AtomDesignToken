import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import {
  loadProjectRegistry,
  saveProjectRegistry,
} from '../lib/services/studioRegistryServer';
import { buildAtomManifest } from '../lib/services/atomManifest';

const REPO = path.resolve(__dirname, '..');

/** Consumer project whose SSOT button registration is mutated by `mutate`. */
function projectWithButton(mutate: (button: Record<string, any>) => void): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-ssot-reg-'));
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'components', 'ui'), { recursive: true });
  const doc = JSON.parse(fs.readFileSync(path.join(REPO, 'tokens', 'tokens.json'), 'utf-8'));
  mutate(doc.components.button);
  fs.writeFileSync(path.join(dir, 'tokens', 'tokens.json'), JSON.stringify(doc));
  fs.writeFileSync(path.join(dir, 'components', 'ui', 'Button.tsx'), 'export const Button = () => null;\n');
  return dir;
}

function specErrorText(dir: string): string {
  return loadProjectRegistry(dir).specErrors.flatMap((e) => e.errors).join(' ');
}

describe('SSOT component registration axes', () => {
  it('reports a duplicated type id instead of emitting it twice to the manifest/Figma set', () => {
    const dir = projectWithButton((button) => {
      button.types.push({ ...button.types[0], name: '가짜 솔리드' });
    });
    expect(specErrorText(dir)).toContain('duplicate type id "solid"');
  });

  it('reports a duplicated property key whose second default would silently win or vanish', () => {
    const dir = projectWithButton((button) => {
      button.properties.push({ ...button.properties[0], defaultPaletteId: '--atom-palette-blue-700' });
    });
    expect(specErrorText(dir)).toContain('duplicate property key "background"');
  });

  it('reports an unknown/duplicated supported status instead of teaching plans the typo', () => {
    const dir = projectWithButton((button) => {
      button.supportedStatuses = ['disabeld', 'disabeld'];
    });
    const errors = specErrorText(dir);
    expect(errors).toContain('unknown status "disabeld"');
    expect(errors).toContain('more than once');
  });

  it('reports an unknown variableRole instead of silently losing the semantic solid fill', () => {
    const dir = projectWithButton((button) => {
      button.variables.primary.variableRole = 'primray';
      button.variables.primary.variable.role = 'primray';
    });
    expect(specErrorText(dir)).toContain('unknown variableRole "primray"');
  });

  it('reports an unknown property category instead of emptying the studio token picker', () => {
    const dir = projectWithButton((button) => {
      button.properties[0].category = 'colour';
    });
    expect(specErrorText(dir)).toContain('unknown category "colour"');
  });

  it('reports an unknown component category instead of hiding it from studio category filters', () => {
    const dir = projectWithButton((button) => {
      button.category = 'Widgets';
    });
    expect(specErrorText(dir)).toContain('unknown component category "Widgets"');
  });

  it('reports empty types instead of silently inventing preset types into the SSOT', () => {
    const dir = projectWithButton((button) => {
      button.types = [];
    });
    expect(specErrorText(dir)).toContain('has no types');
  });

  it('reports empty variables instead of registering a component with no variant axis', () => {
    const dir = projectWithButton((button) => {
      button.variables = {};
    });
    expect(specErrorText(dir)).toContain('has no variables');
  });

  it('reports a non-kebab type id instead of emitting a broken CSS/Figma variant name', () => {
    const dir = projectWithButton((button) => {
      button.types[0].id = 'Solid Type';
    });
    expect(specErrorText(dir)).toContain('type id "Solid Type" must be lowercase kebab-case');
  });

  it('reports a non-kebab variable id instead of emitting a broken CSS selector', () => {
    const dir = projectWithButton((button) => {
      button.variables['Primary CTA'] = button.variables.primary;
      delete button.variables.primary;
    });
    expect(specErrorText(dir)).toContain('variable id "Primary CTA" must be lowercase kebab-case');
  });

  it('reports a non-camelCase property key instead of emitting a broken CSS variable', () => {
    const dir = projectWithButton((button) => {
      button.properties[0].key = 'background color';
    });
    expect(specErrorText(dir)).toContain('property key "background color" must be a camelCase');
  });

  it('reports a variable with no token bindings instead of registering an unstyled variant', () => {
    const dir = projectWithButton((button) => {
      button.variables.primary.tokens = {};
    });
    expect(specErrorText(dir)).toContain('variable "primary" has no token bindings');
  });

  it('reports a non-camelCase token binding key instead of emitting a broken CSS variable', () => {
    const dir = projectWithButton((button) => {
      button.variables.primary.tokens['background color'] =
        button.variables.primary.tokens.background;
      delete button.variables.primary.tokens.background;
    });
    expect(specErrorText(dir)).toContain(
      'variable "primary" token binding key "background color" must be a camelCase'
    );
  });

  it('reports a raw-value token binding instead of emitting var(#ff0000)', () => {
    const dir = projectWithButton((button) => {
      button.variables.primary.tokens.background = { $value: '#ff0000' };
    });
    expect(specErrorText(dir)).toContain(
      'variable "primary" token binding "background" "#ff0000" must be a CSS variable name'
    );
  });

  it('reports a malformed property defaultPaletteId instead of a broken studio default', () => {
    const dir = projectWithButton((button) => {
      button.properties[0].defaultPaletteId = 'blue-500';
    });
    expect(specErrorText(dir)).toContain(
      'property "background" defaultPaletteId "blue-500" must be a CSS variable name'
    );
  });

  it('reports a non-kebab component id instead of emitting a broken CSS class/plan id', () => {
    const dir = projectWithButton(() => {});
    const docPath = path.join(dir, 'tokens', 'tokens.json');
    const doc = JSON.parse(fs.readFileSync(docPath, 'utf-8'));
    doc.components['My Button'] = doc.components.button;
    delete doc.components.button;
    fs.writeFileSync(docPath, JSON.stringify(doc));
    expect(specErrorText(dir)).toContain(
      'component id "My Button" must be lowercase kebab-case'
    );
  });

  it('reports missing component name/category/description instead of a blank Figma set', () => {
    const dir = projectWithButton((button) => {
      button.name = '  ';
      delete button.category;
      button.$description = '';
    });
    const errors = specErrorText(dir);
    expect(errors).toContain('component "button" has no name');
    expect(errors).toContain('component "button" has no category');
    expect(errors).toContain('component "button" has no description');
  });

  it('reports blank type/variable names and property labels instead of blank studio/Figma labels', () => {
    const dir = projectWithButton((button) => {
      button.types[0].name = '';
      button.types[0].whenToUse = ' ';
      button.variables.primary.name = '';
      button.properties[0].label = '';
    });
    const errors = specErrorText(dir);
    expect(errors).toContain('component "button" type "solid" has no name');
    expect(errors).toContain('component "button" type "solid" has no whenToUse');
    expect(errors).toContain('component "button" variable "primary" has no name');
    expect(errors).toContain('component "button" property "background" has no label');
  });


  it('reports a string supportedStatuses instead of registering statuses as a string', () => {
    const dir = projectWithButton((button) => {
      button.supportedStatuses = 'disabled';
    });
    expect(specErrorText(dir)).toContain('supportedStatuses must be an array of statuses');
  });

  it('reports object-shaped types/properties instead of crashing the load gate', () => {
    const dir = projectWithButton((button) => {
      button.types = { solid: button.types[0] };
      button.properties = { background: button.properties[0] };
    });
    const errors = specErrorText(dir);
    expect(errors).toContain('types must be an array');
    expect(errors).toContain('properties must be an array');
  });

  it('refuses a studio save payload with non-array variables/statuses, writing nothing', () => {
    const dir = projectWithButton(() => {});
    const loaded = loadProjectRegistry(dir);
    const button = loaded.registry.components.find((c) => c.id === 'button')!;
    button.variables = { primary: button.variables[0] } as never;
    button.supportedStatuses = 'disabled' as never;
    const before = fs.readFileSync(path.join(dir, 'tokens', 'tokens.json'), 'utf-8');
    expect(() => saveProjectRegistry(dir, loaded.registry)).toThrow(/variables must be an array/);
    expect(fs.readFileSync(path.join(dir, 'tokens', 'tokens.json'), 'utf-8')).toBe(before);
  });


  it('builds the manifest without crashing so the gate report can print', () => {
    const dir = projectWithButton((button) => {
      button.types = { solid: button.types[0] };
      button.supportedStatuses = 'disabled';
    });
    const { registry, specErrors } = loadProjectRegistry(dir);
    expect(specErrors.length).toBeGreaterThan(0);
    const { manifest } = buildAtomManifest(dir, registry);
    const button = manifest.components.find((c) => c.id === 'button')!;
    expect(button.types).toEqual([]);
    expect(button.statuses).toEqual([]);
  });

  it('accepts the shipped registration unchanged', () => {
    expect(loadProjectRegistry(projectWithButton(() => {})).specErrors).toEqual([]);
  });

  it('refuses a studio save payload carrying the same defects, writing nothing', () => {
    const dir = projectWithButton(() => {});
    const loaded = loadProjectRegistry(dir);
    const button = loaded.registry.components.find((c) => c.id === 'button')!;
    button.types = [...(button.types ?? []), { ...(button.types ?? [])[0] }];
    button.supportedStatuses = ['disabeld' as never];
    const before = fs.readFileSync(path.join(dir, 'tokens', 'tokens.json'), 'utf-8');
    expect(() => saveProjectRegistry(dir, loaded.registry)).toThrow(/duplicate type id "solid"/);
    expect(fs.readFileSync(path.join(dir, 'tokens', 'tokens.json'), 'utf-8')).toBe(before);
  });
});
