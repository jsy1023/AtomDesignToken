import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';
import { Checkbox } from '../components/ui/Checkbox';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;
const source = (file: string) => fs.readFileSync(path.join(REPO, file), 'utf-8');

// Pattern audit (checkbox indeterminate): a select-all header checkbox
// must show the mixed state when only some rows are selected. Checkbox
// has no indeterminate prop, so the header reads as fully unchecked (or
// checked) and screen readers never hear "mixed". Native indeterminate
// is a DOM property only, so the component must set it via ref and
// expose aria-checked="mixed"; the plan cannot express it either.
describe('checkbox indeterminate (select-all mixed state)', () => {
  it('renders aria-checked="mixed" and sets the DOM property via ref', () => {
    const html = renderToStaticMarkup(
      React.createElement(Checkbox, { label: '전체 선택', indeterminate: true } as never),
    );
    expect(html).toContain('aria-checked="mixed"');
    // indeterminate is not an HTML attribute; the component must assign
    // the DOM property so :indeterminate styling and AT state apply.
    expect(source('components/ui/Checkbox.tsx')).toMatch(/\.indeterminate\s*=/);
  });

  it('plain and checked boxes carry no mixed state', () => {
    const plain = renderToStaticMarkup(React.createElement(Checkbox, { label: '동의' }));
    expect(plain).not.toContain('aria-checked');
    const checked = renderToStaticMarkup(
      React.createElement(Checkbox, { label: '동의', checked: true, readOnly: true }),
    );
    expect(checked).not.toContain('aria-checked="mixed"');
  });

  it('styles the mixed state with a dash, not the check mark', () => {
    const css = source('css/base/forms.css');
    expect(css).toContain('.atom-checkbox:indeterminate');
    expect(css).toMatch(/:indeterminate \+ \.atom-checkbox-check/);
  });

  it('registers indeterminate in the manifest for checkbox', () => {
    const props = manifest.components.find((c) => c.id === 'checkbox')?.props ?? [];
    expect(props).toContain('indeterminate');
  });

  it('plan validation accepts boolean indeterminate and codegen preserves it', () => {
    const { plan, report } = validateCompositionRequest(
      {
        id: 'p',
        root: {
          component: 'container',
          children: [
            { component: 'checkbox', props: { label: '전체 선택', indeterminate: true } },
          ],
        },
      },
      manifest,
    );
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    expect(planToReactCode(plan!, manifest)).toContain('indeterminate={true}');
    // Static HTML cannot set the DOM property; aria-checked="mixed" plus
    // a data hook is what survives for whoever wires behavior.
    const html = planToHtmlCode(plan!, manifest);
    expect(html).toContain('aria-checked="mixed"');
    expect(html).toContain('data-indeterminate="true"');
  });

  it('plan validation rejects a string indeterminate', () => {
    const { report } = validateCompositionRequest(
      {
        id: 'p',
        root: {
          component: 'container',
          children: [
            { component: 'checkbox', props: { label: '전체 선택', indeterminate: 'true' } },
          ],
        },
      },
      manifest,
    );
    expect(report.ok).toBe(false);
  });
});
