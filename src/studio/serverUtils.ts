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
    const moduleDir = typeof __dirname !== 'undefined'
      ? __dirname
      : path.dirname(fileURLToPath(import.meta.url));
    // Bundled: moduleDir is dist/. Source (tests/dev): src/studio/, so
    // the SPA build lives in the package's own dist/studio — never in
    // the consumer project's cwd, where `npm run build:studio` in the
    // package folder would have no effect on what gets served.
    return path.basename(moduleDir) === 'studio' && path.basename(path.dirname(moduleDir)) === 'src'
      ? path.resolve(moduleDir, '..', '..', 'dist', 'studio')
      : path.resolve(moduleDir, 'studio');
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


/** A missing or stale dist/studio silently serves the fallback or an
 *  old UI; say so up front instead of debugging a phantom build. */
export function warnIfStudioDistStale(): void {
  const studioIndex = path.join(getStudioDistDir(), 'index.html');
  if (!fs.existsSync(studioIndex)) {
    console.log('   ⚠️ Studio UI 빌드(dist/studio)가 없어 간이 화면으로 실행됩니다. 패키지 폴더에서 `npm run build:studio`를 실행하세요.');
    return;
  }
  const srcDir = path.join(path.resolve(getStudioDistDir(), '..', '..'), 'components', 'studio');
  if (!fs.existsSync(srcDir)) return;
  const newestSrc = (dir: string): number => fs.readdirSync(dir, { withFileTypes: true })
    .reduce((max, e) => Math.max(max, e.isDirectory()
      ? newestSrc(path.join(dir, e.name))
      : fs.statSync(path.join(dir, e.name)).mtimeMs), 0);
  if (newestSrc(srcDir) > fs.statSync(studioIndex).mtimeMs) {
    console.log('   ⚠️ Studio UI 소스가 빌드(dist/studio)보다 최신입니다. 화면이 옛 버전일 수 있어요 — `npm run build:studio` 후 다시 실행하세요.');
  }
}
