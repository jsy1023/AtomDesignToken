import fs from 'fs';
import path from 'path';
import {
  ATOM_MANIFEST_REL_PATH,
  buildAtomManifest,
  checkManifestDrift,
  resolveManifestPaths,
  writeAtomManifest,
} from '../lib/services/atomManifest';
import {
  AI_INSTRUCTION_TARGETS,
  aiInstructionsStatus,
  refreshAiInstructions,
} from '../lib/services/aiInstructions';
import { blockedDestinations, destinationsOutsideProject } from '../lib/services/destinationShape';
import { decodeAuthoredText, parseJsonStrict } from '../packages/figma-plugin/src/strictJson';
import { runDoctorChecks, type DoctorCheck } from '../lib/services/doctor';
import { exportFigmaVariables, type FigmaVariablesExport } from '../lib/services/figmaVariablesExport';
import { findFigmaExportBlocker } from '../lib/services/figmaExportGate';
import { evaluateAtomsystemMcpEntry } from '../lib/services/mcpConfigEntry';
import { findMalformedSsotFiles, loadProjectRegistry, malformedSsotMessage, type AtomSpecError } from '../lib/services/studioRegistryServer';
import {
  findSsotReferenceIssues,
  formatSsotReferenceIssueLines,
  hasSsotReferenceIssues,
  ssotReferenceIssuesMessage,
  type SemanticPresetDivergence,
} from '../lib/services/tokenReferenceAudit';
import { mcpConfigSnippet, writeMcpConfig } from './mcp/tools';
import { applyThemeById } from './themeFloatingServer';

/**
 * Gateway Hub status for the local studio: one read that joins the four
 * directions the studio connects — SSOT files on disk, Figma component
 * sets registered in the manifest, the MCP config AI agents use, and the
 * theme presets that can be applied locally in one click. Read-only;
 * `applyGatewayTheme` is the only write and it goes through the same
 * theme engine as `atomsystem theme --set`, then regenerates the
 * manifest + AI instructions so no drift is left behind.
 *
 * Figma-side sync state cannot be read from disk (it lives in the Figma
 * file), so the hub reports what is registered for sync plus manifest
 * drift, and says plainly that the plugin confirms the rest.
 */

export interface GatewayThemePreset {
  id: string;
  name: string;
  mode: string;
  category: string;
}

/**
 * Last time the Figma plugin actually fetched the manifest, per project.
 * In-memory only: a studio restart honestly reports "never" again
 * instead of inventing a connection state.
 */
const lastFigmaPingByCwd = new Map<string, number>();

export function recordFigmaManifestPing(cwd: string): void {
  lastFigmaPingByCwd.set(path.resolve(cwd), Date.now());
}

export function lastFigmaPingAt(cwd: string): string | null {
  const at = lastFigmaPingByCwd.get(path.resolve(cwd));
  return at ? new Date(at).toISOString() : null;
}

export interface StudioGatewayStatus {
  studio: {
    host: string;
    port: number | null;
    /** Newest mtime among the SSOT files, or null when none exist yet. */
    lastSsotSavedAt: string | null;
  };
  ssot: {
    tokensPath: string;
    tokensExists: boolean;
    malformedSsotFiles: string[];
    cssPath: string;
    cssExists: boolean;
    manifestPath: string;
    manifestExists: boolean;
    driftOk: boolean;
    changedPaths: string[];
    missingPaths: string[];
    componentCount: number;
    installedComponentCount: number;
    tokenCount: number;
    templateCount: number;
    contentHash: string;
    instructions: { file: string; present: boolean; inSync: boolean }[];
  };
  figma: {
    componentSetCount: number;
    componentSets: {
      id: string;
      name: string;
      category: string;
      componentSetName: string;
      installed: boolean;
      origin: 'local' | 'package';
      /** Local half of drift: built manifest vs the manifest on disk. */
      drift: boolean;
    }[];
    /** Manifest drift is the local half of Figma drift; the plugin checks the file side. */
    driftOk: boolean;
    changedPaths: string[];
    /** ISO time of the plugin's last manifest fetch, null = never this run. */
    lastFigmaPingAt: string | null;
  };
  mcp: {
    configPath: string;
    configExists: boolean;
    /** Exists but is not a JSON object — merging must refuse, not overwrite. */
    configMalformed: boolean;
    hasAtomsystemServer: boolean;
    /** Copy-ready `.mcp.json` snippet, identical to `atomsystem mcp --print-config`. */
    configText: string;
    command: string;
  };
  themes: {
    activeThemeId: string | null;
    total: number;
    presets: GatewayThemePreset[];
  };
  doctor: {
    pass: number;
    warn: number;
    fail: number;
    checks: DoctorCheck[];
  };
}

