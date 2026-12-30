import fs from 'fs';
import path from 'path';
import type {
  AtomComponentSubmissionSpec,
  ComponentInteractiveStatus,
  ComponentPropertySpec,
  ComponentTypeSpec,
  ComponentVariable,
} from '../data/studioData';
import { nearestName } from '../../packages/figma-plugin/src/nameSuggestion';
import { decodeAuthoredText } from '../../packages/figma-plugin/src/strictJson';
import { semanticSolidFill } from './semanticSolidFill';
import { visualTraitCssValue } from './cssValueSafety';
import { reservedUiModuleFile } from './uiSupportModules';

export { semanticSolidFill } from './semanticSolidFill';

const VALID_CATEGORIES = new Set(['Form', 'Layout', 'Feedback', 'Navigation', 'Data']);
// No trailing or consecutive hyphens: "evil-" and "evil--chip" used to
// pass as distinct ids yet scaffold to the same PascalCase file as
// "evil"/"evil-chip", so the second registration silently pointed at
// the first component's file behind a success result.
export const KEBAB_ID_RE = /^[a-z](?:[a-z0-9]|-(?=[a-z0-9])){0,62}$/;
// Type/variable ids are interpolated into the generated TSX string
// literals, CSS class selectors, and custom-property names, and binding
// values into `var(...)` declarations. Without a format check an id like
// `soft'; evil(); //` or a binding value closing the declaration passed
// validation and injected arbitrary code/CSS into the designer's project
// while submit reported success.
const BINDING_KEY_RE = /^[A-Za-z][A-Za-z0-9]{0,62}$/;
const CSS_VAR_NAME_RE = /^--[A-Za-z0-9][A-Za-z0-9-_]{0,127}$/;
// Every field the submission spec actually reads. Anything else used to be
// dropped silently: a lowercase "componentcode" typo registered the
// generated scaffold while the author's code vanished, still reporting
// success. Unknown keys now fail with a did-you-mean, like plan requests.
const SPEC_KEYS = [
  'id',
  'name',
  'category',
  'description',
  'types',
  'properties',
  'variables',
  'supportedStatuses',
  'componentCode',
  'overwriteCode',
  'customCss',
  'docs',
];
const VALID_STATUSES = ['default', 'hover', 'active', 'focus', 'disabled', 'loading'];
const VALID_VARIABLE_ROLES = [
  'primary',
  'secondary',
  'danger',
  'warning',
  'success',
  'info',
  'outline',
  'ghost',
];
const VALID_PROPERTY_CATEGORIES = ['color', 'radius', 'spacing', 'size', 'typography'];
// Nested spec objects get the same unknown-key treatment as the top
// level: a typo'd "variableRoles" or "catgory" used to be dropped while
// the field it meant fell back to a default (no semantic role, category
// "color"), so submit reported success on a different component than
// the author declared. typeBindings is a real variable field the CSS
// compiler reads, so it is accepted and preserved below instead of
// being silently discarded.
const TYPE_KEYS = ['id', 'name', 'description', 'whenToUse', 'whenToUseEn', 'antiPattern', 'visualTraits'];
const VISUAL_TRAIT_KEYS = ['hasBorder', 'hasBackground', 'borderRadius', 'shadow'];
const VARIABLE_KEYS = [
  'id',
  'name',
  'description',
  'variableRole',
  'supportedStatuses',
  'tokenBindings',
  'typeBindings',
];
const PROPERTY_KEYS = ['key', 'label', 'category', 'defaultPaletteId'];
const DOCS_KEYS = ['useCases', 'usagePatterns', 'propsSpec'];
const PROPS_SPEC_KEYS = ['name', 'type', 'defaultValue', 'description'];

function checkUnknownKeys(
  obj: Record<string, unknown>,
  allowed: string[],
  field: string,
  errors: string[]
): void {
  for (const key of Object.keys(obj)) {
    if (!allowed.includes(key)) {
      const near = nearestName(key, allowed);
      errors.push(
        `Unknown field "${key}" in ${field}.${near ? ` Did you mean "${near}"?` : ''} Allowed fields: ${allowed.join(', ')}.`
      );
    }
  }
}

function checkOptionalStrings(
  obj: Record<string, unknown>,
  fields: string[],
  field: string,
  errors: string[]
): void {
  for (const name of fields) {
    if (obj[name] !== undefined && typeof obj[name] !== 'string') {
      errors.push(`Field "${field}.${name}" must be a string.`);
    }
  }
}

/** Validates a supportedStatuses value; returns the accepted list or undefined. */
function checkStatuses(
  value: unknown,
  field: string,
  errors: string[]
): ComponentInteractiveStatus[] | undefined {
  if (value === undefined) return undefined;
  if (!Array.isArray(value)) {
    errors.push(`Field "${field}" must be an array of statuses (${VALID_STATUSES.join(', ')}).`);
    return undefined;
  }
  const seen = new Set<string>();
  for (const status of value) {
    if (typeof status !== 'string' || !VALID_STATUSES.includes(status)) {
      const near = typeof status === 'string' ? nearestName(status, VALID_STATUSES) : null;
      errors.push(
        `Field "${field}" has unknown status "${String(status)}" (allowed: ${VALID_STATUSES.join(', ')}).${near ? ` Did you mean "${near}"?` : ''}`
      );
    } else if (seen.has(status)) {
      errors.push(`Field "${field}" lists status "${status}" more than once.`);
    }
    seen.add(String(status));
  }
  return value as ComponentInteractiveStatus[];
}

/**
 * Converts a kebab-case component ID (e.g. 'rating-chip') into PascalCase (e.g. 'RatingChip').
 */
export function toPascalCase(kebabId: string): string {
  return (kebabId || '')
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
}

