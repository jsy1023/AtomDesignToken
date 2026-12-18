import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const root = process.cwd();

// Phase 3-1: src/cli.ts is a thin router (<200 lines); each command
// handler lives in its own src/commands/*.ts module so doctor/ci and
// later commands land without growing one 2,100-line file again.
describe('cli module split', () => {
  it('keeps cli.ts under 200 lines with handlers in src/commands', () => {
    const cli = fs.readFileSync(path.join(root, 'src/cli.ts'), 'utf-8');
    expect(cli.split('\n').length).toBeLessThan(200);
    for (const mod of ['context', 'init', 'add', 'recipe', 'plan', 'tokens', 'studio', 'theme', 'mcp', 'check', 'help', 'manifest', 'instructions', 'bundle', 'release', 'project']) {
      expect(fs.existsSync(path.join(root, 'src/commands', `${mod}.ts`)), mod).toBe(true);
    }
    // No handler bodies creep back into the router.
    expect(cli).not.toContain('function handle');
  });

  it('still routes help and mcp config through the split modules', () => {
    const help = execFileSync('npx', ['tsx', 'src/cli.ts', '--help', '--all'], { cwd: root, encoding: 'utf-8' });
    expect(help).toContain('recipe [id] [--apply]');
    const config = execFileSync('npx', ['tsx', 'src/cli.ts', 'mcp', '--print-config'], { cwd: root, encoding: 'utf-8' });
    expect(config).toContain('atomsystem');
  });
});
