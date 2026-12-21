import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode, planToVueCode } from '../lib/services/planCodegen';
import { resolveRecipe } from '../lib/services/recipes';
import { auditSlopPlan } from '../lib/services/slopAudit';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

// Homepage noslop brief 1220 Task 4 (third slice): asking for a brand /
// editorial page resolved to no recipe, so an AI invented the usual
// centered hero + 3-card layout. landing-editorial is the validated
// skeleton: minimal navbar, large display-type hero, full-width media,
// two-column story, quote band — no monotone 3-card sections.
describe('landing-editorial homepage recipe', () => {
  it('resolves editorial aliases to landing-editorial', () => {
    for (const alias of [
      'landing-editorial',
      '브랜드',
      '에디토리얼',
      'editorial',
      'brand',
    ]) {
      expect(resolveRecipe(alias)?.id, alias).toBe('landing-editorial');
    }
  });

  it('template validates, passes slop audit with zero findings, generates code', () => {
    const template = JSON.parse(
      fs.readFileSync(path.join(REPO, 'templates/landing-editorial.template.json'), 'utf-8'),
    );
    const { plan, report } = validateCompositionRequest(template, manifest);
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    expect(auditSlopPlan(template, { homepage: true })).toEqual([]);

    const react = planToReactCode(plan!, manifest);
    expect(react).toContain('<Footer');
    expect(react).toContain('as="h1"');
    expect(react).toContain('display-lg');
    const html = planToHtmlCode(plan!, manifest);
    expect(html).toMatch(/<h1[ >]/);
    expect(html.match(/<h1[ >]/g)).toHaveLength(1);
    expect(html).toMatch(/<footer[ >]/);
    expect(html).toContain('alt=');
    const vue = planToVueCode(plan!, manifest);
    expect(vue).toContain('<footer');
  });

  it('mixes at least three layout rhythms and no 3-card section', () => {
    const template = JSON.parse(
      fs.readFileSync(path.join(REPO, 'templates/landing-editorial.template.json'), 'utf-8'),
    );
    const components: string[] = [];
    const surfaces: string[] = [];
    const walk = (node: {
      component: string;
      props?: Record<string, unknown>;
      children?: unknown[];
    }) => {
      components.push(node.component);
      const kids = (node.children ?? []) as typeof node[];
      if (node.component === 'section') {
        expect(kids.filter((k) => k.component === 'card').length).toBeLessThan(3);
        surfaces.push(String(node.props?.surface ?? 'primary'));
      }
      kids.forEach(walk);
    };
    walk(template.root);
    for (const rhythm of ['split', 'media', 'footer', 'navbar']) {
      expect(components, rhythm).toContain(rhythm);
    }
    // Section background tones alternate instead of one flat wash.
    expect(new Set(surfaces).size).toBeGreaterThanOrEqual(3);
    for (let i = 1; i < surfaces.length; i += 1) {
      expect(surfaces[i], `section ${i}`).not.toBe(surfaces[i - 1]);
    }
  });
});
