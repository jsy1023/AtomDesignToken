import fs from 'fs';
import os from 'os';
import path from 'path';
import type { AddressInfo } from 'net';
import { describe, expect, it } from 'vitest';
import { buildComponentPreviewHtml } from '../src/componentPreviewBundler';
import { startLocalTokenStudio } from '../src/studioServer';

function consumerProject(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-preview-ux-'));
  fs.mkdirSync(path.join(dir, 'src', 'components'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'public', 'fonts'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'logsaver-ux' }));
  fs.writeFileSync(path.join(dir, 'public', 'fonts', 'brand.woff2'), 'fake-font-bytes');
  fs.writeFileSync(path.join(dir, 'public', 'fonts', 'notes.txt'), 'not-a-font');
  fs.writeFileSync(path.join(dir, 'secret.txt'), 'outside-fonts');
  fs.symlinkSync(
    path.join(dir, 'secret.txt'),
    path.join(dir, 'public', 'fonts', 'evil.woff2')
  );
  fs.writeFileSync(
    path.join(dir, 'src', 'components', 'LogsaverSidebar.tsx'),
    [
      "import { useRouter, usePathname } from 'next/navigation';",
      'export function LogsaverSidebar() {',
      '  const router = useRouter();',
      '  const pathname = usePathname();',
      '  return <aside data-path={pathname} onClick={() => router.push("/")}>Logsaver</aside>;',
      '}',
      '',
    ].join('\n')
  );
  fs.writeFileSync(
    path.join(dir, 'src', 'components', 'NeedsProvider.tsx'),
    [
      'export function NeedsProvider() {',
      "  throw new Error('useTheme must be used within a ThemeProvider');",
      '}',
      '',
    ].join('\n')
  );
  return dir;
}

describe('preview UX', () => {
  it('stubs next/navigation so router-aware sidebars render in preview', () => {
    const dir = consumerProject();
    const preview = buildComponentPreviewHtml(dir, 'logsaver-sidebar', {
      sourcePath: 'src/components/LogsaverSidebar.tsx',
      exportName: 'LogsaverSidebar',
      exportKind: 'named',
    } as never);
    expect(preview).not.toBeNull();
    expect(preview!.html).toContain('Logsaver');
    expect(preview!.html).not.toContain('Bundle Error');
    // Friendly guidance card replaces the raw Render Error dump.
    expect(preview!.html).toContain('미리보기를 단독으로 그릴 수 없어요');
    expect(preview!.html).not.toContain('Render Error:');
  });

  it('serves project fonts with CORS * for the sandboxed preview', async () => {
    const dir = consumerProject();
    const server = startLocalTokenStudio({ cwd: dir, port: 0, openBrowser: false } as never) as never as {
      listen: (...a: unknown[]) => void;
      address: () => AddressInfo;
      close: (cb?: () => void) => void;
      once: (ev: string, cb: () => void) => void;
    };
    await new Promise<void>((resolve) => server.once('listening', resolve));
    try {
      const base = `http://127.0.0.1:${server.address().port}`;
      const res = await fetch(`${base}/fonts/brand.woff2`, { headers: { Origin: 'null' } });
      expect(res.status).toBe(200);
      expect(res.headers.get('access-control-allow-origin')).toBe('*');
      expect(await res.text()).toBe('fake-font-bytes');
      const traversal = await fetch(`${base}/fonts/..%2fpackage.json`, {
        headers: { Origin: 'null' },
      });
      expect(traversal.status).toBe(404);
      // Origin "null" is any sandboxed iframe, so the font route must
      // serve only real font files inside the fonts dir: a malformed
      // percent-encoding must not throw out of the request handler, a
      // symlink must not escape to arbitrary project files, and a
      // non-font file that happens to sit in fonts/ stays private.
      const malformed = await fetch(`${base}/fonts/%E0%A4%A.woff2`, {
        headers: { Origin: 'null' },
      });
      expect(malformed.status).toBe(404);
      const symlink = await fetch(`${base}/fonts/evil.woff2`, {
        headers: { Origin: 'null' },
      });
      expect(symlink.status).toBe(404);
      const nonFont = await fetch(`${base}/fonts/notes.txt`, {
        headers: { Origin: 'null' },
      });
      expect(nonFont.status).toBe(404);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });
});

describe('preview @ alias', () => {
  it('respects tsconfig @/* -> ./src/* for src-layout consumers', () => {
    const dir = consumerProject();
    fs.writeFileSync(path.join(dir, 'tsconfig.json'), JSON.stringify({
      compilerOptions: { paths: { '@/*': ['./src/*'] } },
    }));
    fs.mkdirSync(path.join(dir, 'src', 'components', 'ui'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'src', 'components', 'ui', 'Chip.tsx'),
      'export function Chip() { return <span>chip-label</span>; }\n');
    fs.writeFileSync(path.join(dir, 'src', 'components', 'Shell.tsx'),
      "import { Chip } from '@/components/ui/Chip';\nexport function Shell() { return <div><Chip /></div>; }\n");
    const preview = buildComponentPreviewHtml(dir, 'shell', {
      sourcePath: 'src/components/Shell.tsx', exportName: 'Shell', exportKind: 'named',
    } as never);
    expect(preview!.html).toContain('chip-label');
    expect(preview!.html).not.toContain('미리보기를 만들 수 없어요');
  });
});
