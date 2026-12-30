import fs from 'fs';
import os from 'os';
import path from 'path';
import type { AddressInfo } from 'net';
import { afterEach, describe, expect, it } from 'vitest';
import { startLocalTokenStudio } from '../src/studioServer';
import { buildComponentPreviewList } from '../lib/services/studioPreviews';
import type { AtomManifest } from '../lib/services/atomManifest';

const servers: ReturnType<typeof startLocalTokenStudio>[] = [];

const tempDirs: string[] = [];

async function startStudio(cwd: string = process.cwd()): Promise<string> {
  const studio = startLocalTokenStudio({ port: 0, cwd });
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
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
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
    const list = buildComponentPreviewList(manifest, (component) =>
      component.id === 'button' ? { relPath: 'components/ui/Button.tsx' } : null,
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

  it('previews nested local components and acronym exports by manifest sourcePath/exportName', async () => {
    // Recursive discovery registers src/components/billing/html-card.tsx
    // as htmlcard (export HTMLCard) and components/ui/pdf-viewer.tsx as
    // pdf-viewer (export PDFViewer). Resolving previews from the id
    // alone searched only flat component dirs (nested file missed,
    // preview 404) and guessed PdfViewer, so the frame silently
    // rendered the first function export (helperLabel) instead.
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-studio-preview-source-'));
    tempDirs.push(root);
    const write = (rel: string, content: string) => {
      const file = path.join(root, rel);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, content, 'utf-8');
    };
    fs.mkdirSync(path.join(root, 'tokens'), { recursive: true });
    fs.copyFileSync(
      path.resolve(process.cwd(), 'tokens', 'tokens.json'),
      path.join(root, 'tokens', 'tokens.json'),
    );
    write('css/atom-ui.css', ':root {}\n');
    write('src/components/billing/html-card.tsx', 'export function HTMLCard() { return null; }\n');
    write(
      'components/ui/pdf-viewer.tsx',
      'export function helperLabel() { return "helper"; }\nexport function PDFViewer() { return null; }\n',
    );

    const base = await startStudio(root);
    const list = await (await fetch(`${base}/api/studio/component-previews`)).json();
    const card = list.previews.find((p: { id: string }) => p.id === 'htmlcard');
    expect(card.previewAvailable).toBe(true);
    expect(card.previewRelPath).toBe('src/components/billing/html-card.tsx');
    const viewer = list.previews.find((p: { id: string }) => p.id === 'pdf-viewer');
    expect(viewer.previewAvailable).toBe(true);
    expect(viewer.previewRelPath).toBe('components/ui/pdf-viewer.tsx');

    const cardFrame = await fetch(`${base}/api/studio/preview-frame?component=htmlcard`);
    expect(cardFrame.status).toBe(200);
    // The preview host labels itself with the resolved export name.
    expect(await cardFrame.text()).toContain('"HTMLCard"');

    const viewerFrame = await fetch(`${base}/api/studio/preview-frame?component=pdf-viewer`);
    expect(viewerFrame.status).toBe(200);
    const viewerHtml = await viewerFrame.text();
    expect(viewerHtml).toContain('"PDFViewer"');
    expect(viewerHtml).not.toContain('"PdfViewer"');

    const meta = await (await fetch(
      `${base}/api/studio/component-preview-meta?component=htmlcard`,
    )).json();
    expect(meta).toEqual({ available: true, relPath: 'src/components/billing/html-card.tsx' });
  });
});