/**
 * Converts PascalCase or camelCase file basename (e.g. 'TokenSelect') into kebab-case ('token-select').
 */
export function toKebabCase(name: string): string {
  return (name || '')
    .replace(/\.tsx?$/i, '')
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/[_\s]+/g, '-')
    .toLowerCase()
    // Derived ids must satisfy KEBAB_ID_RE: a file like Foo--Bar.tsx or
    // Foo-.tsx otherwise yields an id submit rejects (and that collides
    // with foo-bar/foo on the same PascalCase file).
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * True when componentCode provides the registered component as a named
 * value export. The barrel re-exports the scaffolded file with
 * `export *`, which carries only the names the code actually exports
 * and never a default export, so code exporting a different name (or
 * only `export default`) registered behind a success result while
 * importing the registered name failed to build. A commented-out or
 * quoted export, and a type-only export, do not count.
 */
/** Blank comments and string/template literals (length and newlines
 * preserved) so export detection only sees real code: a sample
 * `"export function Shell"` string or a commented-out export is not
 * an export a generated import can bind to. */
function maskCommentsAndStrings(code: string): string {
  return code.replace(
    /("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`)|\/\/[^\n]*|\/\*[\s\S]*?\*\//g,
    (match) => match.replace(/[^\n]/g, ' '),
  );
}

export function componentCodeExportsName(code: string, pascalName: string): boolean {
  const stripped = maskCommentsAndStrings(code);
  const declaration = new RegExp(
    `(?:^|[;\\n}])\\s*export\\s+(?:async\\s+function|function|abstract\\s+class|class|const|let|var)\\s+${pascalName}\\b`,
  );
  if (declaration.test(stripped)) return true;
  if (new RegExp(`(?:^|[;\\n}])\\s*export\\s+\\*\\s+as\\s+${pascalName}\\b`).test(stripped)) {
    return true;
  }
  for (const list of stripped.matchAll(/(?:^|[;\n}])\s*export\s*\{([^}]*)\}/g)) {
    for (const entry of list[1].split(',')) {
      const parts = entry.trim().split(/\s+as\s+/);
      const exported = (parts[1] ?? parts[0]).trim();
      // `export { type RatingChip }` exports no value to import.
      if (exported === pascalName && !/^type\s/.test(parts[0].trim())) return true;
    }
  }
  return false;
}

/**
 * PascalCase named value exports a file actually provides
 * (`export function HTMLCard`, `export { PriceCard as Card }`,
 * `export * as Shell`). Type-only exports, *Props names, and the
 * default export are not named exports a generated import can bind.
 * An acronym name does not survive the id round-trip (HTMLCard ->
 * htmlcard -> Htmlcard), so callers that need the identifier must
 * read it from the source instead of reconstructing it from the id.
 */
export function componentCodeExportNames(code: string): string[] {
  const stripped = maskCommentsAndStrings(code);
  const names: string[] = [];
  const add = (name: string | undefined) => {
    if (!name || !/^[A-Z][A-Za-z0-9]*$/.test(name) || /Props$/.test(name)) return;
    if (!names.includes(name)) names.push(name);
  };
  for (const match of stripped.matchAll(
    /(?:^|[;\n}])\s*export\s+(?:async\s+function|function|abstract\s+class|class|const|let|var)\s+([A-Z][A-Za-z0-9]*)/g,
  )) add(match[1]);
  for (const match of stripped.matchAll(
    /(?:^|[;\n}])\s*export\s+\*\s+as\s+([A-Z][A-Za-z0-9]*)/g,
  )) add(match[1]);
  for (const list of stripped.matchAll(/(?:^|[;\n}])\s*export\s*\{([^}]*)\}/g)) {
    for (const entry of list[1].split(',')) {
      const parts = entry.trim().split(/\s+as\s+/);
      if (/^type\s/.test(parts[0].trim())) continue;
      add((parts[1] ?? parts[0]).trim());
    }
  }
  return names;
}

/**
 * The component a file default-exports, when it default-exports one:
 * `{ name }` for `export default function Shell`, `export default
 * Shell`, `export { Shell as default }`, `export default
 * memo(Shell)`; `{ name: null }` for an anonymous component default
 * (`export default () => ...`, identity then comes from the file
 * name); null when there is no component default export (a
 * default-exported config object, a re-export, or only a
 * commented/quoted sample). Consumer projects commonly write local
 * components this way, so discovery must register them and plan
 * codegen must default-import them instead of skipping the file or
 * demanding a named export the designer never wrote.
 */
export function componentCodeDefaultExport(
  code: string,
): { name: string | null } | null {
  const stripped = maskCommentsAndStrings(code);
  const pascal = (name: string | undefined): string | null =>
    name && /^[A-Z][A-Za-z0-9]*$/.test(name) && !/Props$/.test(name) ? name : null;
  // export { Shell as default } (not a re-export from another module)
  for (const list of stripped.matchAll(
    /(?:^|[;\n}])\s*export\s*\{([^}]*)\}(?!\s*from)/g,
  )) {
    for (const entry of list[1].split(',')) {
      const parts = entry.trim().split(/\s+as\s+/);
      if ((parts[1] ?? '').trim() === 'default' && !/^type\s/.test(parts[0].trim())) {
        return { name: pascal(parts[0].trim()) };
      }
    }
  }
  const decl = stripped.match(
    /(?:^|[;\n}])\s*export\s+default\s+(?:async\s+function|function|abstract\s+class|class)\s+([A-Za-z_$][A-Za-z0-9_$]*)/,
  );
  if (decl) return { name: pascal(decl[1]) };
  const wrapped = stripped.match(
    /(?:^|[;\n}])\s*export\s+default\s+(?:React\.)?(?:memo|forwardRef)\s*\(\s*(?:(?:async\s+)?function\s+([A-Za-z_$][A-Za-z0-9_$]*)|([A-Za-z_$][A-Za-z0-9_$]*)\s*[,)])/,
  );
  if (wrapped) return { name: pascal(wrapped[1] ?? wrapped[2]) };
  const identifier = stripped.match(
    /(?:^|[;\n}])\s*export\s+default\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*(?:;|\n|$)/,
  );
  if (identifier) return { name: pascal(identifier[1]) };
  // Anonymous component defaults: identity comes from the file name.
  if (
    /(?:^|[;\n}])\s*export\s+default\s+(?:(?:async\s+)?function\s*\(|(?:React\.)?(?:memo|forwardRef)\s*\(|(?:async\s*)?\([^)]*\)\s*=>|[A-Za-z_$][A-Za-z0-9_$]*\s*=>)/.test(
      stripped,
    )
  ) {
    return { name: null };
  }
  return null;
}

