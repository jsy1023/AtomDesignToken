// POST /api/studio/save accepted any object as `registry`: `{}` (or `[]`)
// normalized to zero components + default palette/status tokens and
// overwrote tokens/tokens.json behind a success response, and a
// shape-wrong `tokensJson` string was written verbatim (compile failure
// silently fell back to generated CSS). Same wipe class as POST /api/tokens.
import fs from 'fs';
import os from 'os';
import path from 'path';
import http from 'http';
import type { AddressInfo } from 'net';
import { afterEach, describe, expect, it } from 'vitest';
import { startLocalTokenStudio } from '../src/studioServer';
import { loadProjectRegistry } from '../lib/services/studioRegistryServer';
import { exportStudioToTokensJson } from '../lib/services/studioEngine';

const tempDirs: string[] = [];
const servers: http.Server[] = [];

function createTempProject(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-studio-save-shape-'));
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

async function startStudio(cwd: string): Promise<string> {
  const server = startLocalTokenStudio({ port: 0, cwd });
  servers.push(server);
  await new Promise<void>((resolve) => {
    if (server.listening) resolve();
    else server.once('listening', () => resolve());
  });
  const addr = server.address() as AddressInfo;
  return `http://127.0.0.1:${addr.port}`;
}

async function postSave(base: string, body: unknown) {
  const res = await fetch(`${base}/api/studio/save`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return { status: res.status, json: (await res.json()) as { success?: boolean; error?: string } };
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

describe('POST /api/studio/save shape validation', () => {
  it('rejects shape-wrong registries without touching tokens.json', async () => {
    const dir = createTempProject();
    const base = await startStudio(dir);
    const tokensPath = path.join(dir, 'tokens', 'tokens.json');
    const before = fs.readFileSync(tokensPath, 'utf-8');

    const bodies: unknown[] = [
      { registry: {} },
      { registry: [] },
      { registry: { components: 'button', statusTokens: [], paletteVariables: [] } },
      { registry: { components: [], statusTokens: 'x', paletteVariables: [] } },
      { registry: { components: [42], statusTokens: [], paletteVariables: [] } },
    ];
    for (const body of bodies) {
      const { status, json } = await postSave(base, body);
      expect(status, JSON.stringify(body)).toBe(400);
      expect(json.success).toBe(false);
      expect(json.error).toMatch(/registry/i);
      expect(fs.readFileSync(tokensPath, 'utf-8')).toBe(before);
    }
  });

  it('rejects a shape-wrong tokensJson instead of writing it verbatim', async () => {
    const dir = createTempProject();
    const base = await startStudio(dir);
    const tokensPath = path.join(dir, 'tokens', 'tokens.json');
    const before = fs.readFileSync(tokensPath, 'utf-8');
    const { registry } = loadProjectRegistry(dir);

    for (const tokensJson of ['not json', '{"tokens":"x"}', '[]']) {
      const { status, json } = await postSave(base, { registry, tokensJson });
      expect(status, tokensJson).toBe(400);
      expect(json.success).toBe(false);
      expect(json.error).toMatch(/tokensJson/i);
      expect(fs.readFileSync(tokensPath, 'utf-8')).toBe(before);
    }
  });

  it('rejects a CSS-injecting token value instead of falling back to unvalidated CSS', async () => {
    const dir = createTempProject();
    const base = await startStudio(dir);
    const tokensPath = path.join(dir, 'tokens', 'tokens.json');
    const cssPath = path.join(dir, 'css', 'atom-ui.css');
    const beforeTokens = fs.readFileSync(tokensPath, 'utf-8');
    const beforeCss = fs.readFileSync(cssPath, 'utf-8');
    const { registry } = loadProjectRegistry(dir);
    const injected = '#fff; } body { display: none } /*';
    registry.paletteVariables = registry.paletteVariables.map((p) =>
      p.id === '--atom-palette-blue-600' ? { ...p, value: injected } : p
    );

    // The studio UI sends a client-generated cssString alongside the
    // registry; a compile failure must not silently write that
    // unvalidated CSS (or the injected tokens.json) behind success.
    const { status, json } = await postSave(base, {
      registry,
      cssString: `:root { --atom-palette-blue-600: ${injected}; }`,
    });
    expect(status).toBe(400);
    expect(json.success).toBe(false);
    expect(fs.readFileSync(tokensPath, 'utf-8')).toBe(beforeTokens);
    expect(fs.readFileSync(cssPath, 'utf-8')).toBe(beforeCss);
  });

  it('rejects an empty components array instead of wiping every registered component', async () => {
    const dir = createTempProject();
    const base = await startStudio(dir);
    const tokensPath = path.join(dir, 'tokens', 'tokens.json');
    const before = fs.readFileSync(tokensPath, 'utf-8');
    const { registry } = loadProjectRegistry(dir);
    expect(registry.components.length).toBeGreaterThan(0);

    // A stale/partial studio payload whose components failed to load used
    // to save behind success and erase all components from the SSOT +
    // manifest, after which every plan failed with unknown-component.
    const { status, json } = await postSave(base, {
      registry: { ...registry, components: [] },
    });
    expect(status).toBe(400);
    expect(json.success).toBe(false);
    expect(json.error).toMatch(/components/i);
    expect(fs.readFileSync(tokensPath, 'utf-8')).toBe(before);
  });

  it('rejects duplicate component/palette ids instead of silently keeping one', async () => {
    const dir = createTempProject();
    const base = await startStudio(dir);
    const tokensPath = path.join(dir, 'tokens', 'tokens.json');
    const before = fs.readFileSync(tokensPath, 'utf-8');
    const { registry } = loadProjectRegistry(dir);

    const dupComponent = {
      ...registry,
      components: [...registry.components, { ...registry.components[0] }],
    };
    const dupPalette = {
      ...registry,
      paletteVariables: [
        ...registry.paletteVariables,
        { ...registry.paletteVariables[0], value: '#000000' },
      ],
    };
    for (const body of [{ registry: dupComponent }, { registry: dupPalette }]) {
      const { status, json } = await postSave(base, body);
      expect(status).toBe(400);
      expect(json.success).toBe(false);
      expect(json.error).toMatch(/duplicate/i);
      expect(fs.readFileSync(tokensPath, 'utf-8')).toBe(before);
    }
  });

  it('rejects empty palette/status arrays instead of resetting custom tokens to defaults', async () => {
    const dir = createTempProject();
    const base = await startStudio(dir);
    const tokensPath = path.join(dir, 'tokens', 'tokens.json');
    const before = fs.readFileSync(tokensPath, 'utf-8');
    const { registry } = loadProjectRegistry(dir);
    expect(registry.paletteVariables.length).toBeGreaterThan(0);
    expect(registry.statusTokens.length).toBeGreaterThan(0);

    // Same stale/partial payload class as empty components: an empty
    // palette/status array used to fall back to the packaged defaults
    // behind success, silently discarding the designer's custom token
    // values (and any extra palette tokens) in the SSOT.
    for (const field of ['paletteVariables', 'statusTokens'] as const) {
      const { status, json } = await postSave(base, {
        registry: { ...registry, [field]: [] },
      });
      expect(status, field).toBe(400);
      expect(json.success).toBe(false);
      expect(json.error).toMatch(new RegExp(field, 'i'));
      expect(fs.readFileSync(tokensPath, 'utf-8')).toBe(before);
    }
  });

  it('rejects duplicate theme ids instead of silently keeping one theme', async () => {
    const dir = createTempProject();
    const base = await startStudio(dir);
    const tokensPath = path.join(dir, 'tokens', 'tokens.json');
    const before = fs.readFileSync(tokensPath, 'utf-8');
    const { registry } = loadProjectRegistry(dir);
    expect(registry.themes?.length).toBeGreaterThan(0);

    const { status, json } = await postSave(base, {
      registry: {
        ...registry,
        themes: [...(registry.themes ?? []), { ...registry.themes![0] }],
      },
    });
    expect(status).toBe(400);
    expect(json.success).toBe(false);
    expect(json.error).toMatch(/duplicate/i);
    expect(fs.readFileSync(tokensPath, 'utf-8')).toBe(before);
  });

  it('preserves SSOT sections the registry cannot represent on a studio save', async () => {
    const dir = createTempProject();
    const tokensPath = path.join(dir, 'tokens', 'tokens.json');
    // Designer-customized SSOT sections that have no registry field:
    // brand/name plus the shadow/layout/breakpoint/motion palette groups
    // (paletteVariables only carries color/spacing/radius/typography).
    const doc = JSON.parse(fs.readFileSync(tokensPath, 'utf-8'));
    doc.brand = { name: '내 브랜드', slogan: '유지되어야 함' };
    doc.name = '내 시스템';
    doc.palette.shadow.sm.$value = '0 9px 99px rgb(1 2 3 / 0.5)';
    doc.palette.layout.container.sm.$value = '777px';
    doc.palette.breakpoint.sm.$value = '555px';
    doc.palette.motion.duration.instant.$value = '321ms';
    fs.writeFileSync(tokensPath, JSON.stringify(doc, null, 2), 'utf-8');

    const base = await startStudio(dir);
    const { registry } = loadProjectRegistry(dir);
    // Exactly what StudioContext.handleSaveToProject sends on an ordinary
    // (non-brand) save: registry without brand + a client-generated
    // tokensJson rendered from the packaged defaults, not this project.
    const tokensJson = exportStudioToTokensJson(
      registry.paletteVariables,
      registry.components,
      registry.statusTokens,
      { activeThemeId: registry.activeThemeId, themes: registry.themes }
    );
    const { status, json } = await postSave(base, { registry, tokensJson });
    expect(status).toBe(200);
    expect(json.success).toBe(true);

    const after = JSON.parse(fs.readFileSync(tokensPath, 'utf-8'));
    expect(after.brand).toEqual({ name: '내 브랜드', slogan: '유지되어야 함' });
    expect(after.name).toBe('내 시스템');
    expect(after.palette.shadow.sm.$value).toBe('0 9px 99px rgb(1 2 3 / 0.5)');
    expect(after.palette.layout.container.sm.$value).toBe('777px');
    expect(after.palette.breakpoint.sm.$value).toBe('555px');
    expect(after.palette.motion.duration.instant.$value).toBe('321ms');
  });

  it('still saves a valid registry', async () => {
    const dir = createTempProject();
    const base = await startStudio(dir);
    const { registry } = loadProjectRegistry(dir);

    const { status, json } = await postSave(base, { registry });
    expect(status).toBe(200);
    expect(json.success).toBe(true);
  });
});
