import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode, planToVueCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (semantic element): Container and Layout both take a real
// `as` prop (Container propsSpec even documents "div, section, main 등"),
// but neither registered it in the manifest, so a plan rejected it as an
// unknown prop. A page whose body should be a <main> landmark (or an
// <article>/<aside>) always generated as a plain <div>, so screen-reader
// landmark navigation had nothing to land on.
const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

const validate = (component: string, props: Record<string, unknown>) =>
  validateCompositionRequest({ root: { component, props } }, manifest);

describe('plan semantic element (as) props', () => {
  it('container as names the landmark element to render', () => {
    const main = validate('container', { as: 'main', children: '본문' });
    expect(main.report.ok, JSON.stringify(main.report.errors)).toBe(true);
    expect(planToReactCode(main.plan!, manifest)).toContain('<Container as="main">');
    const html = planToHtmlCode(main.plan!, manifest);
    expect(html).toContain('<main class="atom-container atom-container-xl"');
    expect(html).toContain('</main>');
    expect(planToVueCode(main.plan!, manifest)).toContain('<main class="atom-container atom-container-xl"');
  });

  it('layout as names the sectioning element to render', () => {
    const article = validate('layout', { as: 'article', children: '글' });
    expect(article.report.ok, JSON.stringify(article.report.errors)).toBe(true);
    expect(planToReactCode(article.plan!, manifest)).toContain('<Layout as="article">');
    const html = planToHtmlCode(article.plan!, manifest);
    expect(html).toContain('<article class="atom-layout"');
    expect(html).toContain('</article>');
  });

  it('rejects elements a layout wrapper must not become', () => {
    // Interactive/void/script elements would break the wrapper contract
    // (and unvalidated tag names must never reach HTML codegen).
    expect(validate('container', { as: 'button' }).report.ok).toBe(false);
    expect(validate('container', { as: 'script' }).report.ok).toBe(false);
    expect(validate('layout', { as: 'input' }).report.ok).toBe(false);
    expect(validate('layout', { as: 'main onclick="x"' }).report.ok).toBe(false);
    expect(validate('container', { as: 42 }).report.ok).toBe(false);
    // `as` is only registered where the component really takes it.
    expect(validate('card', { as: 'main' }).report.ok).toBe(false);
  });
});