export function validateSubmissionSpec(
  raw: unknown
): { valid: true; spec: AtomComponentSubmissionSpec } | { valid: false; errors: string[] } {
  const errors: string[] = [];
  if (!raw || typeof raw !== 'object') {
    return { valid: false, errors: ['Submission payload must be a JSON object.'] };
  }

  const obj = raw as Record<string, unknown>;
  for (const key of Object.keys(obj)) {
    if (!SPEC_KEYS.includes(key)) {
      const near = nearestName(key, SPEC_KEYS);
      errors.push(
        `Unknown field "${key}" in submission spec.${near ? ` Did you mean "${near}"?` : ''} Allowed fields: ${SPEC_KEYS.join(', ')}.`
      );
    }
  }
  const id = typeof obj.id === 'string' ? obj.id.trim().toLowerCase() : '';
  const name = typeof obj.name === 'string' ? obj.name.trim() : '';
  const category = typeof obj.category === 'string' ? obj.category.trim() : '';
  const description = typeof obj.description === 'string' ? obj.description.trim() : '';

  if (!id || !KEBAB_ID_RE.test(id)) {
    errors.push('Field "id" must be lowercase kebab-case starting with a letter (e.g. "rating-chip").');
  } else {
    const reserved = reservedUiModuleFile(id);
    if (reserved) {
      errors.push(
        `Component id "${id}" is reserved: it would scaffold components/ui/${toPascalCase(id)}.tsx beside ` +
          `the sibling module components/ui/${reserved}, and extensionless imports (the barrel's ` +
          `'./${toPascalCase(id)}') resolve ${reserved} first, so the component would never be exported. ` +
          `Choose a distinct id (e.g. "${id}-panel").`
      );
    }
  }
  if (!name) {
    errors.push('Field "name" is required (e.g. "Rating Chip (별점 평가 칩)").');
  }
  if (!VALID_CATEGORIES.has(category)) {
    errors.push('Field "category" must be one of: Form, Layout, Feedback, Navigation, Data.');
  }
  if (!description) {
    errors.push('Field "description" is required.');
  }

  const rawTypes = Array.isArray(obj.types) ? obj.types : [];
  if (rawTypes.length === 0) {
    errors.push('Field "types" must be a non-empty array declaring at least one Type (e.g. solid, soft, outlined).');
  }
  const seenTypeIds = new Set<string>();
  const types: ComponentTypeSpec[] = rawTypes.map((item, idx) => {
    const t = (item && typeof item === 'object' && !Array.isArray(item) ? item : {}) as Record<
      string,
      unknown
    >;
    checkUnknownKeys(t, TYPE_KEYS, `types[${idx}]`, errors);
    checkOptionalStrings(t, ['description', 'whenToUseEn', 'antiPattern'], `types[${idx}]`, errors);
    let visualTraits: ComponentTypeSpec['visualTraits'];
    if (t.visualTraits !== undefined) {
      if (!t.visualTraits || typeof t.visualTraits !== 'object' || Array.isArray(t.visualTraits)) {
        errors.push(`types[${idx}].visualTraits must be an object.`);
      } else {
        const vt = t.visualTraits as Record<string, unknown>;
        checkUnknownKeys(vt, VISUAL_TRAIT_KEYS, `types[${idx}].visualTraits`, errors);
        for (const flag of ['hasBorder', 'hasBackground'] as const) {
          if (vt[flag] !== undefined && typeof vt[flag] !== 'boolean') {
            errors.push(`types[${idx}].visualTraits.${flag} must be a boolean.`);
          }
        }
        checkOptionalStrings(vt, ['borderRadius', 'shadow'], `types[${idx}].visualTraits`, errors);
        // A bare word that is not a token scale name ("banana",
        // "elevated") used to register behind success and emit an
        // invalid declaration (`border-radius: banana;`) browsers
        // silently drop. Scale names ("full", "sm"), --variable names,
        // var()/calc() and raw CSS values stay accepted and are
        // normalized at CSS emission.
        for (const kind of ['borderRadius', 'shadow'] as const) {
          const trait = vt[kind];
          if (typeof trait === 'string' && trait.trim() && visualTraitCssValue(kind, trait) === null) {
            errors.push(
              `types[${idx}].visualTraits.${kind} ${JSON.stringify(trait)} is not a usable CSS value: ` +
                (kind === 'borderRadius'
                  ? 'use a radius scale name (none, xs, sm, md, lg, xl, 2xl, full), a --variable name, var()/calc(), or a CSS length.'
                  : 'use "none", a shadow scale name (sm, md, lg, xl), a --variable name, var()/calc(), or a raw box-shadow value.')
            );
          }
        }
        visualTraits = {
          ...(typeof vt.hasBorder === 'boolean' ? { hasBorder: vt.hasBorder } : {}),
          ...(typeof vt.hasBackground === 'boolean' ? { hasBackground: vt.hasBackground } : {}),
          ...(typeof vt.borderRadius === 'string' && vt.borderRadius.trim()
            ? { borderRadius: vt.borderRadius.trim() }
            : {}),
          ...(typeof vt.shadow === 'string' && vt.shadow.trim() ? { shadow: vt.shadow.trim() } : {}),
        };
      }
    }
    const tId = typeof t.id === 'string' ? t.id.trim().toLowerCase() : '';
    const tName = typeof t.name === 'string' ? t.name.trim() : '';
    const whenToUse = typeof t.whenToUse === 'string' ? t.whenToUse.trim() : '';
    if (!tId) errors.push(`types[${idx}].id is required.`);
    else if (!KEBAB_ID_RE.test(tId)) {
      errors.push(`types[${idx}].id "${tId}" must be lowercase kebab-case starting with a letter (e.g. "soft").`);
    }
    // Duplicate ids collapse in the generated union/CSS, so the second
    // declaration would silently never take effect.
    if (tId && seenTypeIds.has(tId)) {
      errors.push(`types[${idx}].id "${tId}" is a duplicate of an earlier type id.`);
    }
    seenTypeIds.add(tId);
    if (!tName) errors.push(`types[${idx}].name is required.`);
    if (!whenToUse) errors.push(`types[${idx}].whenToUse is required.`);
    return {
      id: tId || `type-${idx + 1}`,
      name: tName || tId || `Type ${idx + 1}`,
      description: typeof t.description === 'string' ? t.description.trim() : '',
      whenToUse: whenToUse || '일반적인 화면 배치에 사용합니다.',
      ...(typeof t.whenToUseEn === 'string' ? { whenToUseEn: t.whenToUseEn } : {}),
      ...(typeof t.antiPattern === 'string' ? { antiPattern: t.antiPattern } : {}),
      ...(visualTraits ? { visualTraits } : {}),
    };
  });

  const rawVariables = Array.isArray(obj.variables) ? obj.variables : [];
  if (rawVariables.length === 0) {
    errors.push('Field "variables" must be a non-empty array declaring at least one semantic Variable.');
  }
  const seenVariableIds = new Set<string>();
  const variables: ComponentVariable[] = rawVariables.map((item, idx) => {
    const v = (item && typeof item === 'object' && !Array.isArray(item) ? item : {}) as Record<
      string,
      unknown
    >;
    checkUnknownKeys(v, VARIABLE_KEYS, `variables[${idx}]`, errors);
    checkOptionalStrings(v, ['description'], `variables[${idx}]`, errors);
    const vId = typeof v.id === 'string' ? v.id.trim().toLowerCase() : '';
    const vName = typeof v.name === 'string' ? v.name.trim() : '';
    const rawBindings =
      v.tokenBindings && typeof v.tokenBindings === 'object' && !Array.isArray(v.tokenBindings)
        ? (v.tokenBindings as Record<string, unknown>)
        : null;
    if (!vId) errors.push(`variables[${idx}].id is required.`);
    else if (!KEBAB_ID_RE.test(vId)) {
      errors.push(`variables[${idx}].id "${vId}" must be lowercase kebab-case starting with a letter (e.g. "primary").`);
    }
    if (vId && seenVariableIds.has(vId)) {
      errors.push(`variables[${idx}].id "${vId}" is a duplicate of an earlier variable id.`);
    }
    seenVariableIds.add(vId);
    if (!vName) errors.push(`variables[${idx}].name is required.`);
    if (!rawBindings || Object.keys(rawBindings).length === 0) {
      errors.push(`variables[${idx}].tokenBindings must include at least one CSS token mapping.`);
    }
    if (
      v.variableRole !== undefined &&
      (typeof v.variableRole !== 'string' || !VALID_VARIABLE_ROLES.includes(v.variableRole))
    ) {
      const near =
        typeof v.variableRole === 'string' ? nearestName(v.variableRole, VALID_VARIABLE_ROLES) : null;
      errors.push(
        `variables[${idx}].variableRole "${String(v.variableRole)}" is not a known role (allowed: ${VALID_VARIABLE_ROLES.join(', ')}).${near ? ` Did you mean "${near}"?` : ''}`
      );
    }
    const variableStatuses = checkStatuses(
      v.supportedStatuses,
      `variables[${idx}].supportedStatuses`,
      errors
    );

    const tokenBindings: Record<string, string> = {};
    if (rawBindings) {
      for (const [k, val] of Object.entries(rawBindings)) {
        if (!BINDING_KEY_RE.test(k)) {
          errors.push(
            `variables[${idx}].tokenBindings key "${k}" must be a camelCase property name (e.g. "background", "textColor").`
          );
        } else if (typeof val === 'string' && CSS_VAR_NAME_RE.test(val.trim())) {
          tokenBindings[k] = val.trim();
        } else if (typeof val === 'string' && val.trim()) {
          errors.push(
            `variables[${idx}].tokenBindings.${k} "${val.trim()}" must be a CSS variable name (e.g. "--atom-color-primary").`
          );
        } else {
          // A non-string value used to be dropped, which could empty the
          // whole binding map while validation still passed.
          errors.push(
            `variables[${idx}].tokenBindings.${k} must be a non-empty CSS variable id string (e.g. "--atom-color-primary").`
          );
        }
      }
    }

    // Type-scoped bindings the CSS compiler emits per declared type.
    // They used to be dropped here, so a solid surface bound through
    // typeBindings silently rendered with the soft/default fill behind
    // a successful submit. A binding for an undeclared type id would
    // compile to a selector that never matches, so reject it too.
    let typeBindings: Record<string, Record<string, string>> | undefined;
    if (v.typeBindings !== undefined) {
      if (!v.typeBindings || typeof v.typeBindings !== 'object' || Array.isArray(v.typeBindings)) {
        errors.push(`variables[${idx}].typeBindings must be an object keyed by type id.`);
      } else {
        typeBindings = {};
        for (const [typeId, rawTypeBindings] of Object.entries(
          v.typeBindings as Record<string, unknown>
        )) {
          const field = `variables[${idx}].typeBindings.${typeId}`;
          if (!seenTypeIds.has(typeId)) {
            const near = nearestName(typeId, [...seenTypeIds]);
            errors.push(
              `${field} names undeclared type "${typeId}" (declared: ${[...seenTypeIds].join(', ')}).${near ? ` Did you mean "${near}"?` : ''}`
            );
            continue;
          }
          if (
            !rawTypeBindings ||
            typeof rawTypeBindings !== 'object' ||
            Array.isArray(rawTypeBindings) ||
            Object.keys(rawTypeBindings).length === 0
          ) {
            errors.push(`${field} must include at least one CSS token mapping.`);
            continue;
          }
          const bindings: Record<string, string> = {};
          for (const [k, val] of Object.entries(rawTypeBindings as Record<string, unknown>)) {
            if (!BINDING_KEY_RE.test(k)) {
              errors.push(
                `${field} key "${k}" must be a camelCase property name (e.g. "background", "textColor").`
              );
            } else if (typeof val === 'string' && CSS_VAR_NAME_RE.test(val.trim())) {
              bindings[k] = val.trim();
            } else {
              errors.push(
                `${field}.${k} must be a CSS variable name (e.g. "--atom-color-primary").`
              );
            }
          }
          if (Object.keys(bindings).length > 0) typeBindings[typeId] = bindings;
        }
        if (Object.keys(typeBindings).length === 0) typeBindings = undefined;
      }
    }

    return {
      id: vId || `var-${idx + 1}`,
      name: vName || vId || `Variable ${idx + 1}`,
      description: typeof v.description === 'string' ? v.description.trim() : '',
      ...(typeof v.variableRole === 'string'
        ? { variableRole: v.variableRole as ComponentVariable['variableRole'] }
        : {}),
      ...(variableStatuses ? { supportedStatuses: variableStatuses } : {}),
      tokenBindings,
      ...(typeBindings ? { typeBindings } : {}),
    };
  });

  // Malformed properties used to be coerced (category "colour" became
  // "color", non-objects vanished) instead of reported.
  let properties: ComponentPropertySpec[] | undefined;
  if (obj.properties !== undefined) {
    if (!Array.isArray(obj.properties)) {
      errors.push('Field "properties" must be an array of property specs.');
    } else {
      const seenPropertyKeys = new Set<string>();
      properties = obj.properties.map((item, idx) => {
        const p = (item && typeof item === 'object' ? item : null) as Record<
          string,
          unknown
        > | null;
        if (!p) {
          errors.push(`properties[${idx}] must be an object with key/label/category/defaultPaletteId.`);
          return {
            key: 'background',
            label: 'Property',
            category: 'color' as ComponentPropertySpec['category'],
            defaultPaletteId: '--atom-color-primary',
          };
        }
        checkUnknownKeys(p, PROPERTY_KEYS, `properties[${idx}]`, errors);
        if (typeof p.key === 'string' && p.key.trim()) {
          // Duplicate keys collapse in the category lookup and the
          // studio picker, so the second declaration never takes effect.
          if (seenPropertyKeys.has(p.key.trim())) {
            errors.push(`properties[${idx}].key "${p.key.trim()}" is a duplicate of an earlier property key.`);
          }
          seenPropertyKeys.add(p.key.trim());
        }
        for (const field of ['key', 'label', 'defaultPaletteId'] as const) {
          if (p[field] !== undefined && (typeof p[field] !== 'string' || !(p[field] as string).trim())) {
            errors.push(`properties[${idx}].${field} must be a non-empty string.`);
          }
        }
        if (typeof p.key === 'string' && p.key.trim() && !BINDING_KEY_RE.test(p.key.trim())) {
          errors.push(`properties[${idx}].key "${p.key.trim()}" must be a camelCase property name (e.g. "background").`);
        }
        if (
          typeof p.defaultPaletteId === 'string' &&
          p.defaultPaletteId.trim() &&
          !CSS_VAR_NAME_RE.test(p.defaultPaletteId.trim())
        ) {
          errors.push(
            `properties[${idx}].defaultPaletteId "${p.defaultPaletteId.trim()}" must be a CSS variable name (e.g. "--atom-palette-blue-600").`
          );
        }
        if (
          p.category !== undefined &&
          (typeof p.category !== 'string' || !VALID_PROPERTY_CATEGORIES.includes(p.category))
        ) {
          const near =
            typeof p.category === 'string' ? nearestName(p.category, VALID_PROPERTY_CATEGORIES) : null;
          errors.push(
            `properties[${idx}].category "${String(p.category)}" is not a known category (allowed: ${VALID_PROPERTY_CATEGORIES.join(', ')}).${near ? ` Did you mean "${near}"?` : ''}`
          );
        }
        return {
          key: typeof p.key === 'string' && p.key.trim() ? p.key.trim() : 'background',
          label:
            typeof p.label === 'string' && p.label.trim()
              ? p.label.trim()
              : typeof p.key === 'string' && p.key.trim()
                ? p.key.trim()
                : 'Property',
          category: (VALID_PROPERTY_CATEGORIES.includes(String(p.category))
            ? p.category
            : 'color') as ComponentPropertySpec['category'],
          defaultPaletteId:
            typeof p.defaultPaletteId === 'string' && p.defaultPaletteId.trim()
              ? p.defaultPaletteId.trim()
              : '--atom-color-primary',
        };
      });
    }
  }

  const supportedStatuses = checkStatuses(obj.supportedStatuses, 'supportedStatuses', errors);
  // Wrong-typed optional fields used to be ignored, so e.g. a numeric
  // componentCode registered the scaffold as if no code was supplied.
  for (const field of ['componentCode', 'customCss'] as const) {
    if (obj[field] !== undefined && typeof obj[field] !== 'string') {
      errors.push(`Field "${field}" must be a string.`);
    }
  }
  if (
    typeof obj.componentCode === 'string' &&
    obj.componentCode.trim() &&
    KEBAB_ID_RE.test(id) &&
    !componentCodeExportsName(obj.componentCode, toPascalCase(id))
  ) {
    errors.push(
      `Field "componentCode" must export the registered component as a named export ` +
        `"${toPascalCase(id)}" (e.g. "export function ${toPascalCase(id)}() { ... }"); ` +
        'the barrel re-export does not carry a default export or a differently named one, ' +
        `so importing { ${toPascalCase(id)} } would fail after a successful submit.`
    );
  }
  if (obj.overwriteCode !== undefined && typeof obj.overwriteCode !== 'boolean') {
    errors.push('Field "overwriteCode" must be a boolean.');
  }
  let docs: AtomComponentSubmissionSpec['docs'];
  if (obj.docs !== undefined) {
    if (!obj.docs || typeof obj.docs !== 'object' || Array.isArray(obj.docs)) {
      errors.push('Field "docs" must be an object.');
    } else {
      const rawDocs = obj.docs as Record<string, unknown>;
      checkUnknownKeys(rawDocs, DOCS_KEYS, 'docs', errors);
      docs = {};
      for (const field of ['useCases', 'usagePatterns'] as const) {
        const value = rawDocs[field];
        if (value === undefined) continue;
        if (!Array.isArray(value) || value.some((entry) => typeof entry !== 'string')) {
          errors.push(`Field "docs.${field}" must be an array of strings.`);
        } else {
          docs[field] = value as string[];
        }
      }
      if (rawDocs.propsSpec !== undefined) {
        if (!Array.isArray(rawDocs.propsSpec)) {
          errors.push('Field "docs.propsSpec" must be an array of prop specs.');
        } else {
          docs.propsSpec = rawDocs.propsSpec.map((item, idx) => {
            const entry = (
              item && typeof item === 'object' && !Array.isArray(item) ? item : {}
            ) as Record<string, unknown>;
            checkUnknownKeys(entry, PROPS_SPEC_KEYS, `docs.propsSpec[${idx}]`, errors);
            const prop: Record<string, string> = {};
            for (const field of PROPS_SPEC_KEYS) {
              if (typeof entry[field] !== 'string' || !(entry[field] as string).trim()) {
                errors.push(`docs.propsSpec[${idx}].${field} must be a non-empty string.`);
                prop[field] = '';
              } else {
                prop[field] = (entry[field] as string).trim();
              }
            }
            return prop as { name: string; type: string; defaultValue: string; description: string };
          });
        }
      }
    }
  }

  // A binding key outside the default property set and the declared
  // properties compiles to a CSS variable nothing reads: the scaffold
  // only consumes background/textColor/borderColor/borderRadius and
  // the studio picker only exposes declared properties, so a typo'd
  // "backgroun" registered behind a success result while the surface
  // kept its fallback color. Declare custom keys in properties (with
  // a category), or reference the generated variable from
  // componentCode/customCss.
  const declaredBindingKeys = [
    'background',
    'textColor',
    'borderColor',
    'borderRadius',
    'paddingX',
    'paddingY',
    ...(properties ?? []).map((p) => p.key),
  ];
  const customCodeText = [obj.componentCode, obj.customCss]
    .filter((value): value is string => typeof value === 'string')
    .join('\n');
  const checkBindingKey = (field: string, key: string, variableId: string) => {
    if (declaredBindingKeys.includes(key)) return;
    if (customCodeText.includes(`--atom-${id}-${variableId}-${key}`)) return;
    const near = nearestName(key, declaredBindingKeys);
    errors.push(
      `${field} names undeclared binding key "${key}", which compiles to a CSS variable ` +
        `nothing reads.${near ? ` Did you mean "${near}"?` : ''} ` +
        `Declare it in "properties" with a category, or use one of: ${declaredBindingKeys.join(', ')}.`
    );
  };
  variables.forEach((variable, idx) => {
    for (const key of Object.keys(variable.tokenBindings)) {
      checkBindingKey(`variables[${idx}].tokenBindings`, key, variable.id);
    }
    for (const [typeId, bindings] of Object.entries(variable.typeBindings ?? {})) {
      for (const key of Object.keys(bindings)) {
        checkBindingKey(`variables[${idx}].typeBindings.${typeId}`, key, variable.id);
      }
    }
  });

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    spec: {
      id,
      name,
      category: category as AtomComponentSubmissionSpec['category'],
      description,
      types,
      ...(properties && properties.length > 0 ? { properties } : {}),
      variables,
      ...(supportedStatuses ? { supportedStatuses } : {}),
      ...(typeof obj.componentCode === 'string' && obj.componentCode.trim()
        ? { componentCode: obj.componentCode }
        : {}),
      ...(typeof obj.overwriteCode === 'boolean' ? { overwriteCode: obj.overwriteCode } : {}),
      ...(typeof obj.customCss === 'string' && obj.customCss.trim()
        ? { customCss: obj.customCss }
        : {}),
      ...(docs ? { docs } : {}),
    },
  };
}

