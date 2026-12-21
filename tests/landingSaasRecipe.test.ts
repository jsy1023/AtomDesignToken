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

// Homepage noslop brief 1220 Task 4 (first slice): asking for a
// "홈페이지" resolved to no recipe at all, so an AI started from a
// blank page and invented the usual slop layout. landing-saas is the
// validated skeleton: asymmetric split hero, spec table, alternating
// split, pricing table, FAQ accordion — no monotone 3-card sections.
describe('landing-saas homepage recipe', () => {
  it('resolves homepage aliases to landing-saas', () => {
    for (const alias of ['landing-saas', '홈페이지', '랜딩', 'landing', 'homepage']) {
      expect(resolveRecipe(alias)?.id, alias).toBe('landing-saas');
    }
  });

  it('template validates, passes slop audit with zero findings, generates code', () => {
    const template = JSON.parse(
      fs.readFileSync(path.join(REPO, 'templates/landing-saas.template.json'), 'utf-8'),
    );
    const { plan, report } = validateCompositionRequest(template, manifest);
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    expect(auditSlopPlan(template, { homepage: true })).toEqual([]);

    const react = planToReactCode(plan!, manifest);
    expect(react).toContain('<Footer');
    expect(react).toContain('as="h1"');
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
      fs.readFileSync(path.join(REPO, 'templates/landing-saas.template.json'), 'utf-8'),
    );
    const components: string[] = [];
    const walk = (node: { component: string; children?: unknown[] }) => {
      components.push(node.component);
      const kids = (node.children ?? []) as { component: string; children?: unknown[] }[];
      if (node.component === 'section') {
        expect(kids.filter((k) => k.component === 'card').length).toBeLessThan(3);
      }
      kids.forEach(walk);
    };
    walk(template.root);
    for (const rhythm of ['split', 'table', 'accordion', 'media', 'footer', 'navbar']) {
      expect(components, rhythm).toContain(rhythm);
    }
  });
});