function readJsonFile(file: string): Record<string, unknown> | null {
  try {
    const parsed: unknown = parseJsonStrict(fs.readFileSync(file));
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

export function buildStudioGatewayStatus(
  cwd: string,
  options: { port?: number | null } = {}
): StudioGatewayStatus {
  const paths = resolveManifestPaths(cwd);
  const { registry } = loadProjectRegistry(cwd);
  const { manifest } = buildAtomManifest(cwd, registry);
  const drift = checkManifestDrift(cwd, registry);

  const tokensDoc = readJsonFile(path.join(cwd, paths.tokensRelPath));
  const themeDoc =
    tokensDoc && typeof tokensDoc.theme === 'object' && tokensDoc.theme !== null
      ? (tokensDoc.theme as Record<string, unknown>)
      : {};
  const presetsDoc =
    themeDoc.presets && typeof themeDoc.presets === 'object' && !Array.isArray(themeDoc.presets)
      ? (themeDoc.presets as Record<string, Record<string, unknown>>)
      : {};
  const presets: GatewayThemePreset[] = Object.entries(presetsDoc).map(([id, preset]) => ({
    id,
    name: typeof preset?.name === 'string' ? preset.name : id,
    mode: typeof preset?.mode === 'string' ? preset.mode : 'light',
    category: typeof preset?.category === 'string' ? preset.category : '',
  }));

  const mcpConfigPath = path.join(cwd, '.mcp.json');
  const mcpDoc = readJsonFile(mcpConfigPath);
  const mcpServers =
    mcpDoc && typeof mcpDoc.mcpServers === 'object' && mcpDoc.mcpServers !== null
      ? (mcpDoc.mcpServers as Record<string, unknown>)
      : {};

  const checks = runDoctorChecks(cwd);

  const ssotMtimes = [paths.tokensRelPath, paths.cssRelPath, ATOM_MANIFEST_REL_PATH]
    .map((rel) => {
      try {
        return fs.statSync(path.join(cwd, rel)).mtimeMs;
      } catch {
        return null;
      }
    })
    .filter((mtime): mtime is number => mtime !== null);

  // Per-component local drift: the manifest on disk is what Figma last
  // synced from; a component whose fingerprint inputs moved since then
  // needs a re-sync. No manifest on disk = everything is unsynced.
  const diskManifest = readJsonFile(path.join(cwd, ATOM_MANIFEST_REL_PATH));
  const diskComponents = new Map<string, Record<string, unknown>>();
  if (Array.isArray(diskManifest?.components)) {
    for (const entry of diskManifest.components as unknown[]) {
      if (entry && typeof entry === 'object' && typeof (entry as { id?: unknown }).id === 'string') {
        diskComponents.set((entry as { id: string }).id, entry as Record<string, unknown>);
      }
    }
  }

  const mcpConfigExists = fs.existsSync(mcpConfigPath);

  return {
    studio: {
      host: '127.0.0.1',
      port: options.port ?? null,
      lastSsotSavedAt: ssotMtimes.length
        ? new Date(Math.max(...ssotMtimes)).toISOString()
        : null,
    },
    ssot: {
      tokensPath: paths.tokensRelPath,
      tokensExists: fs.existsSync(path.join(cwd, paths.tokensRelPath)),
      malformedSsotFiles: findMalformedSsotFiles(cwd),
      cssPath: paths.cssRelPath,
      cssExists: fs.existsSync(path.join(cwd, paths.cssRelPath)),
      manifestPath: ATOM_MANIFEST_REL_PATH,
      manifestExists: drift.manifestExists,
      driftOk: drift.ok,
      changedPaths: drift.changedPaths,
      missingPaths: drift.missingPaths,
      componentCount: manifest.components.length,
      installedComponentCount: manifest.components.filter((c) => c.installed).length,
      tokenCount: manifest.tokens.ids.length,
      templateCount: manifest.templates.length,
      contentHash: manifest.contentHash,
      instructions: aiInstructionsStatus(manifest, (file) => {
        try {
          return decodeAuthoredText(fs.readFileSync(path.join(cwd, file)));
        } catch {
          return null;
        }
      }).map((entry) => ({ file: entry.file, present: entry.present, inSync: entry.inSync })),
    },
    figma: {
      componentSetCount: manifest.components.length,
      componentSets: manifest.components.map((c) => {
        const disk = diskComponents.get(c.id);
        return {
          id: c.id,
          name: c.name,
          category: c.category,
          componentSetName: c.figma.componentSetName,
          installed: c.installed,
          origin: c.origin ?? 'package',
          drift:
            !disk ||
            disk.installed !== c.installed ||
            disk.sourceHash !== c.sourceHash ||
            disk.tokenValueHash !== c.tokenValueHash,
        };
      }),
      driftOk: drift.ok,
      changedPaths: drift.changedPaths,
      lastFigmaPingAt: lastFigmaPingAt(cwd),
    },
    mcp: {
      configPath: '.mcp.json',
      configExists: mcpConfigExists,
      configMalformed: mcpConfigExists && mcpDoc === null,
      // Same verdict as doctor: a key that does not launch this
      // project's server is not a registered server.
      hasAtomsystemServer: evaluateAtomsystemMcpEntry(mcpServers.atomsystem, cwd).ok,
      configText: JSON.stringify(mcpConfigSnippet(), null, 2),
      command: 'npx atomsystem mcp',
    },
    themes: {
      activeThemeId: typeof themeDoc.activeThemeId === 'string' ? themeDoc.activeThemeId : null,
      total: presets.length,
      presets,
    },
    doctor: {
      pass: checks.filter((c) => c.status === 'pass').length,
      warn: checks.filter((c) => c.status === 'warn').length,
      fail: checks.filter((c) => c.status === 'fail').length,
      checks,
    },
  };
}

/**
 * One-click local theme apply from the Gateway Hub. Reuses the CLI theme
 * engine (tokens.json activeThemeId + CSS recompile), then regenerates
 * the manifest and AI instruction blocks so the hub does not report the
 * drift it just created. Throws for an unknown preset id.
 */
export function applyGatewayTheme(
  cwd: string,
  themeId: string
): {
  themeId: string;
  name: string;
  mode: string;
  overwrittenSemantic: SemanticPresetDivergence[];
  specErrors: AtomSpecError[];
  status: StudioGatewayStatus;
} {
  // Unlike applyThemeById (which only resyncs an existing manifest),
  // the gateway always regenerates atom.manifest.json + AI guides, so
  // a malformed SSOT must refuse here even without a manifest yet.
  const malformedFiles = findMalformedSsotFiles(cwd);
  if (malformedFiles.length > 0) {
    throw new Error(
      `${malformedSsotMessage(malformedFiles)} Nothing was written; the theme was not applied and atom.manifest.json was not regenerated from defaults.`,
    );
  }
  const themeDestinations = [
    'tokens/tokens.json',
    'css/tokens.css',
    'css/atom-ui.css',
    ATOM_MANIFEST_REL_PATH,
    ...Object.values(AI_INSTRUCTION_TARGETS),
  ];
  const outsideTheme = destinationsOutsideProject(cwd, themeDestinations);
  if (outsideTheme.length > 0) {
    throw new Error(
      `Cannot apply theme; blocked destination(s): ${outsideTheme.join('; ')}. Nothing was written; the theme was not applied.`
    );
  }
  const applied = applyThemeById(cwd, themeId);
  const loaded = loadProjectRegistry(cwd);
  const { registry } = loaded;
  writeAtomManifest(cwd, registry);
  const { manifest } = buildAtomManifest(cwd, registry);
  refreshAiInstructions(
    manifest,
    (file) => {
      try {
        return decodeAuthoredText(fs.readFileSync(path.join(cwd, file)));
      } catch {
        return null;
      }
    },
    (file, content) => fs.writeFileSync(path.join(cwd, file), content)
  );
  return {
    themeId,
    name: applied.name,
    mode: applied.mode,
    overwrittenSemantic: applied.overwrittenSemantic,
    // The regeneration below rewrites the manifest/guides; an invalid
    // component spec must be named, not blessed behind plain success.
    specErrors: loaded.specErrors,
    status: buildStudioGatewayStatus(cwd),
  };
}

function refuseMalformedSsot(cwd: string, action: string): void {
  const malformedFiles = findMalformedSsotFiles(cwd);
  if (malformedFiles.length > 0) {
    throw new Error(
      `${malformedSsotMessage(malformedFiles)} Nothing was written; ${action}.`
    );
  }
}

/**
 * One-click `.mcp.json` create/merge from the Gateway Hub. Reuses the
 * CLI merge: other servers are preserved and a malformed existing file
 * throws instead of being overwritten.
 */
export function writeGatewayMcpConfig(cwd: string): {
  created: boolean;
  status: StudioGatewayStatus;
} {
  const outside = destinationsOutsideProject(cwd, ['.mcp.json']);
  if (outside.length > 0) {
    throw new Error(
      `Cannot write .mcp.json; blocked destination(s): ${outside.join('; ')}. Nothing was written.`
    );
  }
  const result = writeMcpConfig(cwd);
  return { created: result.created, status: buildStudioGatewayStatus(cwd) };
}

/**
 * One-click drift recovery: regenerate atom.manifest.json and the AI
 * instruction blocks (AGENTS.md, CLAUDE.md, …) without a terminal.
 * Destination shapes are validated before the first write so a blocked
 * target cannot leave a half-refreshed project behind a success reply.
 */
export function refreshGatewayManifest(cwd: string): {
  contentHash: string;
  instructionsUpdated: string[];
  status: StudioGatewayStatus;
} {
  refuseMalformedSsot(cwd, 'atom.manifest.json was not regenerated from defaults');
  // Same gate as CLI manifest/instructions regeneration: a typo'd alias
  // ({palette.color.blue.999}) must not regenerate here either, or the
  // phantom token id lands in tokens.ids and the AI guides behind a
  // success reply while check/doctor refuse the same SSOT.
  const referenceIssues = findSsotReferenceIssues(cwd);
  if (hasSsotReferenceIssues(referenceIssues)) {
    throw new Error(
      `${ssotReferenceIssuesMessage(referenceIssues)} — ${formatSsotReferenceIssueLines(referenceIssues).slice(0, 3).join('; ')}. ` +
      'Nothing was written; atom.manifest.json was not regenerated. tokens/tokens.json의 참조를 고친 뒤 다시 실행하세요.'
    );
  }
  // Same refusal as CLI instructions generation: an invalid component
  // spec is still registered by name, so regenerating here rewrote the
  // AI guides listing a component that cannot build, behind a success
  // reply, while plan/MCP/studio-manifest gates refuse the registry.
  const loaded = loadProjectRegistry(cwd);
  if (loaded.specErrors.length > 0) {
    const lines = loaded.specErrors
      .flatMap((e) => e.errors.map((err) => `${e.file}: ${err}`))
      .slice(0, 3)
      .join('; ');
    throw new Error(
      `무효한 컴포넌트 스펙 ${loaded.specErrors.length}건 — ${lines}. ` +
      'Nothing was written; atom.manifest.json and the AI instruction blocks were not regenerated. ' +
      'Fix or remove the file above, run `npx atomsystem sync`, then retry.'
    );
  }
  const instructionFiles = Object.values(AI_INSTRUCTION_TARGETS);
  const blocked = [
    ...blockedDestinations(cwd, [ATOM_MANIFEST_REL_PATH, ...instructionFiles]),
    ...destinationsOutsideProject(cwd, [ATOM_MANIFEST_REL_PATH, ...instructionFiles]),
  ];
  if (blocked.length > 0) {
    throw new Error(
      `Cannot refresh manifest; blocked destination(s): ${blocked.join('; ')}. Nothing was written.`
    );
  }
  const { registry } = loaded;
  writeAtomManifest(cwd, registry);
  const { manifest } = buildAtomManifest(cwd, registry);
  const refreshed = refreshAiInstructions(
    manifest,
    (file) => {
      try {
        return decodeAuthoredText(fs.readFileSync(path.join(cwd, file)));
      } catch {
        return null;
      }
    },
    (file, content) => fs.writeFileSync(path.join(cwd, file), content)
  );
  return {
    contentHash: manifest.contentHash,
    instructionsUpdated: refreshed.filter((entry) => entry.updated).map((entry) => entry.file),
    status: buildStudioGatewayStatus(cwd),
  };
}

/**
 * DTCG / Figma Variables JSON for one-click download, so tokens can be
 * imported into Figma as a file without the plugin round-trip.
 */
export function exportGatewayFigmaVariables(cwd: string): FigmaVariablesExport {
  refuseMalformedSsot(cwd, 'no Figma variables were exported from defaults');
  const paths = resolveManifestPaths(cwd);
  const ssot = readJsonFile(path.join(cwd, paths.tokensRelPath));
  if (!ssot) {
    throw new Error(
      `Cannot export Figma variables: ${paths.tokensRelPath} is missing or not a JSON object.`
    );
  }
  // Same refusal gate as CLI `tokens --export-figma`: a broken SSOT
  // must not download as a clean export the designer imports.
  const blocker = findFigmaExportBlocker(ssot);
  if (blocker) {
    throw new Error(`${blocker.summary}: ${blocker.lines.join('; ')}`);
  }
  return exportFigmaVariables(ssot);
}
