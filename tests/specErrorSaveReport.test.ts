import fs from 'fs';
import os from 'os';
import path from 'path';
import vm from 'vm';
import type { AddressInfo } from 'net';
import { describe, expect, it } from 'vitest';
import { startLocalTokenStudio } from '../src/studioServer';
import { loadProjectRegistry } from '../lib/services/studioRegistryServer';
import { getStudioHtml } from '../src/studio/studioHtml';

const REPO = path.resolve(__dirname, '..');

// Residual of the specError regeneration-report audit: /api/studio/sync
// and install/theme surfaces report specErrors, but the two plain save
// surfaces did not. POST /api/studio/save (saveProjectRegistry) and
// POST /api/tokens both regenerate atom.manifest.json + AI instruction
// blocks and answered plain success, so a designer saving tokens or the
// registry while a component file cannot build was told everything
// recompiled cleanly while the regenerated guides list the broken
// component as usable. The fallback shell toasts hid it the same way.
function brokenProject(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-spec-error-save-'));
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  fs.copyFileSync(path.join(REPO, 'tokens', 'tokens.json'), path.join(dir, 'tokens', 'tokens.json'));
  fs.copyFileSync(path.join(REPO, 'atom.manifest.json'), path.join(dir, 'atom.manifest.json'));
  fs.mkdirSync(path.join(dir, 'components', 'ui'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'components', 'ui', 'Broken.tsx'), 'export function Broken( { return <div>\n');
  return dir;
}

describe('studio save surfaces report invalid component specs', () => {
  it('POST /api/studio/save and /api/tokens include specErrors', async () => {
    const dir = brokenProject();
    const studio = startLocalTokenStudio({ port: 0, cwd: dir });
    try {
      await new Promise<void>((resolve) => {
        if (studio.listening) resolve();
        else studio.once('listening', () => resolve());
      });
      const base = `http://127.0.0.1:${(studio.address() as AddressInfo).port}`;
      const { registry } = loadProjectRegistry(dir);
      const saveRes = await fetch(`${base}/api/studio/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ registry }),
      });
      expect(saveRes.status).toBe(200);
      const saveData = await saveRes.json();
      expect(JSON.stringify(saveData.specErrors)).toContain('Broken.tsx');

      const tokens = JSON.parse(fs.readFileSync(path.join(dir, 'tokens', 'tokens.json'), 'utf-8'));
      const tokenRes = await fetch(`${base}/api/tokens`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tokens),
      });
      expect(tokenRes.status).toBe(200);
      const tokenData = await tokenRes.json();
      expect(JSON.stringify(tokenData.specErrors)).toContain('Broken.tsx');
    } finally {
      await new Promise<void>((resolve) => studio.close(() => resolve()));
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it.each(['saveRegistry', 'saveQuickTokens'])(
    'fallback %s warns instead of plain success when specErrors exist',
    async (name) => {
      const match = getStudioHtml().match(
        new RegExp(`async function ${name}\\([^)]*\\) \\{[\\s\\S]*?\\n    \\}`)
      );
      expect(match, name).not.toBeNull();
      const toasts: string[] = [];
      const context: Record<string, any> = {
        registryState: { components: [] },
        tokenUsageState: {},
        renderComponentList: () => {},
        renderComponentDetail: () => {},
        showToast: (msg: string) => toasts.push(msg),
        document: { getElementById: () => ({ value: '', textContent: '' }) },
        fetch: async () => ({
          json: async () => ({
            success: true,
            theme: { semantic: {}, presets: {} },
            palette: { radius: {} },
            specErrors: [{ file: 'components/ui/Broken.tsx', errors: ['syntax error'] }],
          }),
        }),
      };
      vm.createContext(context);
      await vm.runInContext(`${match![0]}\n${name}()`, context);
      expect(toasts.join(' ')).toContain('⚠');
      expect(toasts.join(' ')).toContain('Broken.tsx');
      expect(toasts.join(' ')).not.toContain('✓');
    }
  );
});
