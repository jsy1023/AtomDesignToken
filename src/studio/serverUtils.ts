import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { loadProjectRegistry } from '../../lib/services/studioRegistryServer';
import { buildAtomManifest } from '../../lib/services/atomManifest';
import { refreshAiInstructions } from '../../lib/services/aiInstructions';
import { decodeAuthoredText } from '../../packages/figma-plugin/src/strictJson';

export function readProjectFile(cwd: string, file: string): string | null {
  try { return decodeAuthoredText(fs.readFileSync(path.join(cwd, file))); } catch { return null; }
}
export function refreshInstructionsFor(cwd: string) {
  const { registry } = loadProjectRegistry(cwd);
  const { manifest } = buildAtomManifest(cwd, registry);
  return refreshAiInstructions(manifest, (f) => readProjectFile(cwd, f),
    (f, content) => fs.writeFileSync(path.join(cwd, f), content));
}

export function getStudioDistDir(): string {
  try {
    if (typeof __dirname !== 'undefined') {
      // Bundled: __dirname is dist/. Source (tests/dev): src/studio/.
      return path.basename(__dirname) === 'studio' && path.basename(path.dirname(__dirname)) === 'src'
        ? path.resolve(process.cwd(), 'dist', 'studio')
        : path.resolve(__dirname, 'studio');
    }
    const currentFile = fileURLToPath(import.meta.url);
    return path.resolve(path.dirname(currentFile), 'studio');
  } catch {
    return path.resolve(process.cwd(), 'dist', 'studio');
  }
}

export function openBrowserUrl(targetUrl: string) {
  try {
    const platform = process.platform;
    let child;
    if (platform === 'win32') {
      child = spawn('cmd', ['/c', 'start', '', targetUrl], {
        detached: true,
        stdio: 'ignore',
        windowsHide: true,
      });
    } else if (platform === 'darwin') {
      child = spawn('open', [targetUrl], { detached: true, stdio: 'ignore' });
    } else {
      child = spawn('xdg-open', [targetUrl], { detached: true, stdio: 'ignore' });
    }
    child.unref();
  } catch {
    // Non-fatal: user can still open the printed URL manually.
  }
}

