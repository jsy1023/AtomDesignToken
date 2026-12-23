import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Button } from '../components/ui/Button';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (submit button value): a submit Button can carry `name`
// in a plan, but not `value`, so the submitted pair is always name=""
// and two submit buttons (저장 / 임시저장, 승인 / 반려) cannot be told
// apart server-side from a generated screen.
const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

describe('submit button value', () => {
  it('React submit Button renders name and value', () => {
    const html = renderToStaticMarkup(
      React.createElement(Button, { type: 'submit', name: 'action', value: 'draft' } as never, '임시저장'),
    );
    expect(html).toContain('name="action"');
    expect(html).toContain('value="draft"');
  });

  it('link Button drops name/value with the form attrs', () => {
    const html = renderToStaticMarkup(
      React.createElement(Button, { href: '/guide', name: 'action', value: 'draft' } as never, '가이드'),
    );
    expect(html).not.toContain('name="action"');
    expect(html).not.toContain('value="draft"');
  });

  it('plan submit button carries value into React and HTML codegen', () => {
    const { plan, report } = validateCompositionRequest(
      {
        title: '저장',
        root: {
          component: 'container',
          props: { as: 'form' },
          children: [{
            component: 'button',
            props: { children: '임시저장', buttonType: 'submit', name: 'action', value: 'draft' },
          }],
        },
      },
      manifest,
    );
    expect(report.errors).toEqual([]);
    expect(plan).not.toBeNull();
    const react = planToReactCode(plan!, manifest);
    expect(react).toContain('name="action"');
    expect(react).toContain('value="draft"');
    const html = planToHtmlCode(plan!, manifest);
    expect(html).toContain('type="submit"');
    expect(html).toContain('name="action"');
    expect(html).toContain('value="draft"');
  });

  it('plan rejects value without name, with href, and non-string value', () => {
    const noName = validateCompositionRequest(
      { title: 'x', root: { component: 'button', props: { children: '저장', buttonType: 'submit', value: 'save' } } },
      manifest,
    );
    expect(noName.report.errors.length).toBeGreaterThan(0);
    const withHref = validateCompositionRequest(
      { title: 'x', root: { component: 'button', props: { children: 'x', href: '/guide', name: 'action', value: 'save' } } },
      manifest,
    );
    expect(withHref.report.errors.length).toBeGreaterThan(0);
    const badType = validateCompositionRequest(
      { title: 'x', root: { component: 'button', props: { children: '저장', buttonType: 'submit', name: 'action', value: 42 } } },
      manifest,
    );
    expect(badType.report.errors.length).toBeGreaterThan(0);
  });
});
