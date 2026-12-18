import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Accordion } from '../components/ui/Accordion';
import { Avatar } from '../components/ui/Avatar';
import { Breadcrumb } from '../components/ui/Breadcrumb';
import { Calendar } from '../components/ui/Calendar';
import { DropdownMenu } from '../components/ui/DropdownMenu';
import { Modal } from '../components/ui/Modal';
import { Offcanvas } from '../components/ui/Offcanvas';
import { Pagination } from '../components/ui/Pagination';
import { Progress } from '../components/ui/Progress';
import { Select } from '../components/ui/Select';
import { Separator } from '../components/ui/Separator';
import { Sheet } from '../components/ui/Sheet';
import { Skeleton } from '../components/ui/Skeleton';
import { Stepper } from '../components/ui/Stepper';
import { TokenSelect } from '../components/ui/TokenSelect';
import { Tree } from '../components/ui/Tree';
import { pickDataAttrs } from '../components/ui/dataAttrs';
import fs from 'fs';
import path from 'path';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (descriptive aria passthrough): form controls merge an
// external aria-describedby with their helper/error message, and HTML-
// spreading components pass aria-* through. The named-prop display/nav/
// overlay components dropped every aria-* prop, so a Calendar could not
// point at the booking-rules text beside it, a Tree could not be named by
// the heading above it, a decorative Avatar/Skeleton could not be
// aria-hidden, and a Modal without a title could not be labelled by an
// existing heading. State aria (aria-expanded, aria-checked, ...) must
// still NOT pass through: the component owns its state announcement.
const DESCRIBED: Array<[string, React.ReactElement]> = [
  ['Accordion', React.createElement(Accordion, { items: [{ id: 'a', title: '제목', content: '본문' }], 'aria-describedby': 'ext-desc' })],
  ['Breadcrumb', React.createElement(Breadcrumb, { items: [{ label: '홈', href: '/' }], 'aria-describedby': 'ext-desc' })],
  ['Calendar', React.createElement(Calendar, { 'aria-describedby': 'ext-desc' })],
  ['DropdownMenu', React.createElement(DropdownMenu, { trigger: '메뉴', items: [{ id: 'a', label: '항목' }], 'aria-describedby': 'ext-desc' })],
  ['Pagination', React.createElement(Pagination, { totalPages: 3, 'aria-describedby': 'ext-desc' })],
  ['Progress', React.createElement(Progress, { value: 40, 'aria-describedby': 'ext-desc' })],
  ['Stepper', React.createElement(Stepper, { steps: ['a', 'b'], current: 1, 'aria-describedby': 'ext-desc' })],
  ['Tree', React.createElement(Tree, { data: [{ id: 'a', label: '노드' }], 'aria-describedby': 'ext-desc' })],
  ['Modal', React.createElement(Modal, { isOpen: true, title: '제목', 'aria-describedby': 'ext-desc', children: '본문' })],
  ['Sheet', React.createElement(Sheet, { isOpen: true, title: '제목', 'aria-describedby': 'ext-desc', children: '본문' })],
];

describe('descriptive aria attributes reach the root element', () => {
  it.each(DESCRIBED)('%s renders aria-describedby="ext-desc" once', (_name, element) => {
    const html = renderToStaticMarkup(element);
    expect(html.match(/aria-describedby="ext-desc"/g)).toHaveLength(1);
  });

  it('decorative Avatar/Skeleton/Separator can be aria-hidden', () => {
    expect(renderToStaticMarkup(React.createElement(Avatar, { fallback: 'AB', 'aria-hidden': true }))).toContain('aria-hidden="true"');
    expect(renderToStaticMarkup(React.createElement(Skeleton, { 'aria-hidden': true }))).toContain('aria-hidden="true"');
    expect(renderToStaticMarkup(React.createElement(Separator, { 'aria-hidden': true }))).toContain('aria-hidden="true"');
  });

  it('Tree/Calendar can be named by an existing heading (aria-labelledby)', () => {
    expect(renderToStaticMarkup(React.createElement(Tree, { data: [{ id: 'a', label: '노드' }], 'aria-labelledby': 'ext-head' }))).toContain('aria-labelledby="ext-head"');
    expect(renderToStaticMarkup(React.createElement(Calendar, { 'aria-labelledby': 'ext-head' }))).toContain('aria-labelledby="ext-head"');
  });

  it('title-less Modal/Sheet are labelled by an external heading, not the generic dialog name', () => {
    for (const Comp of [Modal, Sheet]) {
      const html = renderToStaticMarkup(React.createElement(Comp, { isOpen: true, 'aria-labelledby': 'ext-head', children: '본문' }));
      expect(html).toContain('aria-labelledby="ext-head"');
      expect(html).not.toContain('aria-label="대화상자"');
    }
  });

  it('Offcanvas merges external describedby with its own description', () => {
    const html = renderToStaticMarkup(React.createElement(Offcanvas, {
      isOpen: true, title: '제목', description: '설명', 'aria-describedby': 'ext-desc', children: '본문',
    }));
    const match = html.match(/aria-describedby="([^"]+)"/);
    expect(match?.[1]).toContain('ext-desc');
    expect(match?.[1].split(' ')).toHaveLength(2);
  });

  it('Select/TokenSelect without a label keep an external aria-labelledby', () => {
    const select = renderToStaticMarkup(React.createElement(Select, {
      options: [{ value: 'a', label: 'A' }], 'aria-labelledby': 'ext-head',
    }));
    expect(select).toContain('aria-labelledby="ext-head"');
    const token = renderToStaticMarkup(React.createElement(TokenSelect, {
      options: [], 'aria-labelledby': 'ext-head',
    }));
    expect(token).toContain('aria-labelledby="ext-head"');
  });

  it('pickDataAttrs forwards descriptive aria but never state aria or handlers', () => {
    expect(pickDataAttrs({
      'aria-describedby': 'd',
      'aria-labelledby': 'l',
      'aria-hidden': true,
      'aria-expanded': true,
      'aria-checked': true,
      onClick: () => {},
      title: 'x',
    })).toEqual({ 'aria-describedby': 'd', 'aria-labelledby': 'l', 'aria-hidden': true });
  });

  it('a plan can name the external description and both codegens keep it', () => {
    const manifest = JSON.parse(
      fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
    ) as AtomManifest;
    const { plan, report } = validateCompositionRequest(
      { root: { component: 'calendar', props: { 'aria-describedby': 'booking-rules', 'aria-labelledby': 'booking-head' } } },
      manifest,
    );
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    expect(planToReactCode(plan!, manifest)).toContain('aria-describedby="booking-rules"');
    const html = planToHtmlCode(plan!, manifest);
    expect(html).toContain('aria-describedby="booking-rules"');
    expect(html).toContain('aria-labelledby="booking-head"');
  });
});
