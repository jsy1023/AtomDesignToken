import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const REPO = path.resolve(__dirname, '..');
const JUDGMENTS = JSON.stringify([
  { subject: 'mobile-list v1', decision: 'reject', reasons: ['spacing-too-tight'] },
  { subject: 'mobile-list v2', decision: 'reject', reasons: ['spacing-too-tight'] },
]);
const SPEC = JSON.stringify({
  id: 'rating-chip',
  name: 'Rating Chip',
  category: 'Feedback',
  description: 'Semantic rating badge',
  types: [{ id: 'soft', name: 'Soft', whenToUse: 'Inline labels' }],
  variables: [
    { id: 'primary', name: 'Primary', tokenBindings: { background: '--atom-color-primary' } },
  ],
});

// Pattern audit (2026-12-22): `plan --check -` reads stdin and `--out=-`
// writes stdout, but the other two JSON file inputs could not be piped:
// `feedback --report -` tried to open a file literally named `-`, the
// equals form `--report=-` was an unknown flag (every other value flag
// accepts `--flag=value`), and `submit -` reported "Spec file not found"
// for the `-` path — so an AI/CI generating judgments or a component spec
// (e.g. from `schema --prompt`) had to write a temp file first.
describe('JSON file inputs accept stdin (-)', () => {
  it('feedback --report - aggregates piped judgments', () => {
    const r = runCli(['src/cli.ts', 'feedback', '--report', '-', '--json'], {
      cwd: REPO, encoding: 'utf-8', timeout: 60_000, input: JUDGMENTS,
    });
    expect(r.status).toBe(0);
    expect(JSON.parse(r.stdout).proposals.length).toBeGreaterThan(0);
  }, 60_000);

  it('feedback --report=- (equals form) aggregates piped judgments', () => {
    const r = runCli(['src/cli.ts', 'feedback', '--report=-', '--json'], {
      cwd: REPO, encoding: 'utf-8', timeout: 60_000, input: JUDGMENTS,
    });
    expect(r.status).toBe(0);
    expect(JSON.parse(r.stdout).total).toBe(2);
  }, 60_000);

  it('feedback --report=<file> (equals form) reads the file', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-feedback-eq-'));
    const file = path.join(dir, 'judgments.json');
    fs.writeFileSync(file, JUDGMENTS);
    const r = runCli(['src/cli.ts', 'feedback', `--report=${file}`, '--json'], {
      cwd: REPO, encoding: 'utf-8', timeout: 60_000,
    });
    expect(r.status).toBe(0);
    expect(JSON.parse(r.stdout).total).toBe(2);
  }, 60_000);

  it('feedback --report - with invalid piped JSON fails naming stdin', () => {
    const r = runCli(['src/cli.ts', 'feedback', '--report', '-'], {
      cwd: REPO, encoding: 'utf-8', timeout: 60_000, input: '{nope',
    });
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('stdin');
  }, 60_000);

  it('submit - registers a piped component spec', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-submit-stdin-'));
    const r = runCli([path.join(REPO, 'src/cli.ts'), 'submit', '-'], {
      cwd: dir, encoding: 'utf-8', timeout: 60_000, input: SPEC,
    });
    expect(r.status).toBe(0);
    expect(r.stdout).toContain('rating-chip');
    expect(fs.existsSync(path.join(dir, '-'))).toBe(false);
  }, 60_000);

  it('submit - with invalid piped JSON fails without scaffolding', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-submit-stdin-'));
    const r = runCli([path.join(REPO, 'src/cli.ts'), 'submit', '-'], {
      cwd: dir, encoding: 'utf-8', timeout: 60_000, input: '{nope',
    });
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('stdin');
    expect(fs.readdirSync(dir)).toEqual([]);
  }, 60_000);
});
