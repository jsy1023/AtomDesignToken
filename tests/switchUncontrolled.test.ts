import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Switch } from '../components/ui/Switch';
import { planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';
import type { AtomManifest } from '../lib/services/atomManifest';

// `checked` was required and Switch had no label prop, so plan-generated
// screens emitted <Switch checked={false} /> with no handler: clicking
// did nothing and the switch could never turn on. The visible name also
// had to be hand-built next to it.
describe('Switch uncontrolled + label', () => {
  it('renders defaultChecked without a controlled checked prop', () => {
    const on = renderToStaticMarkup(React.createElement(Switch, { defaultChecked: true, label: '알림 받기' }));
    expect(on).toContain('aria-checked="true"');
    expect(on).toContain('atom-switch-checked');
    const off = renderToStaticMarkup(React.createElement(Switch, { label: '알림 받기' }));
    expect(off).toContain('aria-checked="false"');
  });

  it('label is visible, names the switch, and disabled dims it', () => {
    const html = renderToStaticMarkup(React.createElement(Switch, { label: '알림 받기', disabled: true }));
    const labelId = html.match(/<span id="([^"]+)" class="atom-switch-label atom-switch-label-disabled">알림 받기<\/span>/)?.[1];
    expect(labelId).toBeTruthy();
    expect(html).toContain(`aria-labelledby="${labelId}"`);
    expect(html).toContain('disabled=""');
  });

  it('controlled checked still wins over defaultChecked', () => {
    const html = renderToStaticMarkup(
      React.createElement(Switch, { checked: false, defaultChecked: true, 'aria-label': '알림' }),
    );
    expect(html).toContain('aria-checked="false"');
    expect(html).not.toContain('atom-switch-row');
  });

  it('clicking toggles internal state only when uncontrolled', () => {
    const src = fs.readFileSync(path.join(process.cwd(), 'components/ui/Switch.tsx'), 'utf-8');
    expect(src).toContain('if (checked === undefined) setUncontrolledChecked(next);');
    expect(src).toContain('onCheckedChange?.(next);');
    expect(src.startsWith("'use client';")).toBe(true);
  });

  it('plan codegen emits a togglable labeled switch, not checked={false}', () => {
    const repo = path.resolve(__dirname, '..');
    const manifest = JSON.parse(fs.readFileSync(path.join(repo, 'atom.manifest.json'), 'utf-8')) as AtomManifest;
    const template = JSON.parse(fs.readFileSync(path.join(repo, 'templates/mobile-detail-form.template.json'), 'utf-8'));
    const { plan, report } = validateCompositionRequest(template, manifest);
    expect(report.ok).toBe(true);
    const code = planToReactCode(plan!, manifest);
    expect(code).toMatch(/<Switch[^>]*label="알림 받기" \/>/);
    expect(code).not.toContain('checked={false}');
  });
});