/**
 * Generates an accessible, CSS-token-driven React component implementing AtomSystem's
 * invariant [Type · Variable · Status] 3-tier architecture.
 */
export function generateComponentTsx(spec: AtomComponentSubmissionSpec): string {
  const pascalName = toPascalCase(spec.id);
  const typeUnion = spec.types.map((t) => `'${t.id}'`).join(' | ');
  const varUnion = spec.variables.map((v) => `'${v.id}'`).join(' | ');
  const defaultType = spec.types[0]?.id || 'solid';
  const defaultVar = spec.variables[0]?.id || 'primary';
  // Solid fills come from each variable's semantic role; without this
  // the scaffold rendered solid exactly like soft (the soft tint),
  // while plan validation happily accepted componentType="solid".
  const solidFillEntries = spec.variables
    .map((v) => {
      const fill = semanticSolidFill(v.variableRole);
      return fill
        ? `  '${v.id}': { background: 'var(${fill.background})', color: 'var(${fill.color})' },`
        : null;
    })
    .filter((line): line is string => line !== null);
  const solidFillsBlock =
    solidFillEntries.length > 0
      ? `\nconst SOLID_FILLS: Record<string, { background: string; color: string }> = {\n${solidFillEntries.join('\n')}\n};\n`
      : '';

  return `'use client';

import React from 'react';

type ComponentInteractiveStatus =
  | 'default'
  | 'hover'
  | 'active'
  | 'focus'
  | 'disabled'
  | 'loading';

export type ${pascalName}Type = ${typeUnion} | (string & {});
export type ${pascalName}Variable = ${varUnion} | (string & {});

export interface ${pascalName}Props extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  componentType?: ${pascalName}Type;
  variant?: ${pascalName}Variable;
  variable?: ${pascalName}Variable;
  status?: ComponentInteractiveStatus;
  size?: 'sm' | 'md' | 'lg';
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  title?: React.ReactNode;
  description?: React.ReactNode;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'atom-u-text-xs atom-u-px-2-5 atom-u-py-1-5 atom-u-gap-1-5',
  md: 'atom-u-text-sm atom-u-px-3 atom-u-py-2 atom-u-gap-2',
  lg: 'atom-u-text-base atom-u-px-4 atom-u-py-2-5 atom-u-gap-2-5',
};
${solidFillsBlock}

/**
 * ${spec.name.replace(/\*\//g, '* /')}
 * ${spec.description.replace(/\*\//g, '* /')}
 * Auto-generated by AtomSystem Studio Scaffolder ([Type · Variable · Status]).
 */
export const ${pascalName} = React.forwardRef<HTMLDivElement, ${pascalName}Props>(
  (
    {
      componentType = '${defaultType}',
      variant = '${defaultVar}',
      variable,
      status = 'default',
      size = 'md',
      leftIcon,
      rightIcon,
      title,
      description,
      children,
      className = '',
      style,
      ...props
    },
    ref
  ) => {
    const activeVariable = String(variable || variant || '${defaultVar}');
    const activeType = String(componentType || '${defaultType}');
    const isDisabled = status === 'disabled';
    const isLoading = status === 'loading';
    const isOutlined = activeType.includes('outline');
    const isGhost = activeType.includes('ghost');
    const isSolid = activeType.includes('solid');

    const bgToken = \`var(--atom-${spec.id}-\${activeVariable}-background, var(--bg-secondary))\`;
    const textToken = \`var(--atom-${spec.id}-\${activeVariable}-textColor, var(--text-primary))\`;
    const borderToken = \`var(--atom-${spec.id}-\${activeVariable}-borderColor, var(--border-subtle))\`;
    const radiusToken = \`var(--atom-${spec.id}-\${activeVariable}-borderRadius, var(--radius))\`;
    ${solidFillEntries.length > 0 ? 'const solidFill = isSolid ? SOLID_FILLS[activeVariable] : undefined;' : 'const solidFill = undefined;'}

    const computedStyle: React.CSSProperties = {
      // Solid fills with the role color (soft bindings inverted as a
      // fallback); outlined/ghost keep a transparent surface with the
      // readable text token — the border token can be a pale tint
      // (e.g. amber-300) that vanishes as text.
      backgroundColor: isOutlined || isGhost ? 'transparent' : solidFill ? solidFill.background : isSolid ? textToken : bgToken,
      color: solidFill ? solidFill.color : isSolid ? bgToken : textToken,
      borderColor: isGhost || isSolid ? 'transparent' : borderToken,
      borderWidth: isGhost ? '1px' : '1px',
      borderStyle: 'solid',
      borderRadius: radiusToken,
      ...(status === 'hover' ? { filter: 'brightness(0.95)' } : {}),
      ...(status === 'active' ? { transform: 'scale(0.97)' } : {}),
      ...(status === 'focus'
        ? { outline: '2px solid var(--accent-primary)', outlineOffset: '2px' }
        : {}),
      ...(isDisabled ? { opacity: 0.45, pointerEvents: 'none' } : {}),
      ...style,
    };

    const statusClass = status && status !== 'default' ? \`atom-status--\${status}\` : '';

    return (
      <div
        ref={ref}
        data-component="${spec.id}"
        data-type={activeType}
        data-variable={activeVariable}
        data-status={status}
        aria-disabled={isDisabled}
        aria-busy={isLoading}
        style={computedStyle}
        className={\`atom-${spec.id} atom-${spec.id}--\${activeVariable} atom-${spec.id}--type-\${activeType} \${statusClass} atom-u-inline-flex atom-u-items-center atom-u-font-medium atom-u-transition-all \${SIZE_CLASSES[size]} \${className}\`}
        {...props}
      >
        {leftIcon && <span className="atom-u-shrink-0 atom-u-inline-flex atom-u-items-center">{leftIcon}</span>}
        <div className="atom-u-min-w-0 atom-u-flex-1">
          {title && <div className="atom-u-font-semibold atom-u-leading-tight">{title}</div>}
          {description && <div className="atom-u-text-xs atom-u-opacity-85 atom-u-mt-0-5">{description}</div>}
          {children}
        </div>
        {rightIcon && <span className="atom-u-shrink-0 atom-u-inline-flex atom-u-items-center">{rightIcon}</span>}
      </div>
    );
  }
);

${pascalName}.displayName = '${pascalName}';
`;
}

