import fs from 'fs';
import os from 'os';
import path from 'path';
import type { AddressInfo } from 'net';
import { afterEach, describe, expect, it } from 'vitest';
import { startLocalTokenStudio } from '../src/studioServer';
import { verifyAtomManifestChecksum } from '../lib/services/atomManifest';

const roots: string[] = [];
const servers: Array<ReturnType<typeof startLocalTokenStudio>> = [];

function write(root: string, rel: string, content: string) {
  const file = path.join(root, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content, 'utf-8');
}

async function startStudio(root: string): Promise<string> {
  const server = startLocalTokenStudio({ cwd: root, port: 0 });
  servers.push(server);
  await new Promise<void>((resolve) => {
    if (server.listening) resolve();
    else server.once('listening', () => resolve());
  });
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

afterEach(async () => {
  for (const server of servers.splice(0)) {
    server.closeAllConnections?.();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
  for (const root of roots.splice(0)) fs.rmSync(root, { recursive: true, force: true });
});

describe('studio sync + local component toggle API', () => {
  it('sync discovers src/components, toggle unregisters and re-registers with valid contentHash', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-studio-toggle-'));
    roots.push(root);
    write(
      root,
      'src/components/shell/LogsaverShell.tsx',
      [
        "import { Navbar, Sidebar } from '@/components/ui';",
        'export interface LogsaverShellProps { title: string }',
        'export function LogsaverShell(props: LogsaverShellProps) {',
        '  return (<div><Navbar /><Sidebar /></div>);',
        '}',
      ].join('\n')
    );
    const base = await startStudio(root);

    const syncRes = await fetch(`${base}/api/studio/sync`, { method: 'POST' });
    expect(syncRes.status).toBe(200);
    const sync = await syncRes.json();
    expect(sync.success).toBe(true);
    expect(sync.componentsRelDirs).toContain('src/components');
    expect(sync.discoveredFiles).toContain('src/components/shell/LogsaverShell.tsx');
    expect(sync.newComponentIds).toContain('logsaver-shell');
    const local = sync.localComponents.find((c: any) => c.id === 'logsaver-shell');
    expect(local?.registered).toBe(true);
    expect(local?.composedOf).toEqual(expect.arrayContaining(['navbar', 'sidebar']));
    expect(typeof sync.manifestContentHash).toBe('string');

    const manifestRes = await fetch(`${base}/api/studio/manifest`);
    const manifestData = await manifestRes.json();
    expect(verifyAtomManifestChecksum(manifestData.manifest)).toBe(true);
    expect(
      manifestData.manifest.components.some((c: any) => c.id === 'logsaver-shell')
    ).toBe(true);

    // Unregister: SSOT + manifest drop it, discovery lists it unregistered.
    const offRes = await fetch(`${base}/api/studio/components/toggle`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: 'logsaver-shell', registered: false }),
    });
    expect(offRes.status).toBe(200);
    const off = await offRes.json();
    expect(off.success).toBe(true);
    expect(off.localComponents.find((c: any) => c.id === 'logsaver-shell')?.registered).toBe(false);
    expect(off.registry.components.some((c: any) => c.id === 'logsaver-shell')).toBe(false);
    expect(off.registry.excludedComponentIds).toContain('logsaver-shell');

    const manifestAfterOff = await (await fetch(`${base}/api/studio/manifest`)).json();
    expect(verifyAtomManifestChecksum(manifestAfterOff.manifest)).toBe(true);
    expect(
      manifestAfterOff.manifest.components.some((c: any) => c.id === 'logsaver-shell')
    ).toBe(false);
    expect(manifestAfterOff.drift.ok).toBe(true);

    // A later sync must not silently re-register it.
    const syncAgain = await (await fetch(`${base}/api/studio/sync`, { method: 'POST' })).json();
    expect(syncAgain.registry.components.some((c: any) => c.id === 'logsaver-shell')).toBe(false);
    expect(syncAgain.localComponents.find((c: any) => c.id === 'logsaver-shell')?.registered).toBe(false);

    // Re-register.
    const onRes = await fetch(`${base}/api/studio/components/toggle`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: 'logsaver-shell', registered: true }),
    });
    expect(onRes.status).toBe(200);
    const on = await onRes.json();
    expect(on.registry.components.some((c: any) => c.id === 'logsaver-shell')).toBe(true);
    expect(on.localComponents.find((c: any) => c.id === 'logsaver-shell')?.registered).toBe(true);
    const manifestAfterOn = await (await fetch(`${base}/api/studio/manifest`)).json();
    expect(verifyAtomManifestChecksum(manifestAfterOn.manifest)).toBe(true);
    expect(manifestAfterOn.drift.ok).toBe(true);
  });

  it('rejects toggling package or unknown components and Figma-null origins', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-studio-toggle-'));
    roots.push(root);
    const base = await startStudio(root);
    for (const id of ['button', 'does-not-exist']) {
      const res = await fetch(`${base}/api/studio/components/toggle`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, registered: false }),
      });
      expect(res.status).toBe(404);
    }
    const badBody = await fetch(`${base}/api/studio/components/toggle`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: 'button' }),
    });
    expect(badBody.status).toBe(400);
    const nullOrigin = await fetch(`${base}/api/studio/components/toggle`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'null' },
      body: JSON.stringify({ id: 'button', registered: false }),
    });
    expect(nullOrigin.status).toBe(403);
  });
});
