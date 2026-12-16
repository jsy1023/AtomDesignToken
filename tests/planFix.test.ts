import { spawnSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { fixCompositionPlan, uniqueNearest } from '../lib/services/planFix';
import type { AtomManifest } from '../lib/services/atomManifest';

const REPO = path.resolve(__dirname, '..');
const TSX = path.join(REPO, 'node_modules', '.bin', 'tsx');
const manifest = JSON.parse(fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8')) as AtomManifest;

describe('plan auto-fix core', () => {
  it('applies safe mappings and unique did-you-mean fixes', () => {
    const bad = {
      id: 'fix-me',
      name: 'Fix me',
      root: {
        component: 'contaner',
        layout: { direction: 'vertikal', gap: '--atom-space-4' },
        children: [
          { component: 'Buton', props: { variant: 'primar', childrn: '저장' }, tokenRefs: ['var(--atom-color-primar)'] },
          { component: 'badge', text: '새 글' },
        ],
      },
    };
    const result = fixCompositionPlan(bad, manifest);
    expect(result.ok).toBe(true);
    expect(result.fixes.length).toBeGreaterThanOrEqual(6);
    const fixed = result.fixed as { root: { component: string; layout: Record<string, string>; children: { component: string; props: Record<string, string>; tokenRefs?: string[] }[] } };
    expect(fixed.root.component).toBe('container');
    expect(fixed.root.layout.direction).toBe('vertical');
    expect(fixed.root.layout.gapToken).toBe('--atom-space-4');
    expect(fixed.root.children[0].component).toBe('button');
    expect(fixed.root.children[0].props.variant).toBe('primary');
    expect(fixed.root.children[0].props.children).toBe('저장');
    expect(fixed.root.children[0].tokenRefs).toEqual(['--atom-color-primary']);
    expect(fixed.root.children[1].props.children).toBe('새 글');
    // Input untouched.
    expect(bad.root.component).toBe('contaner');
  });

  it('never guesses ambiguous or far-off names', () => {
    expect(uniqueNearest('ab', ['ac', 'ad'])).toBeNull();
    expect(uniqueNearest('fancy-hero', manifest.components.map((c) => c.id))).toBeNull();
    const result = fixCompositionPlan(
      { root: { component: 'fancy-hero', props: { children: 'x' }, tokenRefs: ['#ff0000'] } },
      manifest
    );
    expect(result.ok).toBe(false);
    expect(result.report.errors.map((e) => e.code)).toContain('unknown-component');
    const raw = fixCompositionPlan({ root: { component: 'button', tokenRefs: ['#ff0000'] } }, manifest);
    expect(raw.ok).toBe(false);
    expect(raw.report.errors.map((e) => e.code)).toContain('raw-value');
  });
});

describe('atomsystem plan --fix', () => {
  it('writes the fixed plan in place and exits 0 when it validates', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-plan-fix-'));
    const file = path.join(dir, 'plan.json');
    fs.writeFileSync(file, JSON.stringify({
      root: { component: 'card', children: [{ component: 'buton', props: { variant: 'Primary', children: '확인' } }] },
    }));
    const r = spawnSync(TSX, ['src/cli.ts', 'plan', '--fix', file, '--json'], { cwd: REPO, encoding: 'utf-8', timeout: 60_000 });
    expect(r.status).toBe(0);
    const out = JSON.parse(r.stdout);
    expect(out.ok).toBe(true);
    expect(out.fixes.length).toBeGreaterThan(0);
    const written = JSON.parse(fs.readFileSync(file, 'utf-8'));
    expect(written.root.children[0].component).toBe('button');
    expect(written.root.children[0].props.variant).toBe('primary');
  });

  it('exits 1 and still writes when errors remain; --out keeps original', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-plan-fix-'));
    const file = path.join(dir, 'plan.json');
    const outFile = path.join(dir, 'fixed.json');
    const original = JSON.stringify({ root: { component: 'fancy-hero', tokenRefs: ['#ff0000'] } });
    fs.writeFileSync(file, original);
    const r = spawnSync(TSX, ['src/cli.ts', 'plan', '--fix', file, `--out=${outFile}`], { cwd: REPO, encoding: 'utf-8', timeout: 60_000 });
    expect(r.status).toBe(1);
    expect(fs.readFileSync(file, 'utf-8')).toBe(original);
    expect(fs.existsSync(outFile)).toBe(true);
  });
});
