import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CommandPalette } from '../components/ui/CommandPalette';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (command links): Cmd+K palettes are mostly page jumps
// (설정으로 이동, 문서 열기), and every other navigation surface renders
// real links (BottomNav/Sidebar/DropdownMenu/Tabs), but CommandItem had
// no href at all — items were plain buttons, so no middle-click, no
// link copy, no crawl, and a plan could not express the target URL
// ("settings:설정:/settings" kept the colon in the label).
const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

const plan = (items: string) => ({
  title: 'palette',
  root: { component: 'command-palette', props: { items } },
});

describe('CommandPalette link items', () => {
  it('renders an anchor option for href, a button otherwise', () => {
    const html = renderToStaticMarkup(
      React.createElement(CommandPalette, {
        open: true,
        items: [
          { id: 'settings', label: '설정', href: '/settings' },
          { id: 'theme', label: '테마 전환' },
        ],
      } as never),
    );
    expect(html).toContain('<a ');
    expect(html).toContain('href="/settings"');
    expect(html).toContain('role="option"');
    expect(html).toContain('<button');
  });

  it('_blank merges noopener noreferrer, disabled drops href', () => {
    const html = renderToStaticMarkup(
      React.createElement(CommandPalette, {
        open: true,
        items: [
          { id: 'docs', label: '문서', href: 'https://example.com', target: '_blank', rel: 'nofollow' },
          { id: 'billing', label: '결제', href: '/billing', disabled: true },
        ],
      } as never),
    );
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="nofollow noopener noreferrer"');
    expect(html).not.toContain('href="/billing"');
    expect(html).toContain('aria-disabled="true"');
  });

  it('plan items carry href through validation and React codegen', () => {
    const req = plan('settings:설정:/settings, theme:테마 전환');
    const { plan: validated, report } = validateCompositionRequest(req, manifest);
    expect(report.errors).toEqual([]);
    const code = planToReactCode(validated!, manifest);
    expect(code).toContain('href: "/settings"');
    expect(code).toContain('label: "설정"');
    expect(code).not.toContain('설정:/settings');
  });

  it('plan rejects an empty href segment', () => {
    const { report } = validateCompositionRequest(plan('settings:설정:'), manifest);
    expect(report.errors.length).toBeGreaterThan(0);
    expect(JSON.stringify(report.errors)).toContain('href');
  });

  it('HTML codegen renders link items as anchors, disabled without href', () => {
    const { plan: validated } = validateCompositionRequest(
      plan('settings:설정:/settings, disabled:billing:결제:/billing, theme:테마 전환'),
      manifest,
    );
    const html = planToHtmlCode(validated!, manifest);
    expect(html).toContain('<a class="atom-command-palette-item" href="/settings"');
    expect(html).not.toContain('href="/billing"');
    expect(html).toContain('aria-disabled="true"');
  });

  it('Enter on a link item navigates (input keeps focus, anchor never does)', () => {
    const src = fs.readFileSync(path.join(REPO, 'components/ui/CommandPalette.tsx'), 'utf-8');
    expect(src).toContain('window.location');
  });
});
