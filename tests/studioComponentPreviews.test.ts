import type { AddressInfo } from 'net';
import { afterEach, describe, expect, it } from 'vitest';
import { startLocalTokenStudio } from '../src/studioServer';
import { buildComponentPreviewList } from '../lib/services/studioPreviews';
import type { AtomManifest } from '../lib/services/atomManifest';

const servers: ReturnType<typeof startLocalTokenStudio>[] = [];

async function startStudio(): Promise<string> {
  const studio = startLocalTokenStudio({ port: 0, cwd: process.cwd() });
  servers.push(studio);
  await new Promise<void>((resolve) => {
    if (studio.listening) resolve();
    else studio.once('listening', () => resolve());
  });
  const addr = studio.address() as AddressInfo;
  return `http://127.0.0.1:${addr.port}`;
}

afterEach(async () => {
  while (servers.length > 0) {
    const server = servers.pop();
    if (server) await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

describe('studio component preview list', () => {
  it('pure builder maps availability, urls, and counts', () => {
    const manifest = {
      contentHash: 'abc',
      components: [
        {
          id: 'button', name: 'Button', category: 'action', sourcePath: 'components/ui/Button.tsx',
          installed: true, variants: ['primary'], types: ['solid'], slots: [],
          figma: { componentSetName: 'AtomSystem / Button' },
        },
        {
          id: 'sheet', name: 'Sheet', category: 'overlay', sourcePath: null,
          installed: false, variants: [], types: [], slots: ['default'],
          figma: { componentSetName: 'AtomSystem / Sheet' },
        },
      ],
    } as unknown as AtomManifest;
    const list = buildComponentPreviewList(manifest, (id) =>
      id === 'button' ? { relPath: 'components/ui/Button.tsx' } : null,
    );
    expect(list.counts).toEqual({ total: 2, installed: 1, previewAvailable: 1 });
    expect(list.previews[0].previewUrl).toBe('/api/studio/preview-frame?component=button');
    expect(list.previews[1].previewAvailable).toBe(false);
    expect(list.previews[1].previewUrl).toBeNull();
    expect(list.manifestContentHash).toBe('abc');
  });

  it('endpoint lists every manifest component with preview state', async () => {
    const base = await startStudio();
    const res = await fetch(`${base}/api/studio/component-previews`);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.success).toBe(true);
    expect(data.counts.total).toBe(data.previews.length);
    expect(data.counts.total).toBeGreaterThanOrEqual(36);
    const button = data.previews.find((p: { id: string }) => p.id === 'button');
    expect(button.previewAvailable).toBe(true);
    expect(button.previewRelPath).toContain('Button.tsx');
    expect(button.figmaComponentSetName).toContain('Button');
    expect(data.manifestContentHash).toMatch(/^[a-f0-9]{64}$/);
  });
});
