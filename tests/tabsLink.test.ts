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

// Pattern audit (tab links): every other navigation surface gained link
// rendering (Button/Card/Pagination/BottomNav/Sidebar/DropdownMenu/
// CommandPalette/Badge/Avatar/Stepper/Tree), but TabsTrigger was a plain
// <button>. Settings/account tabs are page navigation, yet they could not
// middle-click, copy a link, or be crawled, and a plan could not express
// a tab URL at all (slash-separated labels also break on href slashes).
const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

const plan = (children: string) => ({
  title: 'settings tabs',
  root: { component: 'tabs', props: { children } },
});

describe('TabsTrigger links', () => {
  it('renders an anchor tab for href, a button otherwise', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        Tabs,
        { defaultValue: 'profile' },
        React.createElement(
          TabsList,
          null,
          React.createElement(TabsTrigger, { value: 'profile', href: '/settings/profile' } as never, '프로필'),
          React.createElement(TabsTrigger, { value: 'security' }, '보안'),
        ),
      ),
    );
    expect(html).toContain('<a ');
    expect(html).toContain('href="/settings/profile"');
    expect(html).toContain('role="tab"');
    expect(html).toContain('aria-selected="true"');
    expect(html).toContain('<button');
    // Link tabs are navigation: each stays in the tab order.
    expect(html).toContain('tabindex="0"');
  });

  it('_blank merges noopener noreferrer, disabled drops href', () => {
    const blank = renderToStaticMarkup(
      React.createElement(TabsTrigger, { value: 'docs', href: 'https://example.com', target: '_blank', rel: 'nofollow' } as never, '문서'),
    );
    expect(blank).toContain('target="_blank"');
    expect(blank).toContain('rel="nofollow noopener noreferrer"');
    const disabled = renderToStaticMarkup(
      React.createElement(TabsTrigger, { value: 'billing', href: '/billing', disabled: true } as never, '결제'),
    );
    expect(disabled).not.toContain('href="/billing"');
    expect(disabled).toContain('aria-disabled="true"');
    expect(disabled).toContain('tabindex="-1"');
  });

  it('arrow keys move focus without navigating link tabs', () => {
    const src = fs.readFileSync(path.join(REPO, 'components/ui/Tabs.tsx'), 'utf-8');
    // Automatic activation would navigate on every arrow press; link
    // tabs only receive focus, Enter/click follows the href.
    expect(src).toContain("tagName !== 'A'");
    expect(src).toContain('[aria-disabled="true"]');
  });

  it('plan spelling carries href in brackets (slashes stay separators)', () => {
    const parsed = parsePlanTabLabels('프로필[/settings/profile] / 보안[/settings/security] / disabled:결제[/billing]');
    expect(parsed.error).toBeNull();
    expect(parsed.tabs).toEqual([
      { label: '프로필', href: '/settings/profile' },
      { label: '보안', href: '/settings/security' },
      { label: '결제', href: '/billing', disabled: true },
    ]);
    // Plain labels keep their meaning, brackets in a label need an href.
    expect(parsePlanTabLabels('전체 / 진행 중').tabs).toEqual([{ label: '전체' }, { label: '진행 중' }]);
    expect(parsePlanTabLabels('프로필[] / 보안').error).toContain('href');
    expect(parsePlanTabLabels('[/settings] / 보안').error).toContain('empty');
  });

  it('validation accepts link tabs and rejects an empty href', () => {
    expect(validateCompositionRequest(plan('프로필[/settings/profile] / 보안'), manifest).report.errors).toEqual([]);
    const bad = validateCompositionRequest(plan('프로필[] / 보안'), manifest);
    expect(bad.report.errors.length).toBeGreaterThan(0);
    expect(JSON.stringify(bad.report.errors)).toContain('href');
  });

  it('React and HTML codegen emit real anchors', () => {
    const { plan: validated } = validateCompositionRequest(plan('프로필[/settings/profile] / 보안'), manifest);
    const react = planToReactCode(validated!, manifest);
    expect(react).toContain('<TabsTrigger value="tab-1" href="/settings/profile">프로필</TabsTrigger>');
    expect(react).toContain('<TabsTrigger value="tab-2">보안</TabsTrigger>');
    const { plan: validatedHtml } = validateCompositionRequest(plan('프로필[/settings/profile] / disabled:결제[/billing]'), manifest);
    const html = planToHtmlCode(validatedHtml!, manifest);
    expect(html).toContain('<a class="atom-tabs-trigger atom-tabs-trigger-active" role="tab" aria-selected="true" href="/settings/profile">프로필</a>');
    expect(html).not.toContain('href="/billing"');
    expect(html).toContain('aria-disabled="true"');
  });

  it('anchor tabs lose the underline in base and bundle CSS', () => {
    for (const file of ['css/base/surfaces.css', 'css/atom-ui.css']) {
      const css = fs.readFileSync(path.join(REPO, file), 'utf-8');
      expect(css, file).toContain('a.atom-tabs-trigger');
    }
  });
});
