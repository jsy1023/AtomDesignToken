import fs from 'fs';
import path from 'path';
import { findMalformedSsotFiles, malformedSsotMessage } from '../../lib/services/studioRegistryServer';
import { ATOM_MANIFEST_SCHEMA_VERSION, type AtomManifest } from '../../lib/services/atomManifest';
import { emitJsonCliError } from './context';

/**
 * Shared loader for atom.manifest.json in CLI commands.
 *
 * `plan` already validates the manifest (schemaVersion, components,
 * contentHash) through the Figma core, but bundle / instructions /
 * tokens / skill only JSON.parse'd and cast. A manifest that is valid
 * JSON with the wrong shape ({}, [], components: "button",
 * tokens.ids: "x", a string tokenRefs) then crashed those commands
 * with a raw TypeError stack — or, for bundle with a string
 * `components`, silently reported an empty 0-byte bundle as success.
 * Reject it here, naming each wrong field, so every caller can print
 * the regenerate command instead. Only the fields these commands
 * actually read are required; the contentHash itself is not recomputed
 * (that stays plan/Figma's stricter check).
 */
export interface LoadedManifest {
  manifest: AtomManifest | null;
  /** Shape problems, empty when the file simply could not be read. */
  errors: string[];
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);
const isStringArray = (v: unknown): v is string[] =>
  Array.isArray(v) && v.every((x) => typeof x === 'string');

export function manifestShapeErrors(input: unknown): string[] {
  if (!isRecord(input)) return ['manifest is not an object'];
  const errors: string[] = [];
  if (input.schemaVersion !== ATOM_MANIFEST_SCHEMA_VERSION) {
    errors.push(
      `manifest.schemaVersion is ${JSON.stringify(input.schemaVersion) ?? 'missing'} (expected ${ATOM_MANIFEST_SCHEMA_VERSION})`,
    );
  }
  if (typeof input.contentHash !== 'string' || !input.contentHash) {
    errors.push('manifest.contentHash is missing');
  }
  const studio = isRecord(input.studio) ? input.studio : {};
  if (typeof studio.port !== 'number' || !Number.isFinite(studio.port)) {
    errors.push('manifest.studio.port is not a number');
  }
  const ssot = isRecord(input.ssot) ? input.ssot : {};
  if (typeof ssot.tokens !== 'string' || !ssot.tokens) {
    errors.push('manifest.ssot.tokens is not a string');
  }
  const outputs = isRecord(input.outputs) ? input.outputs : {};
  for (const key of ['componentsDir', 'templatesDir'] as const) {
    if (typeof outputs[key] !== 'string' || !outputs[key]) {
      errors.push(`manifest.outputs.${key} is not a string`);
    }
  }
  const tokens = isRecord(input.tokens) ? input.tokens : {};
  if (!isStringArray(tokens.ids)) {
    errors.push('manifest.tokens.ids is not an array of strings');
  }
  if (!Array.isArray(input.components)) {
    errors.push('manifest.components is not an array');
  } else {
    const seen = new Set<string>();
    input.components.forEach((component, i) => {
      const at = `manifest.components[${i}]`;
      if (!isRecord(component)) {
        errors.push(`${at} is not an object`);
        return;
      }
      if (typeof component.id !== 'string' || !component.id) {
        errors.push(`${at}.id is not a string`);
      } else if (seen.has(component.id)) {
        errors.push(`duplicate manifest component id: ${component.id}`);
      } else {
        seen.add(component.id);
      }
      if (typeof component.name !== 'string' || !component.name) {
        errors.push(`${at}.name is not a string`);
      }
      if (typeof component.installed !== 'boolean') {
        errors.push(`${at}.installed is not a boolean`);
      }
      if (
        component.sourcePath !== undefined &&
        component.sourcePath !== null &&
        typeof component.sourcePath !== 'string'
      ) {
        errors.push(`${at}.sourcePath is not a string or null`);
      }
      for (const key of ['props', 'variants', 'types', 'statuses', 'slots', 'tokenRefs'] as const) {
        if (!isStringArray(component[key])) {
          errors.push(`${at}.${key} is not an array of strings`);
        }
      }
    });
  }
  if (!Array.isArray(input.templates)) {
    errors.push('manifest.templates is not an array');
  } else {
    input.templates.forEach((template, i) => {
      const at = `manifest.templates[${i}]`;
      if (!isRecord(template)) {
        errors.push(`${at} is not an object`);
        return;
      }
      for (const key of ['id', 'path'] as const) {
        if (typeof template[key] !== 'string' || !template[key]) {
          errors.push(`${at}.${key} is not a string`);
        }
      }
      for (const key of ['componentRefs', 'tokenRefs'] as const) {
        if (!isStringArray(template[key])) {
          errors.push(`${at}.${key} is not an array of strings`);
        }
      }
    });
  }
  return errors;
}

export function loadAtomManifest(manifestPath: string): LoadedManifest {
  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
  } catch {
    return { manifest: null, errors: [] };
  }
  const errors = manifestShapeErrors(parsed);
  return errors.length > 0
    ? { manifest: null, errors }
    : { manifest: parsed as AtomManifest, errors: [] };
}

/** The one error block every caller prints for a missing/bad manifest. */
export function reportManifestLoadFailure(manifestPath: string, errors: string[], emitJson = true): void {
  if (emitJson) emitJsonCliError(`manifest를 읽을 수 없습니다: ${manifestPath}`, errors.length ? { errors } : {});
  console.error(`\n❌ manifest를 읽을 수 없습니다: ${manifestPath}`);
  for (const error of errors.slice(0, 5)) console.error(`  - ${error}`);
  if (errors.length > 5) console.error(`  - … 외 ${errors.length - 5}건`);
  console.error('  ↳ 제안: npx atomsystem manifest 로 먼저 생성하세요\n');
  process.exitCode = 2;
}

/**
 * A project's own atom.manifest.json is derived from tokens/tokens.json,
 * so with a malformed SSOT it is stale by definition. Manifest-only
 * gates (bundle, plan, tokens --audit/--cleanup, instructions) used to
 * read that stale file alone and exit 0 while the SSOT was broken, so
 * CI stayed green on a registry that no longer matches the tokens.
 * An explicit external --manifest is not derived from this cwd's SSOT,
 * so it stays usable; absent/empty SSOT is fine (bootstrap).
 */
export function malformedSsotForOwnManifest(cwd: string, manifestPath: string): string[] {
  if (manifestPath !== path.join(cwd, 'atom.manifest.json')) return [];
  return findMalformedSsotFiles(cwd);
}

/** The one error block manifest-only gates print for a malformed SSOT. */
export function reportMalformedSsotGate(malformedFiles: string[], detail: string, emitJson = true): void {
  if (emitJson) emitJsonCliError(malformedSsotMessage(malformedFiles), { malformedFiles });
  console.error(`\n❌ ${malformedSsotMessage(malformedFiles)}`);
  console.error(`   ${detail}\n`);
  process.exitCode = 2;
}
