import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { auditTokenUsage, formatTokenAuditLines } from '../lib/services/tokenAudit';
import type { AtomManifest } from '../lib/services/atomManifest';
import { runCli } from './helpers/runCli';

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
    const run = runCli(['src/cli.ts', 'tokens', '--audit', '--json'], { cwd: REPO, encoding: 'utf-8', timeout: 60_000 });
    expect(run.status).toBe(0);
    const audit = JSON.parse(run.stdout);
    expect(audit.totalTokens).toBe(manifest.tokens.ids.length);
    expect(Array.isArray(audit.unusedTokens)).toBe(true);
    // Binding-unused is not deletable-unused: tokens referenced directly
    // in source (breakpoint media vars) must be split out so an agent
    // reading --audit does not delete live tokens.
    expect(audit.unusedTokens).toContain('--atom-breakpoint-sm');
    expect(audit.sourceUsedTokens).toContain('--atom-breakpoint-sm');
    expect(audit.trulyUnusedTokens).not.toContain('--atom-breakpoint-sm');
    expect(audit.trulyUnusedTokens).toEqual([]);
  }, 60_000);

  it('text audit labels counts as manifest-binding based and points at --cleanup', () => {
    const lines = formatTokenAuditLines(auditTokenUsage(manifest)).join('\n');
    expect(lines).toContain('manifest 바인딩 기준');
    expect(lines).toContain('tokens --cleanup');
  });
});
