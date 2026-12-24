import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const cli = path.join(process.cwd(), 'src', 'cli.ts');
const run = (args: string[], cwd: string) => runCli([cli, ...args], { cwd, encoding: 'utf-8' });

function fixture(files: Record<string, string>): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-slop-'));
  for (const [rel, content] of Object.entries(files)) {
    const full = path.join(dir, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content);
  }
  return dir;
}

describe('check slop CLI gate (Task 3)', () => {
  it('check --slop flags gradient/shadow/hover-lift with file:line and exits 1', () => {
    const dir = fixture({ 'app/page.tsx': 'export const x = "bg-gradient-to-r shadow-xl hover:-translate-y-1";\n' });
    const r = run(['check', '--slop'], dir);
    expect(r.status).toBe(1);
    expect(r.stdout).toContain('[gradient] app/page.tsx:1');
    expect(r.stdout).toContain('[decorative-shadow]');
    expect(r.stdout).toContain('[hover-lift]');
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('check slop passes clean flat source and exempts installed components/ui', () => {
    const dir = fixture({
      'app/page.tsx': 'export const x = "border bg-[var(--atom-surface)]";\n',
      'components/ui/Card.tsx': 'export const y = "shadow-xl bg-gradient-to-r";\n',
    });
    const r = run(['check', 'slop'], dir);
    expect(r.status).toBe(0);
    expect(r.stdout).toContain('0건');
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('--json reports structured findings; cliche-only warnings still pass', () => {
    const dir = fixture({ 'app/page.tsx': 'export const x = "Revolutionize your workflow";\n' });
    const r = run(['check', 'slop', '--json'], dir);
    expect(r.status).toBe(0);
    const report = JSON.parse(r.stdout);
    expect(report).toMatchObject({ scannedFiles: 1, errors: 0, warnings: 1 });
    expect(report.findings[0].rule).toBe('cliche-copy');
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('missing explicit target exits 2 instead of a false green', () => {
    const dir = fixture({ 'app/page.tsx': 'export const x = 1;\n' });
    const r = run(['check', 'slop', 'srcc'], dir);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('srcc');
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('zero scanned files (exempt-only tree) exits 2 instead of a false green', () => {
    // Fresh init + recipe state: components/ui (exempt) and
    // css/atom-ui.css (exempt) exist, but no screen source yet.
    const dir = fixture({
      'components/ui/Button.tsx': 'export const b = "shadow-xl";\n',
      'css/atom-ui.css': '.x { box-shadow: none; }\n',
    });
    const r = run(['check', 'slop'], dir);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('0');
    expect(r.stdout).not.toContain('통과');
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('explicit non-source file target scans 0 files and exits 2', () => {
    const dir = fixture({ 'templates/landing.template.json': '{"id":"landing"}\n' });
    const r = run(['check', 'slop', 'templates/landing.template.json'], dir);
    expect(r.status).toBe(2);
    expect(r.stdout).not.toContain('통과');
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('--json zero scan still reports scannedFiles 0 but exits 2', () => {
    const dir = fixture({ 'components/ui/Button.tsx': 'export const b = 1;\n' });
    const r = run(['check', 'slop', '--json'], dir);
    expect(r.status).toBe(2);
    expect(JSON.parse(r.stdout)).toMatchObject({ scannedFiles: 0, errors: 0, warnings: 0 });
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('a target directory literally named "slop" is scanned, not swallowed as the subcommand', () => {
    // `check slop slop` used to drop every "slop" token, fall back to the
    // default dirs, and pass clean while the named dir held a gradient;
    // `check --slop slop` died as an unknown flag. Both spellings must
    // audit the directory the user named.
    const dir = fixture({
      'app/page.tsx': 'export const x = "border";\n',
      'slop/page.tsx': 'export const y = "bg-gradient-to-r";\n',
    });
    for (const argv of [['check', 'slop', 'slop'], ['check', '--slop', 'slop']]) {
      const r = run(argv, dir);
      expect(r.status).toBe(1);
      expect(r.stdout).toContain('[gradient] slop/page.tsx:1');
    }
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('unknown flag on check --slop exits 2 before scanning', () => {
    const dir = fixture({ 'app/page.tsx': 'export const x = 1;\n' });
    const r = run(['check', '--slop', '--jsoon'], dir);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('--jsoon');
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
