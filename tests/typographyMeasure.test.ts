import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Eyebrow, Heading } from '../components/ui/Typography';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode, planToVueCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

// Text is the only typography primitive with a measure (line-length) cap,
// so a hero Heading wraps the full container width and a plan cannot cap
// it with the measure tokens — authors fall back to raw markup or a
// hand-rolled max-width, exactly the off-system styling plans must stop.
describe('Heading/Eyebrow measure', () => {
  it('React Heading/Eyebrow render the measure token class', () => {
    const heading = renderToStaticMarkup(
      React.createElement(Heading, { as: 'h1', size: 'display-lg', measure: 'narrow' } as never, '제품 이름'),
    );
    expect(heading).toContain('atom-measure-narrow');
    const eyebrow = renderToStaticMarkup(
      React.createElement(Eyebrow, { measure: 'base' } as never, '새 기능'),
    );
    expect(eyebrow).toContain('atom-measure-base');
    const plain = renderToStaticMarkup(React.createElement(Heading, null, '제목'));
    expect(plain).not.toContain('atom-measure-');
  });

  it('plan heading/eyebrow measure validates and generates React/HTML/Vue', () => {
    const { plan, report } = validateCompositionRequest(
      {
        id: 'hero',
        root: {
          component: 'container',
          children: [
            { component: 'eyebrow', props: { children: '새 기능', measure: 'base' } },
            {
              component: 'heading',
              props: { children: '제품 이름', as: 'h1', size: 'display-lg', measure: 'narrow' },
            },
          ],
        },
      },
      manifest,
    );
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    const react = planToReactCode(plan!, manifest);
    expect(react).toContain('measure="narrow"');
    expect(react).toContain('measure="base"');
    const html = planToHtmlCode(plan!, manifest);
    expect(html).toMatch(/<h1[^>]*class="[^"]*atom-measure-narrow/);
    expect(html).toMatch(/<p[^>]*class="[^"]*atom-eyebrow[^"]*atom-measure-base/);
    const vue = planToVueCode(plan!, manifest);
    expect(vue).toMatch(/<h1[^>]*class="[^"]*atom-measure-narrow/);
  });

  it('plan rejects unknown heading/eyebrow measure values', () => {
    const bad = (node: unknown) =>
      validateCompositionRequest(
        { id: 'bad', root: { component: 'container', children: [node] } },
        manifest,
      ).report;
    expect(bad({ component: 'heading', props: { children: 'x', measure: 'full' } }).ok).toBe(false);
    expect(bad({ component: 'eyebrow', props: { children: 'x', measure: 'full' } }).ok).toBe(false);
  });
});
