import fs from 'fs';
import path from 'path';
import {
  ATOM_MANIFEST_REL_PATH,
  buildAtomManifest,
  checkManifestDrift,
  resolveManifestPaths,
  writeAtomManifest,
} from '../lib/services/atomManifest';
import { aiInstructionsStatus, refreshAiInstructions } from '../lib/services/aiInstructions';
import { runDoctorChecks, type DoctorCheck } from '../lib/services/doctor';
import { evaluateAtomsystemMcpEntry } from '../lib/services/mcpConfigEntry';
import { findMalformedSsotFiles, loadProjectRegistry, malformedSsotMessage } from '../lib/services/studioRegistryServer';
import { mcpConfigSnippet } from './mcp/tools';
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

export interface StudioGatewayStatus {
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
    componentSets: { id: string; componentSetName: string; installed: boolean }[];
    /** Manifest drift is the local half of Figma drift; the plugin checks the file side. */
    driftOk: boolean;
    changedPaths: string[];
  };
  mcp: {
    configPath: string;
    configExists: boolean;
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
    const parsed: unknown = JSON.parse(fs.readFileSync(file, 'utf-8'));
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

export function buildStudioGatewayStatus(cwd: string): StudioGatewayStatus {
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

  return {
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
          return fs.readFileSync(path.join(cwd, file), 'utf-8');
        } catch {
          return null;
        }
      }).map((entry) => ({ file: entry.file, present: entry.present, inSync: entry.inSync })),
    },
    figma: {
      componentSetCount: manifest.components.length,
      componentSets: manifest.components.map((c) => ({
        id: c.id,
        componentSetName: c.figma.componentSetName,
        installed: c.installed,
      })),
      driftOk: drift.ok,
      changedPaths: drift.changedPaths,
    },
    mcp: {
      configPath: '.mcp.json',
      configExists: fs.existsSync(mcpConfigPath),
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
): { themeId: string; name: string; mode: string; status: StudioGatewayStatus } {
  // Unlike applyThemeById (which only resyncs an existing manifest),
  // the gateway always regenerates atom.manifest.json + AI guides, so
  // a malformed SSOT must refuse here even without a manifest yet.
  const malformedFiles = findMalformedSsotFiles(cwd);
  if (malformedFiles.length > 0) {
    throw new Error(
      `${malformedSsotMessage(malformedFiles)} Nothing was written; the theme was not applied and atom.manifest.json was not regenerated from defaults.`,
    );
  }
  const applied = applyThemeById(cwd, themeId);
  const { registry } = loadProjectRegistry(cwd);
  writeAtomManifest(cwd, registry);
  const { manifest } = buildAtomManifest(cwd, registry);
  refreshAiInstructions(
    manifest,
    (file) => {
      try {
        return fs.readFileSync(path.join(cwd, file), 'utf-8');
      } catch {
        return null;
      }
    },
    (file, content) => fs.writeFileSync(path.join(cwd, file), content)
  );
  return { themeId, name: applied.name, mode: applied.mode, status: buildStudioGatewayStatus(cwd) };
}
