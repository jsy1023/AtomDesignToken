import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';
import { refreshGatewayManifest } from '../src/studioGateway';

const REPO = path.resolve(__dirname, '..');
const cli = path.join(REPO, 'src', 'cli.ts');
const ssot = JSON.parse(fs.readFileSync(path.join(REPO, 'tokens', 'tokens.json'), 'utf-8'));
const run = (args: string[], cwd: string) =>
  runCli([cli, ...args], { cwd, encoding: 'utf-8', timeout: 30000 });

// A typo'd semantic alias ({palette.color.blue.999}) used to regenerate
// cleanly: `manifest` wrote the phantom palette.color.blue.999 into
// tokens.ids, `manifest --check` then passed, and `instructions --write`
// registered the nonexistent token in AGENTS.md for AI agents to use —
// while check/doctor/contrast/compile all refused the same SSOT.
function brokenProject(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-manifest-broken-ref-'));
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  const broken = JSON.parse(JSON.stringify(ssot));
  broken.theme.semantic.primary.$value = '{palette.color.blue.999}';
  fs.writeFileSync(path.join(dir, 'tokens', 'tokens.json'), JSON.stringify(broken));
  return dir;
}

describe('manifest/instructions regeneration refuses unresolved token references', () => {
  it('manifest refuses and writes nothing', () => {
    const dir = brokenProject();
    const r = run(['manifest'], dir);
    expect(r.status).not.toBe(0);
    expect(`${r.stdout}\n${r.stderr}`).toContain('palette.color.blue.999');
    expect(fs.existsSync(path.join(dir, 'atom.manifest.json'))).toBe(false);
  });

  it('manifest --check does not pass a phantom manifest regenerated from the broken SSOT', () => {
    const dir = brokenProject();
    // Simulate the pre-fix state: a manifest already regenerated around
    // the typo, carrying the phantom token id.
    fs.writeFileSync(
      path.join(dir, 'atom.manifest.json'),
      JSON.stringify({ tokens: { ids: ['palette.color.blue.999'] } }),
    );
    const r = run(['manifest', '--check'], dir);
    // Read-only gate: validation failure (1), like drift — not the
    // exit 2 a refused write gets. The check umbrella relies on this.
    expect(r.status).toBe(1);
    expect(`${r.stdout}\n${r.stderr}`).toContain('palette.color.blue.999');
  });

  it('instructions --write refuses and does not register the phantom token', () => {
    const dir = brokenProject();
    const manifest = run(['manifest'], dir);
    expect(manifest.status).not.toBe(0);
    // Even with a manifest file present, the guide must not be rendered
    // from a registry derived from the broken SSOT.
    fs.writeFileSync(
      path.join(dir, 'atom.manifest.json'),
      JSON.stringify({
        schemaVersion: 1,
        contentHash: 'x',
        studio: { port: 4000 },
        ssot: { tokens: 'tokens/tokens.json' },
        outputs: { componentsDir: 'components/ui', templatesDir: 'templates' },
        tokens: { ids: ['palette.color.blue.999'] },
        components: [],
        templates: [],
      }),
    );
    const check = run(['instructions', '--check'], dir);
    expect(check.status).toBe(1);
    const r = run(['instructions', '--write'], dir);
    expect(r.status).toBe(2);
    expect(`${r.stdout}\n${r.stderr}`).toContain('palette.color.blue.999');
    expect(fs.existsSync(path.join(dir, 'AGENTS.md'))).toBe(false);
  });

  it('add refuses before installing anything', () => {
    const dir = brokenProject();
    const r = run(['add', 'badge'], dir);
    expect(r.status).not.toBe(0);
    expect(`${r.stdout}\n${r.stderr}`).toContain('palette.color.blue.999');
    expect(fs.existsSync(path.join(dir, 'components', 'ui', 'Badge.tsx'))).toBe(false);
    expect(fs.existsSync(path.join(dir, 'atom.manifest.json'))).toBe(false);
  });

  it('studio Gateway refresh-manifest refuses and writes nothing', () => {
    const dir = brokenProject();
    expect(() => refreshGatewayManifest(dir)).toThrow(/palette\.color\.blue\.999/);
    expect(fs.existsSync(path.join(dir, 'atom.manifest.json'))).toBe(false);
    expect(fs.existsSync(path.join(dir, 'AGENTS.md'))).toBe(false);
  });
});
