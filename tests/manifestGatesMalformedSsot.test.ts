import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { EXAMPLE_COMPOSITION_PLAN } from '../packages/figma-plugin/src/compositionPlan';
import { runCli } from './helpers/runCli';

const REPO = process.cwd();
const CLI = path.join(REPO, 'src', 'cli.ts');
const dirs: string[] = [];
const tmp = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-manifest-gates-malformed-'));
  dirs.push(dir);
  return dir;
};
afterEach(() => {
  while (dirs.length) fs.rmSync(dirs.pop()!, { recursive: true, force: true });
});

const run = (dir: string, args: string[]) =>
  runCli([CLI, ...args], { cwd: dir, encoding: 'utf-8', timeout: 20000 });

// Pattern audit (2026-12-21): manifest/instructions now refuse a
// malformed SSOT, but the other manifest-only gates still read the
// stale atom.manifest.json alone — bundle --budget, tokens
// --audit/--cleanup and plan --check/--code/--fix all exited 0 while
// tokens/tokens.json was broken, so CI stayed green on a registry
// that no longer matches the SSOT (and plan --fix rewrote the plan
// against it).
describe('manifest-only gates refuse a malformed SSOT instead of using a stale manifest', () => {
  const breakSsot = (dir: string) => {
    fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'tokens', 'tokens.json'), '[1,2]');
  };

  const seedMinimalProject = () => {
    const dir = tmp();
    fs.writeFileSync(path.join(dir, 'atom.manifest.json'), JSON.stringify({
      schemaVersion: 1, contentHash: 'x', studio: { port: 4000 },
      ssot: { tokens: 'tokens/tokens.json' },
      outputs: { componentsDir: 'components/ui', templatesDir: 'templates' },
      tokens: { ids: ['color.primary'] },
      components: [{
        id: 'button', name: 'Button', installed: true,
        sourcePath: 'components/ui/Button.tsx',
        props: [], variants: [], types: [], statuses: [], slots: [],
        tokenRefs: ['color.primary'],
      }],
      templates: [],
    }));
    fs.mkdirSync(path.join(dir, 'components', 'ui'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'components', 'ui', 'Button.tsx'), 'export const Button = 1;\n');
    breakSsot(dir);
    return dir;
  };

  it('bundle --budget, tokens --audit and tokens --cleanup exit 2 naming tokens/tokens.json', () => {
    for (const args of [['bundle', '--budget=30'], ['tokens', '--audit'], ['tokens', '--cleanup'], ['check', 'bundle'], ['check', 'tokens']]) {
      const dir = seedMinimalProject();
      const result = run(dir, args);
      expect(result.status, args.join(' ')).toBe(2);
      expect(result.stdout + result.stderr, args.join(' ')).toContain('tokens/tokens.json');
      expect(result.stdout + result.stderr, args.join(' ')).toMatch(/malformed/i);
    }
  });

  it('plan --check/--code exit 2 and plan --fix writes nothing', () => {
    const dir = tmp();
    fs.copyFileSync(path.join(REPO, 'atom.manifest.json'), path.join(dir, 'atom.manifest.json'));
    breakSsot(dir);
    const planText = JSON.stringify(EXAMPLE_COMPOSITION_PLAN, null, 2) + '\n';
    fs.writeFileSync(path.join(dir, 'plan.json'), planText);
    for (const args of [['plan', '--check', 'plan.json'], ['plan', '--code', 'plan.json'], ['plan', '--fix', 'plan.json']]) {
      const result = run(dir, args);
      expect(result.status, args.join(' ')).toBe(2);
      expect(result.stdout + result.stderr, args.join(' ')).toContain('tokens/tokens.json');
    }
    expect(fs.readFileSync(path.join(dir, 'plan.json'), 'utf-8')).toBe(planText);
  });

  it('an explicit external --manifest still works (cwd SSOT is not its source)', () => {
    const dir = seedMinimalProject();
    fs.copyFileSync(path.join(dir, 'atom.manifest.json'), path.join(dir, 'external.manifest.json'));
    for (const args of [
      ['bundle', '--budget=30', '--manifest=external.manifest.json'],
      ['tokens', '--audit', '--manifest=external.manifest.json'],
    ]) {
      const result = run(dir, args);
      expect(result.status, args.join(' ')).toBe(0);
    }
  });

  it('gates still work when tokens/tokens.json is absent', () => {
    const dir = seedMinimalProject();
    fs.rmSync(path.join(dir, 'tokens'), { recursive: true, force: true });
    for (const args of [['bundle', '--budget=30'], ['tokens', '--audit']]) {
      const result = run(dir, args);
      expect(result.status, args.join(' ')).toBe(0);
    }
  });
});
