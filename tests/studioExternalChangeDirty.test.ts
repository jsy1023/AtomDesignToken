import fs from 'fs';
import os from 'os';
import path from 'path';
import http from 'http';
import type { AddressInfo } from 'net';
import { afterEach, describe, expect, it } from 'vitest';
import { startLocalTokenStudio } from '../src/studioServer';
import { createExternalChangeWatcher, ssotWatchTargets } from '../src/studio/eventsRoute';
import { isSaveShortcut, isStudioDirty, snapshotStudioEditableState } from '../lib/services/studioDirty';

const tempDirs: string[] = [];
const servers: http.Server[] = [];

function createTempProject(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-studio-events-'));
  tempDirs.push(dir);
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'css'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'templates'), { recursive: true });
  fs.copyFileSync(
    path.resolve(process.cwd(), 'tokens', 'tokens.json'),
    path.join(dir, 'tokens', 'tokens.json')
  );
  fs.writeFileSync(path.join(dir, 'css', 'atom-ui.css'), ':root {}\n', 'utf-8');
  return dir;
}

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

describe('studio global dirty tracking', () => {
  const base = {
    themes: [{ id: 'a' }],
    selectedThemeId: 'a',
    statusTokens: [],
    paletteVariables: [{ id: 'blue-500', value: '#000' }],
    components: [],
    brandConfig: { name: 'Brand' },
  };

  it('is clean before a baseline exists and after load/save baseline', () => {
    const snap = snapshotStudioEditableState(base);
    expect(isStudioDirty(null, snap)).toBe(false);
    expect(isStudioDirty(snap, snapshotStudioEditableState({ ...base }))).toBe(false);
  });

  it('detects palette, component, brand and theme edits alike', () => {
    const snap = snapshotStudioEditableState(base);
    expect(isStudioDirty(snap, snapshotStudioEditableState({ ...base, selectedThemeId: 'b' }))).toBe(true);
    expect(
      isStudioDirty(snap, snapshotStudioEditableState({ ...base, paletteVariables: [{ id: 'blue-500', value: '#fff' }] }))
    ).toBe(true);
    expect(isStudioDirty(snap, snapshotStudioEditableState({ ...base, components: [{ id: 'x' }] }))).toBe(true);
    expect(isStudioDirty(snap, snapshotStudioEditableState({ ...base, brandConfig: { name: 'Other' } }))).toBe(true);
  });

  it('matches Ctrl+S / Cmd+S only', () => {
    expect(isSaveShortcut({ key: 's', ctrlKey: true })).toBe(true);
    expect(isSaveShortcut({ key: 'S', metaKey: true })).toBe(true);
    expect(isSaveShortcut({ key: 's' })).toBe(false);
    expect(isSaveShortcut({ key: 's', ctrlKey: true, shiftKey: true })).toBe(false);
    expect(isSaveShortcut({ key: 's', ctrlKey: true, altKey: true })).toBe(false);
    expect(isSaveShortcut({ key: 'a', ctrlKey: true })).toBe(false);
  });
});

describe('studio bundle stays browser-safe', () => {
  it('studioEngine does not import the node:fs component scaffold', () => {
    // Regression: semanticSolidFill lived in componentScaffold (node:fs),
    // so build:lib failed bundling dist/studio. It now lives in a
    // browser-safe module both sides import.
    const engine = fs.readFileSync(path.resolve(process.cwd(), 'lib/services/studioEngine.ts'), 'utf-8');
    expect(engine).not.toContain("from './componentScaffold'");
    expect(engine).toContain("from './semanticSolidFill'");
  });
});

describe('external SSOT change watcher', () => {
  it('watches tokens, manifest and templates', () => {
    expect(ssotWatchTargets('tokens/tokens.json')).toEqual([
      'tokens/tokens.json',
      'atom.manifest.json',
      'templates',
    ]);
  });

  it('reports external edits after debounce and stays silent for own writes', async () => {
    const dir = createTempProject();
    const watcher = createExternalChangeWatcher({
      cwd: dir,
      targets: ssotWatchTargets('tokens/tokens.json'),
      debounceMs: 30,
    });
    const events: string[][] = [];
    watcher.subscribe((event) => events.push(event.files));
    try {
      // Own write: re-baselined before the debounce fires -> no echo.
      fs.appendFileSync(path.join(dir, 'tokens', 'tokens.json'), '\n');
      watcher.refreshBaseline();
      await new Promise((resolve) => setTimeout(resolve, 150));
      expect(events).toEqual([]);

      // External edit: reported, naming the changed file.
      fs.writeFileSync(path.join(dir, 'templates', 'new.json'), '{}\n');
      await viWaitFor(() => events.length > 0);
      expect(events[0]).toContain('templates');
    } finally {
      watcher.close();
    }
  });
});

async function viWaitFor(check: () => boolean, timeoutMs = 3000): Promise<void> {
  const start = Date.now();
  while (!check()) {
    if (Date.now() - start > timeoutMs) throw new Error('timed out waiting for condition');
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
}

describe('GET /api/studio/events SSE', () => {
  it('streams ssot-changed when a watched file changes on disk', async () => {
    const dir = createTempProject();
    const server = startLocalTokenStudio({ port: 0, cwd: dir });
    servers.push(server);
    await new Promise<void>((resolve) => {
      if (server.listening) resolve();
      else server.once('listening', () => resolve());
    });
    const addr = server.address() as AddressInfo;
    const base = `http://127.0.0.1:${addr.port}`;

    const controller = new AbortController();
    const res = await fetch(`${base}/api/studio/events`, { signal: controller.signal });
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/event-stream');

    const reader = res.body!.getReader();
    const decoder = new TextDecoder();
    let received = '';
    const readUntil = (async () => {
      while (!received.includes('ssot-changed')) {
        const { done, value } = await reader.read();
        if (done) break;
        received += decoder.decode(value, { stream: true });
      }
    })();

    // External edit (as CLI/MCP/Figma would do).
    await new Promise((resolve) => setTimeout(resolve, 100));
    fs.appendFileSync(path.join(dir, 'tokens', 'tokens.json'), '\n');

    await Promise.race([
      readUntil,
      new Promise((_, reject) => setTimeout(() => reject(new Error(`no SSE event; got: ${received}`)), 5000)),
    ]);
    expect(received).toContain('tokens/tokens.json');
    controller.abort();
  });
});
