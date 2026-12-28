// Studio install-components reported clean success even when the
// installed component imports a package the project never declared
// (Alert -> lucide-react): the designer's next build failed with
// "Cannot find module" and no hint from the install that caused it.
// CLI add/init/recipe already warn via missingExternalPackages; the
// studio route must report missingPackages and the onboarding UI must
// surface install warnings (missing packages, kept files) instead of
// only "설치 완료".
import fs from 'fs';
import os from 'os';
import path from 'path';
import http from 'http';
import type { AddressInfo } from 'net';
import { afterEach, describe, expect, it } from 'vitest';
import { startLocalTokenStudio } from '../src/studioServer';

const tempDirs: string[] = [];
const servers: http.Server[] = [];

afterEach(async () => {
  while (servers.length > 0) {
    const server = servers.pop()!;
    server.closeAllConnections?.();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
  }
});

function tempProject(declared: Record<string, string>): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-studio-missing-pkg-'));
  tempDirs.push(dir);
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'css'), { recursive: true });
  fs.copyFileSync(
    path.resolve(process.cwd(), 'tokens', 'tokens.json'),
    path.join(dir, 'tokens', 'tokens.json')
  );
  fs.writeFileSync(path.join(dir, 'css', 'atom-ui.css'), ':root {}\n', 'utf-8');
  fs.writeFileSync(
    path.join(dir, 'package.json'),
    JSON.stringify({ name: 'fixture', dependencies: declared }, null, 2),
    'utf-8'
  );
  return dir;
}

async function install(dir: string, ids: string[]) {
  const server = startLocalTokenStudio({ port: 0, cwd: dir });
  servers.push(server);
  await new Promise<void>((resolve) => {
    if (server.listening) resolve();
    else server.once('listening', () => resolve());
  });
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const res = await fetch(`${base}/api/studio/install-components`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ids }),
  });
  return { status: res.status, json: (await res.json()) as Record<string, unknown> };
}

describe('studio install reports undeclared external packages', () => {
  it('names lucide-react when Alert is installed without it declared', async () => {
    const { status, json } = await install(tempProject({}), ['alert']);
    expect(status).toBe(200);
    expect(json.success).toBe(true);
    expect(json.missingPackages).toContain('lucide-react');
  });

  it('stays quiet when the package is declared', async () => {
    const { status, json } = await install(
      tempProject({ 'lucide-react': '^0.400.0' }),
      ['alert']
    );
    expect(status).toBe(200);
    expect(json.missingPackages).toEqual([]);
  });

  it('onboarding UI surfaces install warnings, not only completion', () => {
    const ui = fs.readFileSync(
      path.resolve(process.cwd(), 'components/studio/onboarding/StudioOnboardingWizard.tsx'),
      'utf-8'
    );
    expect(ui).toContain('missingPackages');
    expect(ui).toContain('keptSupportFiles');
    expect(ui).toContain('keptExisting');
  });
});
