import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Button } from '../components/ui/Button';
import type { AtomManifest } from '../lib/services/atomManifest';
import { COMPONENT_CONTENT_PROPS } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (link CTA): the most common button on a landing screen
// navigates ("빠른 시작 →" /guide, external docs), but Button could only
// render a <button>. Callers had to nest <a><Button/></a> (interactive
// content inside interactive content) or hand-roll an anchor that drifts
// from the button styles, and a plan could not express a navigation CTA
// at all — the generated screen had a dead button.
const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

describe('Button as a link CTA', () => {
  it('renders an anchor with button styling when href is set', () => {
    const html = renderToStaticMarkup(
      React.createElement(Button, { href: '/guide' } as never, '빠른 시작'),
    );
    expect(html).toContain('<a ');
    expect(html).toContain('href="/guide"');
    expect(html).toContain('atom-btn');
    expect(html).not.toContain('<button');
    expect(html).not.toContain('type=');
  });

  it('adds noopener noreferrer for target=_blank, merging caller rel', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        Button,
        { href: 'https://example.com/docs', target: '_blank', rel: 'nofollow' } as never,
        '문서',
      ),
    );
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="nofollow noopener noreferrer"');
  });

  it('disabled/loading link is not navigable or focusable', () => {
    for (const props of [{ disabled: true }, { loading: true }]) {
      const html = renderToStaticMarkup(
        React.createElement(Button, { href: '/guide', ...props } as never, '빠른 시작'),
      );
      expect(html).not.toContain('href=');
      expect(html).toContain('aria-disabled="true"');
      expect(html).toContain('tabindex="-1"');
    }
  });

  it('manifest exposes href/target/rel and plans validate + codegen them', () => {
    expect(COMPONENT_CONTENT_PROPS.button).toEqual(
      expect.arrayContaining(['href', 'target', 'rel']),
    );
    const { plan, report } = validateCompositionRequest(
      {
        root: {
          component: 'button',
          props: { children: '문서', href: 'https://example.com', target: '_blank' },
        },
      },
      manifest,
    );
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    const react = planToReactCode(plan!, manifest);
    expect(react).toContain('href="https://example.com"');
    expect(react).toContain('target="_blank"');
    const html = planToHtmlCode(plan!, manifest);
    expect(html).toContain('<a ');
    expect(html).toContain('href="https://example.com"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).not.toContain('<button');
  });

  it('rejects submit/reset/name/form combined with href, and bad target', () => {
    for (const props of [
      { children: '저장', href: '/x', buttonType: 'submit' },
      { children: '저장', href: '/x', name: 'save' },
      { children: '저장', href: '/x', form: 'login' },
      { children: '문서', href: '/x', target: '_blnak' },
      { children: '문서', target: '_blank' },
    ]) {
      const { report } = validateCompositionRequest(
        { root: { component: 'button', props } },
        manifest,
      );
      expect(report.ok, JSON.stringify(props)).toBe(false);
    }
  });

  it('HTML codegen drops href for a disabled link button', () => {
    const { plan, report } = validateCompositionRequest(
      {
        root: {
          component: 'button',
          props: { children: '빠른 시작', href: '/guide', disabled: true },
        },
      },
      manifest,
    );
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    const html = planToHtmlCode(plan!, manifest);
    expect(html).toContain('<a ');
    expect(html).not.toContain('href=');
    expect(html).toContain('aria-disabled="true"');
  });
});
