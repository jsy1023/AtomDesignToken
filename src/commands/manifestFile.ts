import fs from 'fs';
import path from 'path';
import { findMalformedSsotFiles, loadProjectRegistry, malformedSsotMessage, type AtomSpecError } from '../../lib/services/studioRegistryServer';
import { ATOM_MANIFEST_SCHEMA_VERSION, type AtomManifest } from '../../lib/services/atomManifest';
import { emitJsonCliError } from './context';
import { parseJsonStrict } from '../../packages/figma-plugin/src/strictJson';
import {
  findSsotReferenceIssues,
  formatSsotReferenceIssueLines,
  hasSsotReferenceIssues,
  ssotReferenceIssuesMessage,
  type SsotReferenceIssues,
} from '../../lib/services/tokenReferenceAudit';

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
    // Duplicated keys would load only the last registry silently.
    parsed = parseJsonStrict(fs.readFileSync(manifestPath));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      manifest: null,
      errors: message.includes('중복된 JSON 키') ? [message] : [],
    };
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

/**
 * Same own-manifest contract for unresolved references: regenerating
 * the manifest around a typo'd alias ({palette.color.blue.999}) wrote
 * the phantom id into tokens.ids, manifest --check then passed, and
 * instructions registered the nonexistent token for AI agents — while
 * check/doctor/contrast/compile refused the same SSOT. An explicit
 * external --manifest is not derived from this cwd's SSOT, so it stays
 * usable; absent/malformed SSOT is the malformed gate's diagnosis.
 */
export function unresolvedSsotForOwnManifest(cwd: string, manifestPath: string): SsotReferenceIssues {
  if (manifestPath !== path.join(cwd, 'atom.manifest.json')) {
    return { unresolved: [], unknownActiveTheme: null, divergence: [] };
  }
  return findSsotReferenceIssues(cwd);
}

/**
 * Same own-manifest contract for invalid component specs: sync registers
 * a custom component file even when it cannot build (syntax error,
 * missing named export, duplicate id) and reports it as a specError, so
 * check/doctor fail — but plan --check/--code/--figma read the stored
 * manifest alone, passed, and generated an import of the broken file.
 * An explicit external --manifest describes another tree, so it stands.
 */
export function specErrorsForOwnManifest(cwd: string, manifestPath: string): AtomSpecError[] {
  if (manifestPath !== path.join(cwd, 'atom.manifest.json')) return [];
  return loadProjectRegistry(cwd).specErrors;
}

export function specErrorsMessage(specErrors: AtomSpecError[]): string {
  const lines = specErrors.flatMap((e) => e.errors.map((err) => `${e.file}: ${err}`)).slice(0, 3).join('; ');
  return `무효한 컴포넌트 스펙 ${specErrors.length}건 — ${lines}`;
}

/**
 * The one error block manifest-only gates print for invalid component
 * specs. A read-only --check gate reports them as a validation failure
 * (exit 1, like drift); a refused render/write/report keeps exit 2.
 */
export function reportSpecErrorGate(specErrors: AtomSpecError[], detail: string, emitJson = true, exitCode = 2): void {
  if (specErrors.length === 0) return;
  if (emitJson) emitJsonCliError(specErrorsMessage(specErrors), { specErrors });
  console.error(`\n❌ ${specErrorsMessage(specErrors)}`);
  console.error('   위 파일을 고치거나 제거한 뒤 npx atomsystem sync 로 재생성하세요');
  console.error(`   ${detail}\n`);
  process.exitCode = exitCode;
}

/**
 * The one error block manifest-only gates print for unresolved SSOT
 * references. A read-only --check gate reports them as a validation
 * failure (exit 1, like drift and the check umbrella's own audits);
 * a refused write keeps exit 2 like the other writer gates.
 */
export function reportUnresolvedSsotGate(issues: SsotReferenceIssues, detail: string, emitJson = true, exitCode = 2): void {
  if (!hasSsotReferenceIssues(issues)) return;
  if (emitJson) {
    emitJsonCliError(ssotReferenceIssuesMessage(issues), {
      unresolved: issues.unresolved,
      unknownActiveTheme: issues.unknownActiveTheme,
      divergence: issues.divergence,
    });
  }
  console.error(`\n❌ ${ssotReferenceIssuesMessage(issues)}`);
  formatSsotReferenceIssueLines(issues).slice(0, 10).forEach((line) => console.error(`  - ${line}`));
  const total = issues.unresolved.length + (issues.unknownActiveTheme ? 1 : 0) + issues.divergence.length;
  if (total > 10) console.error(`  - … 외 ${total - 10}건`);
  console.error(`   ${detail}\n`);
  process.exitCode = exitCode;
}

/**
 * The manifest's `installed` flag is a snapshot from generation time.
 * Deleting a component file (or pulling one in) without regenerating
 * leaves it stale, and plan --code then imported a missing file with
 * no warning — or told the user to add a component already on disk.
 * For the project's own manifest, recompute the flag from disk before
 * reporting installed state. Validation/hash checks keep the original
 * manifest; only the returned copy is reconciled. An explicit external
 * --manifest describes another tree, so its flags stand.
 */
export function reconcileInstalledFromDisk(
  manifest: AtomManifest,
  cwd: string,
  manifestPath: string,
): AtomManifest {
  if (manifestPath !== path.join(cwd, 'atom.manifest.json')) return manifest;
  return {
    ...manifest,
    components: manifest.components.map((component) => {
      if (!component.sourcePath) return { ...component, installed: false };
      let installed = false;
      try {
        installed = fs.statSync(path.join(cwd, component.sourcePath)).isFile();
      } catch {
        installed = false;
      }
      return { ...component, installed };
    }),
  };
}

/** The one error block manifest-only gates print for a malformed SSOT. */
export function reportMalformedSsotGate(malformedFiles: string[], detail: string, emitJson = true): void {
  if (emitJson) emitJsonCliError(malformedSsotMessage(malformedFiles), { malformedFiles });
  console.error(`\n❌ ${malformedSsotMessage(malformedFiles)}`);
  console.error(`   ${detail}\n`);
  process.exitCode = 2;
}
