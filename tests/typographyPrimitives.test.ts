import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Eyebrow, Heading, Text } from '../components/ui/Typography';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode, planToVueCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

// Homepage noslop brief 1220 Task 2 (first slice): no Heading/Text/Eyebrow
// primitive existed, so a homepage plan could not express a hero headline,
// subcopy or eyebrow label at all — authors fell back to raw <h1>/<p> with
// hardcoded classes, exactly the off-system markup the plan exists to stop.
describe('Heading/Text/Eyebrow typography primitives', () => {
  it('registers heading/text/eyebrow in the manifest', () => {
    const ids = manifest.components.map((c) => c.id);
    for (const id of ['heading', 'text', 'eyebrow']) {
      expect(ids, id).toContain(id);
    }
  });

  it('Heading separates semantic level (as) from visual size', () => {
    const html = renderToStaticMarkup(
      React.createElement(Heading, { as: 'h1', size: 'display-lg' }, '제품 이름'),
    );
    expect(html).toMatch(/^<h1[^>]*class="[^"]*atom-display-lg/);
    const small = renderToStaticMarkup(
      React.createElement(Heading, { as: 'h2', size: 'h3', align: 'center' }, '섹션'),
    );
    expect(small).toMatch(/^<h2[^>]*class="[^"]*atom-h3/);
    expect(small).toContain('atom-text-align-center');
  });

  it('Text carries size, measure and tone classes; Eyebrow is a tracked label', () => {
    const html = renderToStaticMarkup(
      React.createElement(Text, { size: 'lead', measure: 'base', tone: 'secondary' }, '소개 문장'),
    );
    expect(html).toMatch(/^<p[^>]*class="[^"]*atom-text-lead/);
    expect(html).toContain('atom-measure-base');
    expect(html).toContain('atom-tone-secondary');
    const eyebrow = renderToStaticMarkup(
      React.createElement(Eyebrow, { tone: 'primary' }, '새 기능'),
    );
    expect(eyebrow).toMatch(/^<p[^>]*class="[^"]*atom-eyebrow/);
    expect(eyebrow).toContain('atom-tone-primary');
  });

  it('plan heading/text/eyebrow validate and generate React/HTML/Vue', () => {
    const { plan, report } = validateCompositionRequest(
      {
        id: 'hero',
        root: {
          component: 'container',
          children: [
            { component: 'eyebrow', props: { children: '새 기능', tone: 'primary' } },
            {
              component: 'heading',
              props: { children: '제품 이름', as: 'h1', size: 'display-lg', align: 'center' },
            },
            {
              component: 'text',
              props: { children: '소개 문장', size: 'lead', measure: 'base', tone: 'secondary' },
            },
          ],
        },
      },
      manifest,
    );
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);

    const react = planToReactCode(plan!, manifest);
    expect(react).toContain('<Eyebrow');
    expect(react).toContain('<Heading');
    expect(react).toContain('as="h1"');
    expect(react).toContain('size="display-lg"');
    expect(react).toContain('<Text');
    expect(react).toContain('measure="base"');

    const html = planToHtmlCode(plan!, manifest);
    expect(html).toMatch(/<h1[^>]*class="[^"]*atom-display-lg/);
    expect(html).toMatch(/<p[^>]*class="[^"]*atom-eyebrow/);
    expect(html).toMatch(/<p[^>]*class="[^"]*atom-text-lead[^"]*atom-measure-base/);

    const vue = planToVueCode(plan!, manifest);
    expect(vue).toMatch(/<h1[^>]*class="[^"]*atom-display-lg/);
    expect(vue).toContain('atom-eyebrow');
  });

  it('plan rejects unknown as/size/measure/tone/align values', () => {
    const bad = (node: unknown) =>
      validateCompositionRequest(
        { id: 'bad', root: { component: 'container', children: [node] } },
        manifest,
      ).report;
    expect(bad({ component: 'heading', props: { children: 'x', as: 'h5' } }).ok).toBe(false);
    expect(bad({ component: 'heading', props: { children: 'x', size: 'display-xl' } }).ok).toBe(false);
    expect(bad({ component: 'text', props: { children: 'x', size: 'huge' } }).ok).toBe(false);
    expect(bad({ component: 'text', props: { children: 'x', measure: 'full' } }).ok).toBe(false);
    expect(bad({ component: 'eyebrow', props: { children: 'x', tone: 'brand' } }).ok).toBe(false);
    expect(bad({ component: 'text', props: { children: 'x', align: 'justify' } }).ok).toBe(false);
  });
});
