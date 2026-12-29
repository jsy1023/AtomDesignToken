import fs from 'fs';
import os from 'os';
import path from 'path';
import type { AddressInfo } from 'net';
import { describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';
import { callMcpTool } from '../src/mcp/tools';
import { startLocalTokenStudio } from '../src/studioServer';
import { applyGatewayTheme } from '../src/studioGateway';
import { applyThemeById } from '../src/themeFloatingServer';

const REPO = path.resolve(__dirname, '..');
const cli = path.join(REPO, 'src', 'cli.ts');

// Installing components and applying a theme both regenerate
// atom.manifest.json + the AI instruction blocks. CLI add and MCP
// install_components already name invalid component specs in their
// result, but studio install-components and every theme-apply surface
// (CLI theme --set, MCP apply_theme, Gateway, floating editor) returned
// plain success while the regenerated guides listed a component that
// cannot build as usable.
function brokenProject(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-spec-error-regen-'));
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  fs.copyFileSync(path.join(REPO, 'tokens', 'tokens.json'), path.join(dir, 'tokens', 'tokens.json'));
  fs.copyFileSync(path.join(REPO, 'atom.manifest.json'), path.join(dir, 'atom.manifest.json'));
  fs.mkdirSync(path.join(dir, 'components', 'ui'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'components', 'ui', 'Broken.tsx'), 'export function Broken( { return <div>\n');
  fs.writeFileSync(path.join(dir, 'AGENTS.md'), '# hand-written\n');
  return dir;
}

describe('regeneration after install/theme apply reports invalid specs', () => {
  it('studio install-components names specErrors instead of plain success', async () => {
    const dir = brokenProject();
    const studio = startLocalTokenStudio({ port: 0, cwd: dir });
    try {
      await new Promise<void>((resolve) => {
        if (studio.listening) resolve();
        else studio.once('listening', () => resolve());
      });
      const base = `http://127.0.0.1:${(studio.address() as AddressInfo).port}`;
      const res = await fetch(`${base}/api/studio/install-components`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: ['button'] }),
      });
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.success).toBe(true);
      expect(JSON.stringify(data.specErrors)).toContain('Broken.tsx');
      // The onboarding wizard must surface the field, not just receive it.
      const wizard = fs.readFileSync(
        path.join(REPO, 'components', 'studio', 'onboarding', 'StudioOnboardingWizard.tsx'),
        'utf-8',
      );
      expect(wizard).toContain('data.specErrors');
    } finally {
      await new Promise<void>((resolve) => studio.close(() => resolve()));
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('theme apply surfaces name specErrors (core, Gateway, MCP, CLI)', () => {
    const dir = brokenProject();
    try {
      const applied = applyThemeById(dir, 'dark-cyber');
      expect(JSON.stringify(applied.specErrors)).toContain('Broken.tsx');

      const gateway = applyGatewayTheme(dir, 'ocean-blue');
      expect(JSON.stringify(gateway.specErrors)).toContain('Broken.tsx');

      const mcp = callMcpTool(dir, 'apply_theme', { themeId: 'dark-cyber' }).payload as any;
      expect(JSON.stringify(mcp.specErrors)).toContain('Broken.tsx');
      const mcpDry = callMcpTool(dir, 'apply_theme', { themeId: 'dark-cyber', dryRun: true }).payload as any;
      expect(JSON.stringify(mcpDry.specErrors)).toContain('Broken.tsx');

      const r = runCli([cli, 'theme', '--set=ocean-blue', '--json'], {
        cwd: dir,
        encoding: 'utf-8',
        timeout: 30000,
      });
      expect(r.status, r.stderr).toBe(0);
      const parsed = JSON.parse(r.stdout);
      expect(JSON.stringify(parsed.specErrors)).toContain('Broken.tsx');
      expect(r.stderr).toContain('Broken.tsx');

      // Floating editor + Gateway hub must show the field to the designer.
      const floating = fs.readFileSync(path.join(REPO, 'src', 'themeFloatingServer.ts'), 'utf-8');
      expect(floating).toContain('out.specErrors');
      const hub = fs.readFileSync(
        path.join(REPO, 'components', 'studio', 'workspace', 'GatewayHubWorkspace.tsx'),
        'utf-8',
      );
      expect(hub).toContain('data.specErrors');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
