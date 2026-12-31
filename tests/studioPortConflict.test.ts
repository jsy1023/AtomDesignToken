import fs from 'fs';
import os from 'os';
import path from 'path';
import http from 'http';
import type { AddressInfo } from 'net';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { startLocalTokenStudio } from '../src/studioServer';
import { startFloatingThemeServer } from '../src/themeFloatingServer';

// A designer who still has yesterday's studio running (or any other dev
// server on 4000) and runs `npx atomsystem studio` again must get a plain
// explanation and the --port escape hatch, not a raw Node stack trace
// from an unhandled 'error' event. Same for the floating theme server.

const tempDirs: string[] = [];
const servers: http.Server[] = [];

function createTempProject(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-studio-port-'));
  tempDirs.push(dir);
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'css'), { recursive: true });
  fs.copyFileSync(
    path.resolve(process.cwd(), 'tokens', 'tokens.json'),
    path.join(dir, 'tokens', 'tokens.json')
  );
  fs.writeFileSync(path.join(dir, 'css', 'atom-ui.css'), ':root {}\n', 'utf-8');
  return dir;
}

async function occupyPort(): Promise<number> {
  const blocker = http.createServer((_req, res) => res.end('busy'));
  servers.push(blocker);
  await new Promise<void>((resolve) => blocker.listen(0, '127.0.0.1', resolve));
  return (blocker.address() as AddressInfo).port;
}

async function waitForErrorLog(spy: ReturnType<typeof vi.spyOn>): Promise<string> {
  for (let i = 0; i < 100; i += 1) {
    const text = spy.mock.calls.map((call) => call.join(' ')).join('\n');
    if (text) return text;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  return '';
}

afterEach(async () => {
  process.exitCode = undefined;
  vi.restoreAllMocks();
  while (servers.length > 0) {
    const server = servers.pop()!;
    server.closeAllConnections?.();
    await new Promise<void>((resolve) => {
      if (!server.listening) resolve();
      else server.close(() => resolve());
    });
  }
  while (tempDirs.length > 0) {
    fs.rmSync(tempDirs.pop()!, { recursive: true, force: true });
  }
});

describe('local server port conflicts', () => {
  it('studio explains an occupied port and suggests --port instead of crashing', async () => {
    const cwd = createTempProject();
    const port = await occupyPort();
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    const studio = startLocalTokenStudio({ port, cwd });
    servers.push(studio);

    const message = await waitForErrorLog(errorSpy);
    expect(message).toContain(String(port));
    expect(message).toContain(`--port=${port + 1}`);
    expect(studio.listening).toBe(false);
    expect(process.exitCode).toBe(1);
  });

  it('floating theme server explains an occupied port the same way', async () => {
    const cwd = createTempProject();
    const port = await occupyPort();
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    const floating = startFloatingThemeServer({ port, cwd, openBrowser: false });
    servers.push(floating);

    const message = await waitForErrorLog(errorSpy);
    expect(message).toContain(String(port));
    expect(message).toContain(`--port=${port + 1}`);
    expect(floating.listening).toBe(false);
    expect(process.exitCode).toBe(1);
  });
});
