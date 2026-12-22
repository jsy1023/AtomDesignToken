import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { measureBundle, formatBundleLines } from '../lib/services/bundleSize';
import { runCli } from './helpers/runCli';
const REPO = path.resolve(__dirname, '..');

describe('bundle size report', () => {
  it('measures bytes/gzip, sorts desc, totals', () => {
    const r = measureBundle([
      { id: 'small', path: 'a.tsx', source: 'x' },
      { id: 'big', path: 'b.tsx', source: 'y'.repeat(5000) },
    ]);
    expect(r.entries[0].id).toBe('big');
    expect(r.largest?.id).toBe('big');
    expect(r.totalBytes).toBe(5001);
    expect(r.totalGzipBytes).toBeLessThan(r.totalBytes);
    expect(formatBundleLines(r)[0]).toContain('gzip');
  });
  it('counts a source file shared by several components once in the totals', () => {
    // heading/text/eyebrow all install Typography.tsx and
    // layout/section/split/grid/stack all install Layout.tsx, so summing
    // per-component entries counts the same shipped file several times and
    // a --budget gate fails on bytes that ship only once.
    const shared = 'z'.repeat(4000);
    const r = measureBundle([
      { id: 'heading', path: 'components/ui/Typography.tsx', source: shared },
      { id: 'text', path: 'components/ui/Typography.tsx', source: shared },
      { id: 'eyebrow', path: 'components/ui/Typography.tsx', source: shared },
      { id: 'button', path: 'components/ui/Button.tsx', source: 'x'.repeat(100) },
    ]);
    expect(r.entries).toHaveLength(4);
    expect(r.totalBytes).toBe(4100);
    const uniqueGzip = r.entries
      .filter((e, i, all) => all.findIndex((o) => o.path === e.path) === i)
      .reduce((n, e) => n + e.gzipBytes, 0);
    expect(r.totalGzipBytes).toBe(uniqueGzip);
    expect(formatBundleLines(r)[0]).toContain('파일 2개');
  });
  it('CLI reports all registered components as JSON', () => {
    const r = runCli(['src/cli.ts', 'bundle', '--json'], { cwd: REPO, encoding: 'utf-8', timeout: 60_000 });
    expect(r.status).toBe(0);
    const report = JSON.parse(r.stdout);
    expect(report.entries.length).toBeGreaterThanOrEqual(36);
    expect(report.totalGzipBytes).toBeGreaterThan(0);
  });
  it('CLI refuses a vacuous 0-component budget pass in a consumer project', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-bundle-'));
    try {
      // Manifest copied alone: every sourcePath is missing, nothing installed.
      fs.copyFileSync(path.join(REPO, 'atom.manifest.json'), path.join(dir, 'atom.manifest.json'));
      const r = runCli([path.join(REPO, 'src/cli.ts'), 'bundle', '--budget=30'], { cwd: dir, encoding: 'utf-8', timeout: 60_000 });
      expect(r.status).toBe(2);
      // Every component is marked installed in the copied manifest, so
      // the missing files are named instead of a vacuous 0KB pass.
      expect(r.stderr).toContain('설치됨으로 적힌 컴포넌트 파일을 측정할 수 없습니다');
      const bad = runCli([path.join(REPO, 'src/cli.ts'), 'bundle', '--budget=abc'], { cwd: dir, encoding: 'utf-8', timeout: 60_000 });
      expect(bad.status).toBe(2);
      expect(bad.stdout).not.toContain('컴포넌트 번들 크기');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
  it('CLI refuses to silently omit an installed component whose file is missing', () => {
    // A stale manifest says button is installed but its file was deleted:
    // measuring only the remaining card undercounts the bundle and the
    // budget gate passes on bytes that were never measured. Components
    // the manifest marks not-installed are still skipped normally.
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-bundle-missing-'));
    try {
      const component = (id: string, installed: boolean) => ({
        id, name: id, installed, sourcePath: `components/ui/${id}.tsx`,
        props: [], variants: [], types: [], statuses: [], slots: [], tokenRefs: [],
      });
      fs.writeFileSync(path.join(dir, 'atom.manifest.json'), JSON.stringify({
        schemaVersion: 1, contentHash: 'x', studio: { port: 4000 },
        ssot: { tokens: 'tokens/tokens.json' },
        outputs: { componentsDir: 'components/ui', templatesDir: 'templates' },
        tokens: { ids: [] },
        components: [component('button', true), component('card', true), component('tabs', false)],
        templates: [],
      }));
      fs.mkdirSync(path.join(dir, 'components', 'ui'), { recursive: true });
      fs.writeFileSync(path.join(dir, 'components', 'ui', 'card.tsx'), 'export const Card = 1;\n');
      const r = runCli([path.join(REPO, 'src/cli.ts'), 'bundle', '--budget=30', '--json'], { cwd: dir, encoding: 'utf-8', timeout: 60_000 });
      expect(r.status).toBe(2);
      expect(r.stderr).toContain('button');
      expect(r.stderr).toContain('components/ui/button.tsx');
      expect(r.stderr).not.toContain('tabs');
      expect(r.stdout).not.toContain('totalGzipBytes');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
  it('CLI names a sourcePath that is a directory instead of crashing', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-bundle-dir-'));
    try {
      fs.writeFileSync(path.join(dir, 'atom.manifest.json'), JSON.stringify({
        schemaVersion: 1, contentHash: 'x', studio: { port: 4000 },
        ssot: { tokens: 'tokens/tokens.json' },
        outputs: { componentsDir: 'components/ui', templatesDir: 'templates' },
        tokens: { ids: [] },
        components: [{
          id: 'button', name: 'Button', installed: true,
          sourcePath: 'components/ui/Button.tsx',
          props: [], variants: [], types: [], statuses: [], slots: [], tokenRefs: [],
        }],
        templates: [],
      }));
      fs.mkdirSync(path.join(dir, 'components', 'ui', 'Button.tsx'), { recursive: true });
      const r = runCli([path.join(REPO, 'src/cli.ts'), 'bundle', '--budget=30'], { cwd: dir, encoding: 'utf-8', timeout: 60_000 });
      expect(r.status).toBe(2);
      expect(r.stderr).toContain('components/ui/Button.tsx');
      expect(r.stderr).not.toContain('EISDIR');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
  it('CLI budget failure exits 1', () => {
    const r = runCli(['src/cli.ts', 'bundle', '--budget=1'], { cwd: REPO, encoding: 'utf-8', timeout: 60_000 });
    expect(r.status).toBe(1);
  });
});
