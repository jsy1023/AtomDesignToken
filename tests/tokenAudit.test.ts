import { spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { auditTokenUsage } from '../lib/services/tokenAudit';
import type { AtomManifest } from '../lib/services/atomManifest';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8')) as AtomManifest;

describe('token usage audit', () => {
  it('partitions all manifest tokens into used/unused', () => {
    const audit = auditTokenUsage(manifest);
    expect(audit.totalTokens).toBe(manifest.tokens.ids.length);
    expect(audit.usedTokens.length + audit.unusedTokens.length).toBe(audit.totalTokens);
    expect(audit.usedTokens).toContain('--atom-color-primary');
    for (const [token, components] of Object.entries(audit.componentBindings)) {
      expect(audit.usedTokens).toContain(token);
      for (const id of components) expect(audit.tokensByComponent[id]).toContain(token);
    }
  });

  it('CLI tokens --audit --json prints the audit', () => {
    const run = spawnSync('npx', ['tsx', 'src/cli.ts', 'tokens', '--audit', '--json'], { cwd: REPO, encoding: 'utf-8', timeout: 60_000 });
    expect(run.status).toBe(0);
    const audit = JSON.parse(run.stdout);
    expect(audit.totalTokens).toBe(manifest.tokens.ids.length);
    expect(Array.isArray(audit.unusedTokens)).toBe(true);
  }, 60_000);
});
