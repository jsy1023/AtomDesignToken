import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Switch } from '../components/ui/Switch';
import { Progress } from '../components/ui/Progress';
import { Select } from '../components/ui/Select';
import { Combobox } from '../components/ui/Combobox';
import { planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';
import type { AtomManifest } from '../lib/services/atomManifest';

// Switch/Progress have no text content. Passing aria-label used to compile
// (TS allows aria-* on any JSX component) but be silently dropped at
// render, leaving screen readers with an unnamed switch/progressbar.
describe('accessible names for text-less controls', () => {
  it('Switch forwards aria-label / aria-labelledby to the button', () => {
    const html = renderToStaticMarkup(
      React.createElement(Switch, { checked: true, 'aria-label': '야간 푸시 알림 수신' }),
    );
    expect(html).toContain('role="switch"');
    expect(html).toContain('aria-label="야간 푸시 알림 수신"');
    const byId = renderToStaticMarkup(
      React.createElement(Switch, { checked: false, 'aria-labelledby': 'notif-label' }),
    );
    expect(byId).toContain('aria-labelledby="notif-label"');
  });

  it('Progress forwards aria-label to the progressbar', () => {
    const html = renderToStaticMarkup(
      React.createElement(Progress, { value: 40, 'aria-label': '업로드 진행률' }),
    );
    expect(html).toContain('role="progressbar"');
    expect(html).toContain('aria-label="업로드 진행률"');
  });

  it('plan codegen turns Switch label text into a visible label, not just sibling text', () => {
    const repo = path.resolve(__dirname, '..');
    const manifest = JSON.parse(fs.readFileSync(path.join(repo, 'atom.manifest.json'), 'utf-8')) as AtomManifest;
    const template = JSON.parse(fs.readFileSync(path.join(repo, 'templates/mobile-detail-form.template.json'), 'utf-8'));
    const { plan, report } = validateCompositionRequest(template, manifest);
    expect(report.ok).toBe(true);
    const code = planToReactCode(plan!, manifest);
    expect(code).toMatch(/<Switch[^>]*label="알림 받기" \/>/);
  });
  // Select/Combobox had no label or aria-label prop at all: the trigger/input
  // was announced by its selected value or placeholder only, so two selects
  // in one form were indistinguishable to a screen reader.
  it('Select label renders visibly and names the trigger via aria-labelledby', () => {
    const html = renderToStaticMarkup(
      React.createElement(Select, {
        options: [{ value: 'a', label: '사과' }],
        value: 'a',
        label: '과일 선택',
      }),
    );
    const labelId = html.match(/<span id="([^"]+)" class="atom-field-label">과일 선택<\/span>/)?.[1];
    expect(labelId).toBeTruthy();
    expect(html).toContain(`aria-labelledby="${labelId}"`);
    const ariaOnly = renderToStaticMarkup(
      React.createElement(Select, {
        options: [{ value: 'a', label: '사과' }],
        value: 'a',
        'aria-label': '과일 선택',
      }),
    );
    expect(ariaOnly).toContain('aria-label="과일 선택"');
    expect(ariaOnly).not.toContain('atom-field-label');
  });

  it('Combobox label is linked to the input with htmlFor; aria-label works alone', () => {
    const html = renderToStaticMarkup(
      React.createElement(Combobox, {
        options: [{ value: 'a', label: '사과' }],
        value: 'a',
        label: '과일 검색',
      }),
    );
    const forId = html.match(/<label for="([^"]+)" class="atom-field-label">과일 검색<\/label>/)?.[1];
    expect(forId).toBeTruthy();
    expect(html).toContain(`<input id="${forId}"`);
    const ariaOnly = renderToStaticMarkup(
      React.createElement(Combobox, {
        options: [{ value: 'a', label: '사과' }],
        'aria-label': '과일 검색',
      }),
    );
    expect(ariaOnly).toContain('aria-label="과일 검색"');
    expect(ariaOnly).not.toContain('atom-field-label');
  });
});
