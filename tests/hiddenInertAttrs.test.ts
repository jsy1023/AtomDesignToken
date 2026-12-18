import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import fs from 'fs';
import path from 'path';
import { Accordion } from '../components/ui/Accordion';
import { Calendar } from '../components/ui/Calendar';
import { Pagination } from '../components/ui/Pagination';
import { Select } from '../components/ui/Select';
import { Tree } from '../components/ui/Tree';
import { pickDataAttrs } from '../components/ui/dataAttrs';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (hidden/inert passthrough): HTML-spreading components
// accept hidden/inert, but the named-prop display/nav/custom-form
// components dropped both. A panel that must stay mounted (form state,
// scroll position) could not be hidden without unmounting it, and a
// subtree behind a modal or during submit could not be made inert
// (unfocusable + unclickable) at all. Plans rejected hidden/inert as
// unknown props. Even where hidden did render, display utilities
// (.atom-u-flex etc.) override the UA [hidden] rule, so the element
// stayed visible unless the bundle guards [hidden].
const CASES: Array<[string, React.ReactElement]> = [
  ['Accordion', React.createElement(Accordion, { items: [{ id: 'a', title: '제목', content: '본문' }], openIds: ['a'], hidden: true, inert: true })],
  ['Calendar', React.createElement(Calendar, { hidden: true, inert: true })],
  ['Pagination', React.createElement(Pagination, { totalPages: 3, hidden: true, inert: true })],
  ['Tree', React.createElement(Tree, { data: [{ id: 'a', label: '노드' }], hidden: true, inert: true })],
  ['Select', React.createElement(Select, { options: [{ value: 'a', label: 'A' }], hidden: true, inert: true })],
];

describe('hidden/inert reach the root element', () => {
  it.each(CASES)('%s renders hidden and inert once', (_name, element) => {
    const html = renderToStaticMarkup(element);
    expect(html.match(/ hidden(?=[\s=>])/g)).toHaveLength(1);
    expect(html.match(/ inert(?=[\s=>])/g)).toHaveLength(1);
  });

  it('pickDataAttrs forwards hidden/inert but never handlers or title', () => {
    expect(pickDataAttrs({
      hidden: true,
      inert: true,
      onClick: () => {},
      title: 'x',
    })).toEqual({ hidden: true, inert: true });
  });

  it('the CSS bundle guards [hidden] against display utilities', () => {
    const css = fs.readFileSync(path.join(__dirname, '..', 'css', 'atom-ui.css'), 'utf-8');
    expect(css).toMatch(/\[hidden\]\s*\{\s*display:\s*none\s*!important;?\s*\}/);
  });

  it('a plan can set hidden/inert and both codegens keep them', () => {
    const manifest = JSON.parse(
      fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
    ) as AtomManifest;
    const { plan, report } = validateCompositionRequest(
      { root: { component: 'calendar', props: { hidden: true, inert: true } } },
      manifest,
    );
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    expect(planToReactCode(plan!, manifest)).toContain('hidden');
    expect(planToReactCode(plan!, manifest)).toContain('inert');
    const html = planToHtmlCode(plan!, manifest);
    expect(html).toMatch(/ hidden(?=[\s>])/);
    expect(html).toMatch(/ inert(?=[\s>])/);
  });

  it('a plan rejects non-boolean hidden/inert', () => {
    const manifest = JSON.parse(
      fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
    ) as AtomManifest;
    for (const props of [{ hidden: 'true' }, { inert: 'yes' }]) {
      const bad = validateCompositionRequest(
        { root: { component: 'calendar', props } },
        manifest,
      );
      expect(bad.report.ok).toBe(false);
    }
  });
});