/**
 * Ensures `export * from './<PascalName>';` exists in `components/ui/index.ts`.
 */
/**
 * An existing file in `dir` whose name differs from `fileName` only by
 * case (components/ui/button.tsx from a shadcn-style project vs the
 * packaged Button.tsx), or null. Creating the packaged name beside it
 * makes a pair git cannot check out on macOS/Windows, so the variant
 * counts as the user's existing component file.
 */
export function caseVariantFile(dir: string, fileName: string): string | null {
  // A regular file at `dir` is a blocked destination the caller reports;
  // readdirSync would throw ENOTDIR before that check runs.
  try {
    if (!fs.statSync(dir).isDirectory()) return null;
  } catch {
    return null;
  }
  const lower = fileName.toLowerCase();
  return fs.readdirSync(dir).find((entry) => entry !== fileName && entry.toLowerCase() === lower) ?? null;
}

export { UI_SUPPORT_MODULE_FILES, reservedUiModuleFile } from './uiSupportModules';

const MODULE_FILE_RE = /\.(?:ts|tsx|mts|cts|js|jsx|mjs|cjs)$/i;

/** An existing file in `dir` that module resolution would pick instead
 * of `fileName`: same basename (case-insensitive) with a different
 * module extension, e.g. rating-chip.ts beside the scaffolded
 * RatingChip.tsx, or button.ts beside the installed Button.tsx. The
 * exact file and its case-variant .tsx (the kept destination) are not
 * collisions. Returns the existing entry name, or null. */
