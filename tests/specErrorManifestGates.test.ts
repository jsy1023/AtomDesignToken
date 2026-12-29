import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const REPO = path.resolve(__dirname, '..');
const cli = path.join(REPO, 'src', 'cli.ts');
const run = (args: string[], cwd: string) =>
  runCli([cli, ...args], { cwd, encoding: 'utf-8', timeout: 30000 });

// Same invalid-spec state plan/MCP now refuse: sync registers a custom
// component file that cannot build and check/doctor fail, but the other
// manifest-only gates read the stored manifest alone — instructions
// --write/--check blessed it for AI agents, bundle --budget measured
// past it, and tokens --audit/--cleanup reported token usage from a
// registry whose component bindings cannot be trusted.
function brokenProject(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-spec-error-gates-'));
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  fs.copyFileSync(path.join(REPO, 'tokens', 'tokens.json'), path.join(dir, 'tokens', 'tokens.json'));
  fs.copyFileSync(path.join(REPO, 'atom.manifest.json'), path.join(dir, 'atom.manifest.json'));
  fs.mkdirSync(path.join(dir, 'components', 'ui'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'components', 'ui', 'Broken.tsx'), 'export function Broken( { return <div>\n');
  return dir;
}

describe('invalid component spec refuses manifest-only gates', () => {
  it('instructions print/write refuse (exit 2), --check fails (exit 1), external manifest stands', () => {
    const dir = brokenProject();
    try {
      const print = run(['instructions'], dir);
      expect(print.status).toBe(2);
      expect(`${print.stdout}\n${print.stderr}`).toContain('Broken.tsx');

      const write = run(['instructions', '--write', '--json'], dir);
      expect(write.status).toBe(2);
      expect(JSON.parse(write.stdout).ok).toBe(false);
      expect(fs.existsSync(path.join(dir, 'AGENTS.md'))).toBe(false);

      const check = run(['instructions', '--check', '--json'], dir);
      expect(check.status).toBe(1);
      expect(JSON.parse(check.stdout).ok).toBe(false);

      const external = path.join(os.tmpdir(), `atom-external-manifest-gates-${process.pid}.json`);
      fs.copyFileSync(path.join(REPO, 'atom.manifest.json'), external);
      try {
        const externalPrint = run(['instructions', `--manifest=${external}`], dir);
        expect(externalPrint.status, externalPrint.stderr).toBe(0);
      } finally {
        fs.rmSync(external, { force: true });
      }
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('bundle and tokens --audit/--cleanup refuse instead of reporting past the broken spec', () => {
    const dir = brokenProject();
    try {
      const bundle = run(['bundle', '--budget=1000', '--json'], dir);
      expect(bundle.status).toBe(2);
      expect(`${bundle.stdout}\n${bundle.stderr}`).toContain('Broken.tsx');

      const audit = run(['tokens', '--audit', '--json'], dir);
      expect(audit.status).toBe(2);
      expect(`${audit.stdout}\n${audit.stderr}`).toContain('Broken.tsx');

      const cleanup = run(['tokens', '--cleanup', '--out=cleanup.md', '--json'], dir);
      expect(cleanup.status).toBe(2);
      expect(`${cleanup.stdout}\n${cleanup.stderr}`).toContain('Broken.tsx');
      expect(fs.existsSync(path.join(dir, 'cleanup.md'))).toBe(false);

      const external = path.join(os.tmpdir(), `atom-external-manifest-tokens-${process.pid}.json`);
      fs.copyFileSync(path.join(REPO, 'atom.manifest.json'), external);
      try {
        const externalAudit = run(['tokens', '--audit', '--json', `--manifest=${external}`], dir);
        expect(externalAudit.status, externalAudit.stderr).toBe(0);
      } finally {
        fs.rmSync(external, { force: true });
      }
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
