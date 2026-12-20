import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Card } from '../components/ui/Card';
import { Container } from '../components/ui/Container';
import { Layout } from '../components/ui/Layout';
import { Sheet } from '../components/ui/Sheet';
import { TokenSelect } from '../components/ui/TokenSelect';
import { planToReactCode } from '../lib/services/planCodegen';
import type { AtomManifest } from '../lib/services/atomManifest';

const REPO = process.cwd();
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf8'),
) as AtomManifest;

/**
 * Pattern audit (2026-12-19): the manifest registers design types for
 * card (outlined/elevated/flat/accent-border), container
 * (boxed/fluid/bordered/centered), layout
 * (stack-vertical/stack-horizontal/grid-3col/app-shell), sheet
 * (bottom-sheet/side-drawer/floating-sheet) and token-select
 * (outlined/filled/subtle), plan validation accepts them and HTML
 * codegen emits atom-<id>--<type> — but none of the five has a
 * componentType prop, so plan React codegen silently dropped the
 * registered type (criteria 1, 2, 3), and most of the emitted HTML
 * classes have no rule in css/base, so the generated HTML rendered
 * unchanged in a consumer project.
 */
describe('manifest type props (card/container/layout/sheet/token-select)', () => {
  it('Card componentType renders the type class', () => {
    const html = renderToStaticMarkup(
      React.createElement(Card as never, { componentType: 'accent-border' }, '내용'),
    );
    expect(html).toContain('atom-card--accent-border');
  });

  it('Container componentType renders the type class', () => {
    const html = renderToStaticMarkup(
      React.createElement(Container as never, { componentType: 'fluid' }, '내용'),
    );
    expect(html).toContain('atom-container--fluid');
  });

  it('Layout componentType renders the type class', () => {
    const html = renderToStaticMarkup(
      React.createElement(Layout as never, { componentType: 'grid-3col' }, '내용'),
    );
    expect(html).toContain('atom-layout--grid-3col');
  });

  it('Sheet componentType side-drawer renders the side panel', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        Sheet as never,
        { componentType: 'side-drawer', isOpen: true, title: '상세' },
        '내용',
      ),
    );
    expect(html).toContain('atom-sheet--side-drawer');
    expect(html).toContain('atom-sheet-panel-side');
  });

  it('TokenSelect componentType renders the type class', () => {
    const html = renderToStaticMarkup(
      React.createElement(TokenSelect as never, {
        componentType: 'filled',
        options: [],
        'aria-label': '토큰',
      }),
    );
    expect(html).toContain('atom-token-select--filled');
  });

  it('plan React codegen keeps the type as componentType', () => {
    const code = planToReactCode(
      {
        id: 'type-props',
        root: { component: 'layout', props: { type: 'app-shell' }, children: [
          { component: 'container', props: { type: 'boxed' }, children: [
            { component: 'card', props: { type: 'outlined' }, children: [
              { component: 'token-select', props: { type: 'subtle', label: '토큰' } },
            ] },
            { component: 'sheet', props: { type: 'floating-sheet', title: '상세' } },
          ] },
        ] },
      } as never,
      manifest,
    );
    expect(code).toContain('componentType="app-shell"');
    expect(code).toContain('componentType="boxed"');
    expect(code).toContain('componentType="outlined"');
    expect(code).toContain('componentType="subtle"');
    expect(code).toContain('componentType="floating-sheet"');
  });

  it('css/base ships rules for the emitted type classes', () => {
    const layout = fs.readFileSync(path.join(REPO, 'css/base/layout.css'), 'utf8');
    const surfaces = fs.readFileSync(path.join(REPO, 'css/base/surfaces.css'), 'utf8');
    const forms = fs.readFileSync(path.join(REPO, 'css/base/forms.css'), 'utf8');
    expect(surfaces).toContain('.atom-card--outlined');
    expect(surfaces).toContain('.atom-card--accent-border');
    expect(layout).toContain('.atom-container--fluid');
    expect(layout).toContain('.atom-container--bordered');
    expect(surfaces).toContain('.atom-layout--grid-3col');
    expect(surfaces).toContain('.atom-layout--app-shell');
    expect(surfaces).toContain('.atom-sheet--floating-sheet');
    expect(forms).toContain('.atom-token-select--filled');
  });
});
