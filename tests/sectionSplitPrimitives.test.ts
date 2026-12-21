import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Section, Split } from '../components/ui/Layout';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode, planToVueCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

// Homepage noslop brief 1220 Task 2 (fourth slice): Section had spacing
// only (no surface/bordered, so alternating homepage bands needed raw
// markup) and no asymmetric Split existed at all, and neither was a
// registered plan component — a homepage plan could not express a
// hero split or a surface band.
describe('Section surface/bordered + Split primitives', () => {
  it('registers section and split in the manifest with content props', () => {
    const section = manifest.components.find((c) => c.id === 'section');
    const split = manifest.components.find((c) => c.id === 'split');
    expect(section, 'section registered').toBeTruthy();
    expect(split, 'split registered').toBeTruthy();
    expect(section?.props).toEqual(expect.arrayContaining(['surface', 'bordered', 'spacing']));
    expect(split?.props).toEqual(expect.arrayContaining(['ratio', 'gap', 'align']));
  });

  it('renders Section surface and bordered classes, spacing unchanged', () => {
    const html = renderToStaticMarkup(
      React.createElement(Section, { surface: 'subtle', bordered: true, spacing: 'lg' }, '본문'),
    );
    expect(html).toMatch(/<section[^>]*class="[^"]*atom-section/);
    expect(html).toContain('atom-section-surface-subtle');
    expect(html).toContain('atom-section-bordered');
    expect(html).toContain('atom-section-lg');
    const plain = renderToStaticMarkup(React.createElement(Section, null, '본문'));
    expect(plain).not.toContain('atom-section-surface-');
    expect(plain).not.toContain('atom-section-bordered');
  });

  it('renders Split ratio class with two children', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        Split,
        { ratio: '40-60', gap: '8' },
        React.createElement('div', null, '왼쪽'),
        React.createElement('div', null, '오른쪽'),
      ),
    );
    expect(html).toContain('atom-split');
    expect(html).toContain('atom-split-40-60');
    expect(html).toContain('atom-gap-8');
  });

  it('plan section/split validates, bad enums rejected, codegen React/HTML/Vue', () => {
    const { plan, report } = validateCompositionRequest(
      {
        id: 'home',
        root: {
          component: 'container',
          children: [
            {
              component: 'section',
              props: { surface: 'inverse', bordered: true, spacing: 'lg' },
              children: [
                {
                  component: 'split',
                  props: { ratio: '60-40', gap: '6' },
                  children: [
                    { component: 'heading', props: { as: 'h1', children: '제목' } },
                    { component: 'media', props: { src: '/hero.png', alt: '제품 화면' } },
                  ],
                },
              ],
            },
            { component: 'footer', props: { brand: 'AtomSystem', copyright: '© 2026' } },
          ],
        },
      },
      manifest,
    );
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    const react = planToReactCode(plan!, manifest);
    expect(react).toContain('<Section');
    expect(react).toContain('surface="inverse"');
    expect(react).toContain('<Split');
    expect(react).toContain('ratio="60-40"');
    const html = planToHtmlCode(plan!, manifest);
    expect(html).toContain('atom-section-surface-inverse');
    expect(html).toContain('atom-split-60-40');
    const vue = planToVueCode(plan!, manifest);
    expect(vue).toContain('atom-section-surface-inverse');
    expect(vue).toContain('atom-split-60-40');

    const bad = validateCompositionRequest(
      {
        id: 'bad',
        root: {
          component: 'section',
          props: { surface: 'neon', spacing: 'huge' },
          children: [{ component: 'split', props: { ratio: '70-30' } }],
        },
      },
      manifest,
    );
    expect(bad.report.ok).toBe(false);
  });
});
