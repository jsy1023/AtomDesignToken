import { readTextFileSync } from './helpers/readText';
import path from 'path';
import type { AddressInfo } from 'net';
import { afterEach, describe, expect, it } from 'vitest';
import {
  collectResolvedTokenValues,
  type AtomManifest,
} from '../lib/services/atomManifest';
import {
  buildComponentTokenUsage,
  renderComponentTokenUsageMarkdown,
} from '../lib/services/componentTokenUsage';
import { startLocalTokenStudio } from '../src/studioServer';
import { getStudioHtml } from '../src/studio/studioHtml';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  readTextFileSync(path.join(REPO, 'atom.manifest.json')),
) as AtomManifest;
const values = collectResolvedTokenValues(REPO);

describe('per-component token usage from manifest bindings', () => {
  it('groups a token across variants/properties with its resolved value', () => {
    const usage = buildComponentTokenUsage(manifest, values);
    expect(usage).toHaveLength(manifest.components.length);

    const button = usage.find((c) => c.id === 'button');
    expect(button).toBeTruthy();
    const primary = button?.tokens.find((t) => t.token === '--atom-color-primary');
    expect(primary?.value).toMatch(/^#[0-9a-f]{6}$/i);
    expect(primary?.usages).toEqual([
      { variant: 'primary', property: 'background' },
      { variant: 'primary', property: 'borderColor' },
    ]);
    // Every manifest binding is accounted for exactly once.
    const manifestBindings = manifest.components.reduce(
      (sum, c) =>
        sum + Object.values(c.tokenBindings).reduce((s, props) => s + Object.keys(props).length, 0),
      0,
    );
    expect(usage.reduce((sum, c) => sum + c.bindingCount, 0)).toBe(manifestBindings);
    // Binding-site tokens have usages; CSS-attributed core tokens are
    // tokenRefs-only (no variant binding site) but still resolve.
    expect(usage.every((c) => c.tokens.every((t) => t.value !== null))).toBe(true);
    expect(
      usage.some((c) => c.tokens.some((t) => t.token === '--atom-bg-primary' && t.usages.length === 0)),
    ).toBe(true);
  });

  it('surfaces tokenRefs-only and unresolved tokens instead of hiding them', () => {
    const synthetic = {
      components: [
        {
          id: 'x',
          name: 'X',
          sourcePath: null,
          tokenBindings: { default: { background: '--atom-a' } },
          tokenRefs: ['--atom-a', '--atom-orphan'],
        },
      ],
    } as unknown as AtomManifest;
    const [x] = buildComponentTokenUsage(synthetic, { '--atom-a': '1px|2px' });
    expect(x.tokens).toEqual([
      { token: '--atom-a', value: '1px|2px', usages: [{ variant: 'default', property: 'background' }] },
      { token: '--atom-orphan', value: null, usages: [] },
    ]);
    const md = renderComponentTokenUsageMarkdown(synthetic, { '--atom-a': '1px|2px' });
    expect(md).toContain('`1px\\|2px`');
    expect(md).toContain('tokenRefs only, no binding site');
    expect(md).toContain('unresolved values: **1**');
  });

  it('docs/component-token-usage.md is in sync with manifest + SSOT values', () => {
    const doc = readTextFileSync(path.join(REPO, 'docs', 'component-token-usage.md'));
    expect(doc).toBe(renderComponentTokenUsageMarkdown(manifest, values));
    expect(doc).toContain('## `button`');
    expect(doc).toContain('| `--atom-color-primary` |');
    expect(doc).toContain('`primary · background`');
  });
});

describe('GET /api/studio/component-tokens', () => {
  const servers: ReturnType<typeof startLocalTokenStudio>[] = [];
  afterEach(async () => {
    while (servers.length) {
      const server = servers.pop();
      if (server) await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  it('serves token name/value/where-used and the studio detail section', async () => {
    const studio = startLocalTokenStudio({ port: 0, cwd: REPO });
    servers.push(studio);
    await new Promise<void>((resolve) =>
      studio.listening ? resolve() : studio.once('listening', () => resolve()),
    );
    const base = `http://127.0.0.1:${(studio.address() as AddressInfo).port}`;

    const res = await fetch(`${base}/api/studio/component-tokens?component=button`);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.success).toBe(true);
    expect(data.components).toHaveLength(1);
    const primary = data.components[0].tokens.find(
      (t: { token: string }) => t.token === '--atom-color-primary',
    );
    expect(primary.value).toMatch(/^#[0-9a-f]{6}$/i);
    expect(primary.usages).toContainEqual({ variant: 'primary', property: 'background' });
    expect(data.manifestContentHash).toMatch(/^[a-f0-9]{64}$/);

    const all = await (await fetch(`${base}/api/studio/component-tokens`)).json();
    expect(all.components.length).toBe(manifest.components.length);

    const missing = await fetch(`${base}/api/studio/component-tokens?component=nope`);
    expect(missing.status).toBe(404);

    // Fallback-shell content, asserted directly: after build:lib `/`
    // serves the dist SPA shell, so the suite must not depend on
    // whether build artifacts happen to exist.
    const homeRes = await fetch(`${base}/`);
    expect(homeRes.status).toBe(200);
    const home = getStudioHtml();
    expect(home).toContain('/api/studio/component-tokens');
    expect(home).toContain('토큰 사용 (이름 · 값 · 사용 위치)');
    expect(home).toContain('token-usage-table');
    // Variant cards no longer truncate bindings to the first four.
    expect(home).not.toContain('slice(0, 4)');
    // The served inline script must parse (a template-literal-escaped quote
    // once made the whole studio page a SyntaxError).
    const script = home.match(/<script>([\s\S]*)<\/script>/)?.[1] ?? '';
    expect(() => new Function(script)).not.toThrow();
  });
});
