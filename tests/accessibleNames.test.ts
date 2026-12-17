import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Switch } from '../components/ui/Switch';
import { Progress } from '../components/ui/Progress';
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

  it('plan codegen turns Switch label text into aria-label, not just sibling text', () => {
    const repo = path.resolve(__dirname, '..');
    const manifest = JSON.parse(fs.readFileSync(path.join(repo, 'atom.manifest.json'), 'utf-8')) as AtomManifest;
    const template = JSON.parse(fs.readFileSync(path.join(repo, 'templates/mobile-detail-form.template.json'), 'utf-8'));
    const { plan, report } = validateCompositionRequest(template, manifest);
    expect(report.ok).toBe(true);
    const code = planToReactCode(plan!, manifest);
    expect(code).toContain('<Switch checked={false} aria-label="알림 받기" />');
  });
});
