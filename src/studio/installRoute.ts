import http from 'http';
import fs from 'fs';
import path from 'path';
import {
  findMalformedSsotFiles,
  loadProjectRegistry,
  malformedSsotMessage,
  REGISTRY_SAVE_DESTINATIONS,
  saveProjectRegistry,
} from '../../lib/services/studioRegistryServer';
import { blockedDestinations } from '../../lib/services/destinationShape';
import { writeAtomManifest } from '../../lib/services/atomManifest';
import { COMPONENT_MAP, supportModuleImports } from '../../lib/services/componentDeps';
import { previewSelection } from '../../lib/services/initComponentSelection';
import { caseVariantFile, ensureUiBarrelExport } from '../../lib/services/componentScaffold';
import { readRequestBody, sendJson } from './security';
import { refreshInstructionsFor } from './serverUtils';
import { getPkgRoot } from '../commands/context';

// Onboarding install-components write endpoint for the local studio.
// Extracted from studioServer.ts so the server module stays under the
// 500-line gate (1219 Task 5) as write-endpoint guards grow it.
// Returns true when the route was handled.
export async function handleStudioInstallRoute(
  req: http.IncomingMessage,
  res: http.ServerResponse,
  url: URL,
  cwd: string
): Promise<boolean> {
// 3.5 Install components chosen in the onboarding side-menu selection.
if (url.pathname === '/api/studio/install-components' && req.method === 'POST') {
  try {
    const raw = await readRequestBody(req);
    const body = JSON.parse(raw || '{}') as { ids?: unknown };
    const ids = (Array.isArray(body.ids) ? body.ids : []) as string[];
    const unknown = ids.filter((x) => typeof x !== 'string' || !COMPONENT_MAP[x]);
    if (ids.length === 0 || unknown.length > 0) { sendJson(res, 400, { success: false, error: `Invalid ids: ${unknown.length ? unknown.join(', ') : '(empty)'} — ids must be a non-empty array of registered component ids.` }); return true; }
    // Refuse before the first component file lands: saveProjectRegistry
    // already refuses a malformed SSOT, but only after the install loop
    // had written files — a partial install behind a failure response.
    const malformedSsotFiles = findMalformedSsotFiles(cwd);
    if (malformedSsotFiles.length > 0) { sendJson(res, 400, { success: false, error: `${malformedSsotMessage(malformedSsotFiles)} Nothing was written; no components were installed.`, malformedSsotFiles }); return true; }
    const preview = previewSelection(ids);
    // src/studio/ via tsx, bundled into dist/cli.js when published:
    // resolve the package root by walking up to package.json.
    const pkgRoot = getPkgRoot();
    const uiDir = path.join(cwd, 'components', 'ui');
    // Plan every write first and check destination shapes before the
    // first one lands: a directory at a component/support/barrel path
    // (or at the manifest the save rewrites afterwards) used to die
    // with a raw EISDIR/ENOTDIR after earlier components were already
    // installed, leaving a partial install behind a failure response.
    const plan: { id: string; fileName: string; destName: string; code: string; supportFiles: { srcName: string; destName: string }[] }[] = [];
    for (const id of preview.installOrder) {
      const fileName = COMPONENT_MAP[id];
      const src = path.join(pkgRoot, 'components', 'ui', fileName);
      if (!fs.existsSync(src)) continue;
      let code = fs.readFileSync(src, 'utf-8');
      if (path.resolve(cwd) !== path.resolve(pkgRoot)) {
        code = code.replace(/from\s+['"]\.\.\/\.\.\/lib\/[^'"]+['"]/g, "from 'atomsystem'");
      }
      const supportFiles = supportModuleImports(code)
        .filter((supportFile) => fs.existsSync(path.join(pkgRoot, 'components', 'ui', supportFile)))
        .map((supportFile) => ({
          srcName: supportFile,
          destName: caseVariantFile(uiDir, supportFile) ?? supportFile,
        }));
      // An existing case-variant file (button.tsx beside the packaged
      // Button.tsx) is the user's component file: installing the
      // packaged name beside it creates a pair git cannot check out
      // on macOS/Windows, so resolve the destination to the variant
      // and keep it, exactly like CLI `add`.
      plan.push({ id, fileName, destName: caseVariantFile(uiDir, fileName) ?? fileName, code, supportFiles });
    }
    const blocked = blockedDestinations(cwd, [
      ...plan.flatMap(({ destName, supportFiles }) => [
        `components/ui/${destName}`,
        ...supportFiles.map((supportFile) => `components/ui/${supportFile.destName}`),
      ]),
      'components/ui/index.ts',
      ...REGISTRY_SAVE_DESTINATIONS,
    ]);
    if (blocked.length > 0) { sendJson(res, 400, { success: false, error: `Cannot install: ${blocked.join('; ')}. Nothing was written — move or remove the blocking path and retry.` }); return true; }
    fs.mkdirSync(uiDir, { recursive: true });
    const installed: string[] = [];
    const keptExisting: string[] = [];
    for (const { id, destName, code, supportFiles } of plan) {
      // Mirror CLI `add`: an existing components/ui file may carry the
      // designer's own edits, so reinstalling must not silently replace
      // it with the packaged version behind a success response.
      if (fs.existsSync(path.join(uiDir, destName))) {
        keptExisting.push(id);
      } else {
        fs.writeFileSync(path.join(uiDir, destName), code, 'utf-8');
        installed.push(id);
      }
      for (const supportFile of supportFiles) {
        if (!fs.existsSync(path.join(uiDir, supportFile.destName))) {
          fs.copyFileSync(path.join(pkgRoot, 'components', 'ui', supportFile.srcName), path.join(uiDir, supportFile.destName));
        }
      }
      ensureUiBarrelExport(uiDir, destName.replace(/\.tsx$/i, ''));
    }
    const loaded = loadProjectRegistry(cwd);
    saveProjectRegistry(cwd, loaded.registry);
    writeAtomManifest(cwd, loaded.registry);
    refreshInstructionsFor(cwd);
    sendJson(res, 200, { success: true, installed, keptExisting, addedDeps: preview.addedDeps });
  } catch (err: unknown) {
    sendJson(res, 400, { success: false, error: err instanceof Error ? err.message : 'Install failed' });
  }
  return true;
}
  return false;
}
