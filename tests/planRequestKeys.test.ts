import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';
import { fixCompositionPlan } from '../lib/services/planFix';
import type { AtomManifest } from '../lib/services/atomManifest';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8')) as AtomManifest;
const root = { component: 'button', props: { children: 'OK' } };

describe('plan request top-level keys', () => {
  it('rejects unknown top-level keys instead of silently dropping them', () => {
    const { plan, report } = validateCompositionRequest(
      { id: 'x', name: 'x', bogusTop: 1, root }, manifest);
    expect(report.ok).toBe(false);
    expect(plan).toBeNull();
    expect(report.errors).toContainEqual(expect.objectContaining({
      path: 'bogusTop', code: 'unknown-request-key',
    }));
  });

  it('suggests the nearest known key for a typo', () => {
    const { report } = validateCompositionRequest(
      { id: 'x', descripton: '설명', root }, manifest);
    const err = report.errors.find((e) => e.code === 'unknown-request-key');
    expect(err?.suggestion).toContain('description');
  });

  it('rejects non-string or empty id/name/description/$schema', () => {
    const { report } = validateCompositionRequest(
      { id: 123, name: ['x'], description: { a: 1 }, $schema: 42, root }, manifest);
    expect(report.ok).toBe(false);
    for (const key of ['id', 'name', 'description', '$schema']) {
      expect(report.errors).toContainEqual(expect.objectContaining({
        path: key, code: `invalid-${key}`,
      }));
    }
    const empty = validateCompositionRequest({ id: '  ', root }, manifest);
    expect(empty.report.errors).toContainEqual(expect.objectContaining({
      path: 'id', code: 'invalid-id',
    }));
  });

  it('still accepts the full template-shaped request and a bare node', () => {
    const full = validateCompositionRequest({
      $schema: 'https://example.com/schema.json', id: 'x', name: 'X',
      description: 'd', layout: { gapToken: '--atom-space-4' },
      tokenRefs: ['--atom-color-primary'], root,
    }, manifest);
    expect(full.report.ok).toBe(true);
    expect(validateCompositionRequest(root, manifest).report.ok).toBe(true);
  });

  it('maps the informal title alias to the plan name instead of dropping it', () => {
    const { plan, report } = validateCompositionRequest({ title: '프로필', root }, manifest);
    expect(report.ok).toBe(true);
    expect(plan?.name).toBe('프로필');
    expect(report.mappings).toContainEqual(expect.objectContaining({ code: 'title-mapped' }));
    const both = validateCompositionRequest({ title: 'a', name: 'b', root }, manifest);
    expect(both.report.ok).toBe(false);
    const fixed = fixCompositionPlan({ title: '프로필', root }, manifest);
    expect(fixed.ok).toBe(true);
    expect((fixed.fixed as { name?: string }).name).toBe('프로필');
  });

  it('plan --fix renames a typo key and reports removing unknown/invalid keys', () => {
    const renamed = fixCompositionPlan(
      { id: 'x', descripton: '설명', root }, manifest);
    expect(renamed.ok).toBe(true);
    expect((renamed.fixed as { description?: string }).description).toBe('설명');
    expect(renamed.fixes.some((f) => f.path === 'descripton')).toBe(true);

    const removed = fixCompositionPlan(
      { id: 123, bogusTop: 1, root }, manifest);
    expect(removed.ok).toBe(true);
    expect(removed.fixes.map((f) => f.path)).toEqual(
      expect.arrayContaining(['id', 'bogusTop']));
    expect(JSON.stringify(removed.fixed)).not.toContain('bogusTop');
  });
});
