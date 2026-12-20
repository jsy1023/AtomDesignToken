import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Offcanvas } from '../components/ui/Offcanvas';
import { Tree } from '../components/ui/Tree';
import { Chart } from '../components/ui/Chart';
import { Sheet } from '../components/ui/Sheet';
import { TokenSelect } from '../components/ui/TokenSelect';
import { planToReactCode } from '../lib/services/planCodegen';
import type { AtomManifest } from '../lib/services/atomManifest';

const REPO = process.cwd();
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf8'),
) as AtomManifest;

/**
 * Pattern audit (2026-12-19, third bundle): the manifest registers
 * variants for offcanvas (right-drawer/left-nav/bottom-sheet/
 * settings-panel), tree (explorer/dark-sidebar), chart
 * (primary/area-volume/success/danger/bar-metric), sheet
 * (bottom-action/side-detail) and token-select (primary/subtle-surface),
 * plan validation accepts them and HTML codegen emits
 * atom-<id>--<variant> — but offcanvas/tree have no variant prop at all,
 * sheet only has the `variable` alias, and chart/token-select variant
 * types use different names (primary/secondary/... and
 * outlined/filled/subtle), so plan React codegen silently dropped the
 * registered names (criteria 1, 2, 3). The scoped token vars those
 * classes set also had no consuming rule in css/base, so hand-adding
 * the class changed nothing in a consumer project.
 */
describe('manifest variant props (offcanvas/tree/chart/sheet/token-select)', () => {
  it('Offcanvas variant renders the variant class and implied placement', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        Offcanvas as never,
        { variant: 'left-nav', isOpen: true, inline: true, title: '메뉴' },
        '내용',
      ),
    );
    expect(html).toContain('atom-offcanvas--left-nav');
  });

  it('Tree variant renders the variant class', () => {
    const html = renderToStaticMarkup(
      React.createElement(Tree as never, {
        variant: 'dark-sidebar',
        data: [{ id: 'a', label: '파일' }],
      }),
    );
    expect(html).toContain('atom-tree--dark-sidebar');
  });

  it('Chart registered variant names render the variant class', () => {
    const html = renderToStaticMarkup(
      React.createElement(Chart as never, {
        variant: 'area-volume',
        data: [{ label: '1월', value: 3 }, { label: '2월', value: 5 }],
      }),
    );
    expect(html).toContain('atom-chart--area-volume');
  });

  it('Sheet variant renders the variant class on the side panel', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        Sheet as never,
        { variant: 'side-detail', isOpen: true, title: '상세' },
        '내용',
      ),
    );
    expect(html).toContain('atom-sheet--side-detail');
    expect(html).toContain('atom-sheet-panel-side');
  });

  it('TokenSelect registered variant names render the variant class', () => {
    const html = renderToStaticMarkup(
      React.createElement(TokenSelect as never, {
        variant: 'subtle-surface',
        options: [],
        'aria-label': '토큰',
      }),
    );
    expect(html).toContain('atom-token-select--subtle-surface');
  });

  it('plan React codegen keeps the variant instead of dropping it', () => {
    const code = planToReactCode(
      {
        id: 'variant-props-3',
        root: { component: 'offcanvas', props: { variant: 'bottom-sheet', title: '필터' }, children: [
          { component: 'tree', props: { variant: 'explorer' } },
          { component: 'chart', props: { variant: 'bar-metric' } },
          { component: 'sheet', props: { variant: 'side-detail', title: '상세' } },
          { component: 'token-select', props: { variant: 'primary', label: '토큰' } },
        ] },
      } as never,
      manifest,
    );
    expect(code).toContain('variant="bottom-sheet"');
    expect(code).toContain('variant="explorer"');
    expect(code).toContain('variant="bar-metric"');
    expect(code).toContain('variant="side-detail"');
    expect(code).toContain('variant="primary"');
  });

  it('css/base consumes the scoped variant token vars', () => {
    const forms = fs.readFileSync(path.join(REPO, 'css/base/forms.css'), 'utf8');
    const surfaces = fs.readFileSync(path.join(REPO, 'css/base/surfaces.css'), 'utf8');
    expect(surfaces).toContain('var(--atom-offcanvas-left-nav-background');
    expect(surfaces).toContain('var(--atom-tree-dark-sidebar-background');
    expect(surfaces).toContain('var(--atom-chart-area-volume-strokeColor');
    expect(surfaces).toContain('var(--atom-sheet-side-detail-background');
    expect(forms).toContain('var(--atom-token-select-subtle-surface-background');
  });
});
