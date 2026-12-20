import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const cli = path.join(process.cwd(), 'src', 'cli.ts');
const run = (args: string[], cwd: string) =>
  runCli([cli, ...args], { cwd, encoding: 'utf-8', timeout: 20000 });

// Pattern audit (2026-12-20): `plan` validates the manifest shape, but
// bundle / instructions / tokens only JSON.parse it and cast. A manifest
// that is valid JSON with the wrong shape ({}, [], components: "button",
// tokens.ids: "x") crashed those commands with a raw TypeError stack —
// or, for bundle with a string `components`, silently reported an empty
// 0-byte bundle as success. A hand-edited or truncated manifest must be
// rejected with the field that is wrong and the regenerate command.
const VALID = {
  schemaVersion: 1,
  contentHash: 'abc123',
  studio: { port: 4000 },
  ssot: { tokens: 'tokens/tokens.json' },
  outputs: { componentsDir: 'components/ui', templatesDir: 'templates' },
  tokens: { ids: ['--atom-color-primary'] },
  components: [
    {
      id: 'button', name: 'Button', installed: true,
      sourcePath: 'components/ui/Button.tsx',
      props: [], variants: [], types: [], statuses: [], slots: [],
      tokenRefs: ['--atom-color-primary'],
    },
  ],
  templates: [],
};

function withManifest(manifest: unknown, fn: (dir: string) => void) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-manifest-shape-'));
  try {
    fs.writeFileSync(path.join(dir, 'atom.manifest.json'), JSON.stringify(manifest));
    // VALID claims button is installed at components/ui/Button.tsx; a real
    // manifest's `installed` means that file exists. Without it bundle
    // measures zero files and (correctly) refuses the vacuous 0KB pass.
    fs.mkdirSync(path.join(dir, 'components', 'ui'), { recursive: true });
    fs.writeFileSync(
      path.join(dir, 'components', 'ui', 'Button.tsx'),
      'export function Button() { return null; }\n',
    );
    fn(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

describe('CLI rejects a manifest with the wrong shape instead of crashing', () => {
  it.each([
    [{}, 'schemaVersion'],
    [[], 'object'],
    [{ ...VALID, components: 'button' }, 'components'],
    [{ ...VALID, tokens: { ids: '--atom-color-primary' } }, 'tokens.ids'],
    [
      { ...VALID, components: [{ ...VALID.components[0], tokenRefs: '--atom-color-primary' }] },
      'tokenRefs',
    ],
  ])('bundle/instructions/tokens exit 2 naming the bad field (%s)', (manifest, field) => {
    withManifest(manifest, (dir) => {
      for (const args of [
        ['bundle', '--json'],
        ['instructions'],
        ['tokens', '--audit', '--json'],
        ['tokens', '--cleanup', '--json'],
        ['tokens', '--rename=--atom-color-primary=--atom-color-brand', '--json'],
      ]) {
        const r = run(args, dir);
        expect(r.status, args.join(' ')).toBe(2);
        expect(r.stderr, args.join(' ')).toContain(field as string);
        expect(r.stderr, args.join(' ')).toContain('npx atomsystem manifest');
        expect(r.stderr, args.join(' ')).not.toContain('TypeError');
      }
    });
  });

  it('instructions --write does not write a registry block from a bad manifest', () => {
    withManifest({}, (dir) => {
      const r = run(['instructions', '--write'], dir);
      expect(r.status).toBe(2);
      expect(fs.existsSync(path.join(dir, 'AGENTS.md'))).toBe(false);
    });
  });

  it('a well-shaped manifest still works', () => {
    withManifest(VALID, (dir) => {
      const bundle = run(['bundle', '--json'], dir);
      expect(bundle.status).toBe(0);
      // The pass must be a real measurement, not the vacuous 0KB one.
      const report = JSON.parse(bundle.stdout);
      expect(report.entries.map((c: { id: string }) => c.id)).toEqual(['button']);
      expect(report.totalBytes).toBeGreaterThan(0);
      const instructions = run(['instructions'], dir);
      expect(instructions.status).toBe(0);
      expect(instructions.stdout).toContain('button');
      expect(run(['tokens', '--audit', '--json'], dir).status).toBe(0);
    });
  });
});