export function moduleBasenameCollision(dir: string, fileName: string): string | null {
  try {
    if (!fs.statSync(dir).isDirectory()) return null;
  } catch {
    return null;
  }
  const baseLower = fileName.replace(MODULE_FILE_RE, '').toLowerCase();
  return (
    fs
      .readdirSync(dir)
      .find(
        (entry) =>
          MODULE_FILE_RE.test(entry) &&
          entry.replace(MODULE_FILE_RE, '').toLowerCase() === baseLower &&
          entry.toLowerCase() !== fileName.toLowerCase()
      ) ?? null
  );
}

/** Every same-basename module pair in `dir` (Overlay.tsx + overlay.ts),
 * for doctor: each pair means one of the two files is unreachable
 * through extensionless imports. */
export function moduleBasenameCollisions(dir: string): string[] {
  try {
    if (!fs.statSync(dir).isDirectory()) return [];
  } catch {
    return [];
  }
  const byBase = new Map<string, string[]>();
  for (const entry of fs.readdirSync(dir)) {
    if (!MODULE_FILE_RE.test(entry)) continue;
    const baseLower = entry.replace(MODULE_FILE_RE, '').toLowerCase();
    byBase.set(baseLower, [...(byBase.get(baseLower) ?? []), entry]);
  }
  const pairs: string[] = [];
  for (const entries of byBase.values()) {
    const distinct = [...new Set(entries.map((e) => e.toLowerCase()))];
    // A lone case-variant pair (button.tsx + Button.tsx) is the kept
    // destination caseVariantFile already handles, not an extension
    // collision; only differing extensions shadow each other.
    const extensions = new Set(entries.map((e) => e.slice(e.lastIndexOf('.')).toLowerCase()));
    if (distinct.length > 1 && extensions.size > 1) pairs.push(entries.sort().join(' + '));
  }
  return pairs.sort();
}

