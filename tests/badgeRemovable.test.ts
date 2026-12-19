import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Badge } from '../components/ui/Badge';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (removable badge): Alert/Toast have onClose and the form
// family has clearable, but Badge had no remove affordance. Filter chips
// and selected tags are core badge use, yet users had to hand-roll a raw
// button beside the badge (or abandon it), and a plan could not express
// a removable chip at all.
const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

describe('Badge removable chip', () => {
  it('renders a remove button with a locale aria-label when onRemove is set', () => {
    const html = renderToStaticMarkup(
      React.createElement(Badge, { onRemove: () => {} } as never, 'React'),
    );
    expect(html).toContain('atom-badge-remove');
    expect(html).toContain('type="button"');
    expect(html).toContain('aria-label="React 제거"');
  });

  it('removeLabel and locale override the aria-label', () => {
    const en = renderToStaticMarkup(
      React.createElement(Badge, { onRemove: () => {}, locale: 'en' } as never, 'React'),
    );
    expect(en).toContain('aria-label="Remove React"');
    const custom = renderToStaticMarkup(
      React.createElement(Badge, { onRemove: () => {}, removeLabel: '필터 해제' } as never, 'React'),
    );
    expect(custom).toContain('aria-label="필터 해제"');
  });

  it('href + onRemove keeps the button outside the anchor (no nested interactive)', () => {
    const html = renderToStaticMarkup(
      React.createElement(Badge, { href: '/topics/react', onRemove: () => {} } as never, 'React'),
    );
    expect(html).toContain('href="/topics/react"');
    expect(html).toContain('atom-badge-remove');
    // The anchor must close before the remove button starts.
    expect(html.indexOf('</a>')).toBeLessThan(html.indexOf('atom-badge-remove'));
  });

  it('disabled badge disables the remove button too', () => {
    const html = renderToStaticMarkup(
      React.createElement(Badge, { onRemove: () => {}, disabled: true } as never, 'React'),
    );
    expect(html).toContain('atom-badge-remove');
    expect(html).toMatch(/atom-badge-remove[^>]*disabled/);
  });

  it('no remove button without onRemove (existing rendering unchanged)', () => {
    const html = renderToStaticMarkup(React.createElement(Badge, { variant: 'success' }, '온라인'));
    expect(html).not.toContain('atom-badge-remove');
  });

  it('plan badge carries removable and codegen emits the remove affordance', () => {
    const { plan, report } = validateCompositionRequest(
      {
        title: '필터',
        root: {
          component: 'badge',
          props: { children: 'React', removable: true, removeLabel: 'React 필터 해제' },
        },
      },
      manifest,
    );
    expect(report.errors).toEqual([]);
    expect(plan).not.toBeNull();
    const react = planToReactCode(plan!, manifest);
    expect(react).toContain('onRemove');
    expect(react).toContain('removeLabel="React 필터 해제"');
    const html = planToHtmlCode(plan!, manifest);
    expect(html).toContain('atom-badge-remove');
    expect(html).toContain('aria-label="React 필터 해제"');
  });

  it('plan rejects non-boolean removable and removeLabel without removable', () => {
    const bad = validateCompositionRequest(
      { title: '필터', root: { component: 'badge', props: { children: 'React', removable: 'yes' } } },
      manifest,
    );
    expect(bad.report.errors.length).toBeGreaterThan(0);
    const orphan = validateCompositionRequest(
      { title: '필터', root: { component: 'badge', props: { children: 'React', removeLabel: '해제' } } },
      manifest,
    );
    expect(orphan.report.errors.length).toBeGreaterThan(0);
    expect(orphan.report.errors[0].message).toContain('removable');
  });
});
