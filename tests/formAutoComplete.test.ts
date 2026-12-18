import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';
import { Combobox } from '../components/ui/Combobox';
import { DatePicker } from '../components/ui/DatePicker';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;
const source = (file: string) => fs.readFileSync(path.join(REPO, file), 'utf-8');

// Pattern audit (form autoComplete): Input passes autoComplete through and
// the manifest registers it, but the other text-entry controls do not.
// Combobox is a text input with its own listbox, so the browser autofill
// dropdown overlays the option list and there is no way to say
// autoComplete="off" (or "country-name" for an address combobox).
// DatePicker cannot declare autoComplete="bday". The internal search
// inputs of CommandPalette/TokenSelect also invite autofill overlays.
// The manifest gap means a plan cannot express any of this either.
describe('form autoComplete (combobox/date-picker/search inputs)', () => {
  it('Combobox defaults to autoComplete="off" and honors an override', () => {
    const options = [{ value: 'kr', label: '대한민국' }];
    const plain = renderToStaticMarkup(
      React.createElement(Combobox, { options, label: '국가' }),
    );
    expect(plain).toContain('autoComplete="off"');
    const overridden = renderToStaticMarkup(
      React.createElement(Combobox, { options, label: '국가', autoComplete: 'country-name' }),
    );
    expect(overridden).toContain('autoComplete="country-name"');
  });

  it('DatePicker passes autoComplete through, unset by default', () => {
    const plain = renderToStaticMarkup(
      React.createElement(DatePicker, { label: '생년월일' }),
    );
    expect(plain).not.toContain('autoComplete=');
    const bday = renderToStaticMarkup(
      React.createElement(DatePicker, { label: '생년월일', autoComplete: 'bday' }),
    );
    expect(bday).toContain('autoComplete="bday"');
  });

  it('internal search inputs opt out of browser autofill', () => {
    expect(source('components/ui/CommandPalette.tsx')).toContain('autoComplete="off"');
    expect(source('components/ui/TokenSelect.tsx')).toContain('autoComplete="off"');
  });

  it('registers autoComplete in the manifest for combobox and date-picker', () => {
    const propsOf = (id: string) =>
      manifest.components.find((c) => c.id === id)?.props ?? [];
    expect(propsOf('combobox')).toContain('autoComplete');
    expect(propsOf('date-picker')).toContain('autoComplete');
  });

  it('plan validation accepts autoComplete and codegen preserves it (React + HTML)', () => {
    const { plan, report } = validateCompositionRequest(
      {
        id: 'p',
        root: {
          component: 'container',
          children: [
            {
              component: 'combobox',
              props: { label: '국가', options: 'kr:대한민국', autoComplete: 'country-name' },
            },
            { component: 'date-picker', props: { label: '생년월일', autoComplete: 'bday' } },
          ],
        },
      },
      manifest,
    );
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    const react = planToReactCode(plan!, manifest);
    expect(react).toContain('autoComplete="country-name"');
    expect(react).toContain('autoComplete="bday"');
    const html = planToHtmlCode(plan!, manifest);
    expect(html).toContain('autocomplete="country-name"');
    expect(html).toContain('autocomplete="bday"');
  });
});
