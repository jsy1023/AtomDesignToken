import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { GALLERY_COMPONENTS } from '../lib/data/components';

// The component detail pages render propsSpec as the API contract. A prop
// or union value listed there that the installed component does not accept
// sends users (and AI agents reading the docs) to code that does not
// compile or silently does nothing, so every documented prop must exist
// in the component source and every documented union value must be one
// the source accepts.

const manifest = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), 'atom.manifest.json'), 'utf-8'),
) as { components: { id: string; sourcePath: string }[] };
const sourceById = new Map(manifest.components.map((c) => [c.id, c.sourcePath]));

// Native attributes inherited from React.HTMLAttributes /
// InputHTMLAttributes: valid props even though the component interface
// does not redeclare them.
const NATIVE_PROPS = new Set(['placeholder', 'rows', 'disabled', 'value', 'onChange', 'className']);

function unionValues(text: string): string[] {
  return [...text.matchAll(/'([^']+)'/g)].map((m) => m[1]);
}

/** All literal-union values the source accepts for one prop name. */
function sourceUnionFor(source: string, prop: string, sourceDir: string): string[] | null {
  const aliases = new Map<string, string[]>();
  const collectAliases = (text: string) => {
    for (const m of text.matchAll(/export type (\w+) =\s*((?:'[^']+'\s*\|\s*)+'[^']+')\s*;/g)) {
      aliases.set(m[1], unionValues(m[2]));
    }
  };
  collectAliases(source);
  // Shared aliases (e.g. AtomLocale from ./labels) are imported, not
  // declared in the component file; resolve them from the sibling module
  // so a documented 'ko' | 'en' | 'ja' is checked against the real union.
  for (const m of source.matchAll(/import\s*\{([^}]*)\}\s*from\s*'(\.[^']+)'/g)) {
    const imported = m[1]
      .split(',')
      .map((part) => part.trim().replace(/^type\s+/, '').split(/\s+as\s+/)[0].trim())
      .filter(Boolean);
    if (!imported.some((name) => /^[A-Z]/.test(name) && !aliases.has(name))) continue;
    for (const ext of ['.ts', '.tsx']) {
      try {
        collectAliases(fs.readFileSync(path.join(sourceDir, m[2] + ext), 'utf-8'));
        break;
      } catch {
        // Try the next extension; a missing module leaves the alias
        // unresolved and the documented union is reported as a problem.
      }
    }
  }
  const values = new Set<string>();
  let found = false;
  const field = new RegExp(`^\\s*'?${prop}'?\\??:\\s*([^;]+);`, 'gm');
  for (const m of source.matchAll(field)) {
    const decl = m[1].trim();
    if (decl.includes("'")) {
      found = true;
      for (const v of unionValues(decl)) values.add(v);
    } else {
      // Alias, optionally widened with `| (string & {})`; a plain
      // `string` prop accepts the documented values as guidance.
      const alias = decl.split('|')[0].trim();
      if (aliases.has(alias)) {
        found = true;
        for (const v of aliases.get(alias)!) values.add(v);
      } else if (alias === 'string') {
        return null;
      }
    }
  }
  return found ? [...values] : [];
}

describe('gallery propsSpec accuracy vs component source', () => {
  it('every documented prop exists in the component source', () => {
    const problems: string[] = [];
    for (const gallery of GALLERY_COMPONENTS) {
      const sourcePath = sourceById.get(gallery.id);
      if (!sourcePath) continue; // foundation entries have no component
      const source = fs.readFileSync(path.join(process.cwd(), sourcePath), 'utf-8');
      for (const prop of gallery.propsSpec ?? []) {
        if (NATIVE_PROPS.has(prop.name)) continue;
        // Sub-component props are documented as e.g. NavbarLink.active.
        const leaf = prop.name.split('.').pop()!;
        const declared = new RegExp(`^\\s*'?${leaf}'?\\??:`, 'm').test(source);
        if (!declared) problems.push(`${gallery.id}.${prop.name} not in ${sourcePath}`);
      }
    }
    expect(problems).toEqual([]);
  });

  it('every documented union value is accepted by the component', () => {
    const problems: string[] = [];
    for (const gallery of GALLERY_COMPONENTS) {
      const sourcePath = sourceById.get(gallery.id);
      if (!sourcePath) continue;
      const source = fs.readFileSync(path.join(process.cwd(), sourcePath), 'utf-8');
      for (const prop of gallery.propsSpec ?? []) {
        if (!prop.type.includes('|') || !prop.type.includes("'")) continue;
        const documented = unionValues(prop.type);
        // Sub-component props are documented as e.g. Layout.variant.
        const accepted = sourceUnionFor(
          source,
          prop.name.split('.').pop()!,
          path.dirname(path.join(process.cwd(), sourcePath)),
        );
        if (accepted === null) continue;
        if (accepted.length === 0) {
          problems.push(`${gallery.id}.${prop.name}: documented ${documented.join('/')} but source has no such union`);
          continue;
        }
        for (const value of documented) {
          if (!accepted.includes(value)) {
            problems.push(`${gallery.id}.${prop.name}: '${value}' not accepted (source: ${accepted.join('/')})`);
          }
        }
      }
    }
    expect(problems).toEqual([]);
  });
});
