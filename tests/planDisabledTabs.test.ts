import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Tabs, TabsList, TabsTrigger } from '../components/ui/Tabs';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';
import { parsePlanTabLabels } from '../packages/figma-plugin/src/planOptions';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

// Pattern audit (disabled tabs): every items/options component takes a
// per-item `disabled:` plan prefix, but Tabs labels are slash-separated
// children ("전체 / 진행 중 / 완료") with no such spelling — a plan that
// wrote "disabled:완료" rendered the literal text "disabled:완료" as a
// tappable tab, and generated code always opened on tab-1 even when the
// first tab was meant to be unavailable.
function planOf(children: string) {
  return validateCompositionRequest(
    { id: 'disabled-tabs', root: { component: 'tabs', props: { children } } },
    manifest,
  );
}

describe('disabled tabs in plans', () => {
  it('parser reads the disabled: prefix and keeps plain labels unchanged', () => {
    expect(parsePlanTabLabels('전체 / disabled:완료').tabs).toEqual([
      { label: '전체' },
      { label: '완료', disabled: true },
    ]);
    expect(parsePlanTabLabels('disabled: / 진행 중').error).toBeTruthy();
    expect(parsePlanTabLabels('disabled:전체 / disabled:완료').error).toContain('disabled');
  });

  it('React code disables the tab and opens on the first enabled tab', () => {
    const { plan, report } = planOf('disabled:전체 / 진행 중 / 완료');
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    const code = planToReactCode(plan!, manifest);
    expect(code).toContain('defaultValue="tab-2"');
    expect(code).toContain('<TabsTrigger value="tab-1" disabled>전체</TabsTrigger>');
    expect(code).not.toContain('disabled:전체');
  });

  it('HTML code marks the first enabled tab selected and disables the rest', () => {
    const { plan, report } = planOf('disabled:전체 / 진행 중 / disabled:완료');
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    const html = planToHtmlCode(plan!, manifest);
    expect(html).toMatch(/<button class="atom-tabs-trigger atom-tabs-trigger-inactive" type="button" role="tab" aria-selected="false" disabled>전체<\/button>/);
    expect(html).toMatch(/<button class="atom-tabs-trigger atom-tabs-trigger-active" type="button" role="tab" aria-selected="true">진행 중<\/button>/);
    expect(html).toMatch(/<button class="atom-tabs-trigger atom-tabs-trigger-inactive" type="button" role="tab" aria-selected="false" disabled>완료<\/button>/);
  });

  it('validation rejects an empty disabled label and an all-disabled tablist', () => {
    expect(planOf('disabled: / 진행 중').report.ok).toBe(false);
    const all = planOf('disabled:전체 / disabled:완료');
    expect(all.report.ok).toBe(false);
    expect(JSON.stringify(all.report.errors)).toContain('disabled');
  });

  it('a disabled TabsTrigger is not a tab stop', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        Tabs,
        { defaultValue: 'all' },
        React.createElement(
          TabsList,
          null,
          React.createElement(TabsTrigger, { value: 'all', disabled: true }, '전체'),
          React.createElement(TabsTrigger, { value: 'open' }, '진행 중'),
        ),
      ),
    );
    const tag = html.match(/<button[^>]*>전체<\/button>/)?.[0] ?? '';
    expect(tag).toContain('disabled=""');
    expect(tag).toContain('tabindex="-1"');
  });
});