/**
 * True when the barrel really re-exports `./<PascalName>` (star or
 * named, with or without extension). A commented-out export line —
 * or one merely quoted inside a string — must not count: add and
 * doctor --fix reported success on it while blocks importing from
 * `../ui` still failed to build, and doctor's own check (which
 * strips comments) kept flagging the export its fix never restored.
 * Shared by ensureUiBarrelExport and doctor so the two cannot drift.
 */
export function barrelExports(barrel: string, pascalName: string): boolean {
  const stripped = barrel.replace(
    /("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`)|\/\/[^\n]*|\/\*[\s\S]*?\*\//g,
    (m, str) => str ?? '',
  );
  const pattern = new RegExp(
    `(?:^|[;\\n])\\s*export\\s+(?:\\*|\\{[^}]*\\})\\s+from\\s+['"]\\./${pascalName}(?:\\.tsx?)?['"]`,
  );
  return pattern.test(stripped);
}

export function ensureUiBarrelExport(uiDir: string, pascalName: string): boolean {
  const indexPath = path.join(uiDir, 'index.ts');
  const exportLine = `export * from './${pascalName}';`;
  if (!fs.existsSync(indexPath)) {
    fs.mkdirSync(uiDir, { recursive: true });
    fs.writeFileSync(indexPath, `${exportLine}\n`, 'utf-8');
    return true;
  }

  const content = decodeAuthoredText(fs.readFileSync(indexPath));
  if (barrelExports(content, pascalName)) {
    return false;
  }

  const eol = content.includes('\r\n') ? '\r\n' : '\n';
  const trimmed = content.replace(/\s+$/, '');
  fs.writeFileSync(indexPath, `${trimmed}${eol}${exportLine}${eol}`, 'utf-8');
  return true;
}
