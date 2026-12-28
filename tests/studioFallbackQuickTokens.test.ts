import fs from 'fs';
import http from 'http';
import os from 'os';
import path from 'path';
import vm from 'vm';
import type { AddressInfo } from 'net';
import { afterEach, describe, expect, it } from 'vitest';
import { getStudioHtml } from '../src/studio/studioHtml';
import { startLocalTokenStudio } from '../src/studioServer';

// Pattern audit (studio fallback quick tokens): the fallback studio
// shell (served when dist/studio is absent) offers Primary color +
// Radius quick-edit fields, but saveQuickTokens wrote the color to a
// top-level `color.brand['color-primary']` section the unified SSOT
// does not have and never read the radius field at all. POST
// /api/tokens accepted the document (extra sections pass the shape
// check), so the designer got a success toast while
// --atom-color-primary / --atom-radius-md stayed unchanged and a junk
// `color` section landed in tokens.json (silent wrong result).
describe('studio fallback quick token save', () => {
  it('writes primary + radius into the unified SSOT paths', async () => {
    const html = getStudioHtml();
    const match = html.match(
      /async function saveQuickTokens\(\) \{[\s\S]*?\n    \}/
    );
    expect(match).not.toBeNull();

    const doc = {
      palette: {
        color: {},
        spacing: {},
        radius: { md: { $value: '8px', variable: '--atom-radius-md' } },
      },
      theme: {
        semantic: {
          primary: { $value: '{palette.color.blue.600}', variable: '--atom-color-primary' },
        },
        presets: {},
      },
      components: {},
    };
    let posted: Record<string, any> | null = null;
    const context: Record<string, any> = {
      tokenUsageState: {},
      renderComponentDetail: () => {},
      showToast: () => {},
      document: {
        getElementById: (id: string) => ({
          value: id === 'quick-primary' ? '#ff0000' : '12px',
        }),
      },
      fetch: async (_url: string, init?: { body?: string }) => {
        if (init?.body) {
          posted = JSON.parse(init.body);
          return { json: async () => ({ success: true }) };
        }
        return { json: async () => JSON.parse(JSON.stringify(doc)) };
      },
    };
    vm.createContext(context);
    await vm.runInContext(`${match![0]}\nsaveQuickTokens()`, context);

    expect(posted).not.toBeNull();
    expect(posted!.theme.semantic.primary.$value).toBe('#ff0000');
    expect(posted!.palette.radius.md.$value).toBe('12px');
    expect(posted!.color).toBeUndefined();
  });

  const servers: http.Server[] = [];
  const tempDirs: string[] = [];
  afterEach(async () => {
    while (servers.length > 0) {
      const server = servers.pop()!;
      server.closeAllConnections?.();
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
    while (tempDirs.length > 0) {
      fs.rmSync(tempDirs.pop()!, { recursive: true, force: true });
    }
  });

  it('the saved values reach the compiled CSS through the real studio server', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-quick-tokens-'));
    tempDirs.push(dir);
    fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'css'), { recursive: true });
    fs.copyFileSync(
      path.resolve(process.cwd(), 'tokens', 'tokens.json'),
      path.join(dir, 'tokens', 'tokens.json')
    );
    fs.writeFileSync(path.join(dir, 'css', 'atom-ui.css'), ':root {}\n', 'utf-8');
    const server = startLocalTokenStudio({ port: 0, cwd: dir });
    servers.push(server);
    await new Promise<void>((resolve) => {
      if (server.listening) resolve();
      else server.once('listening', () => resolve());
    });
    const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

    const match = getStudioHtml().match(
      /async function saveQuickTokens\(\) \{[\s\S]*?\n    \}/
    );
    const toasts: string[] = [];
    const context: Record<string, any> = {
      tokenUsageState: {},
      renderComponentDetail: () => {},
      showToast: (msg: string) => toasts.push(msg),
      document: {
        getElementById: (id: string) => ({
          value: id === 'quick-primary' ? '#ff0000' : '12px',
        }),
      },
      fetch: (url: string, init?: RequestInit) => fetch(`${base}${url}`, init),
    };
    vm.createContext(context);
    await vm.runInContext(`${match![0]}\nsaveQuickTokens()`, context);

    expect(toasts.join(' ')).toContain('✓');
    const saved = JSON.parse(
      fs.readFileSync(path.join(dir, 'tokens', 'tokens.json'), 'utf-8')
    );
    expect(saved.theme.semantic.primary.$value).toBe('#ff0000');
    expect(saved.palette.radius.md.$value).toBe('12px');
    expect(saved.color).toBeUndefined();
    const css = fs.readFileSync(path.join(dir, 'css', 'tokens.css'), 'utf-8');
    expect(css).toContain('--atom-color-primary: #ff0000');
    expect(css).toContain('--atom-radius-md: 12px');
  });
});
