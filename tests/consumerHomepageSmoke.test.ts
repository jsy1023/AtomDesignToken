import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * No-slop homepage consumer E2E (1220 Task 6): the packaged CLI must
 * take an isolated --no-tailwind consumer from `recipe landing-saas
 * --apply` to generated homepage code that typechecks, bundles, and
 * passes slop/refactor/doctor with zero findings. The full flow lives
 * in scripts/verify-consumer-smoke.mjs (same CI job as the pack smoke,
 * so it cannot silently disappear); these wiring assertions always run.
 */
const REPO = path.resolve(__dirname, '..');
const script = fs.readFileSync(
  path.join(REPO, 'scripts/verify-consumer-smoke.mjs'),
  'utf-8',
);

describe('consumer homepage smoke wiring (Task 6)', () => {
  it('applies landing-saas in the --no-tailwind consumer and generates code', () => {
    expect(script).toContain("'recipe', 'landing-saas', '--apply'");
    expect(script).toContain("'plan', '--check', '--homepage'");
    expect(script).toContain("path.join('templates', 'landing-saas.template.json')");
    expect(script).toContain("'--format=html'");
  });

  it('asserts homepage DOM landmarks: one h1, main, footer, alt, atom-* classes', () => {
    expect(script).toContain('homepage HTML must contain exactly one <h1>');
    expect(script).toContain('homepage HTML missing <main>');
    expect(script).toContain('homepage HTML missing <footer>');
    expect(script).toContain('homepage HTML missing alt=');
    expect(script).toContain('homepage HTML missing atom-* classes');
  });

  it('gates the generated homepage on slop, refactor, and doctor zero findings', () => {
    expect(script).toContain("'check', 'slop', '--json'");
    expect(script).toContain("'refactor', 'src', '--check'");
    expect(script).toContain('[consumer-smoke] PASS');
    expect(script).toContain('landing-saas homepage');
  });
});
