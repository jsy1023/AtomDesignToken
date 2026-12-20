import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Container } from '../components/ui/Container';
import { Layout } from '../components/ui/Layout';
import { Avatar } from '../components/ui/Avatar';
import { Input } from '../components/ui/Input';
import { Skeleton } from '../components/ui/Skeleton';
import { planToReactCode } from '../lib/services/planCodegen';
import type { AtomManifest } from '../lib/services/atomManifest';

const REPO = process.cwd();
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf8'),
) as AtomManifest;

/**
 * Pattern audit (2026-12-19, second bundle): the manifest registers
 * variants for container (standard/surface/compact), layout
 * (balanced/dense/spacious), avatar (circle/rounded-square), input
 * (standard/pill-search) and skeleton (default/circle), plan validation
 * accepts them and HTML codegen emits atom-<id>--<variant> — but the
 * React components have no variant prop (input only has the separate
 * `variable` prop, skeleton only the `circle` boolean), so plan React
 * codegen silently dropped the variant (criteria 1, 2, 3). The scoped
 * token vars those classes set also had no consuming rule in css/base,
 * so hand-adding the class changed nothing in a consumer project.
 */
describe('manifest variant props (container/layout/avatar/input/skeleton)', () => {
  it('Container variant renders the variant class', () => {
    const html = renderToStaticMarkup(
      React.createElement(Container as never, { variant: 'surface' }, '내용'),
    );
    expect(html).toContain('atom-container--surface');
  });

  it('Layout variant renders the variant class', () => {
    const html = renderToStaticMarkup(
      React.createElement(Layout as never, { variant: 'dense' }, '내용'),
    );
    expect(html).toContain('atom-layout--dense');
  });

  it('Avatar variant renders the variant class', () => {
    const html = renderToStaticMarkup(
      React.createElement(Avatar as never, { variant: 'rounded-square', fallback: '정' }),
    );
    expect(html).toContain('atom-avatar--rounded-square');
  });

  it('Input variant renders the variant class', () => {
    const html = renderToStaticMarkup(
      React.createElement(Input as never, { variant: 'pill-search', 'aria-label': '검색' }),
    );
    expect(html).toContain('atom-input--pill-search');
  });

  it('Skeleton variant renders the variant class', () => {
    const html = renderToStaticMarkup(
      React.createElement(Skeleton as never, { variant: 'circle' }),
    );
    expect(html).toContain('atom-skeleton--circle');
  });

  it('plan React codegen keeps the variant instead of dropping it', () => {
    const code = planToReactCode(
      {
        id: 'variant-props-2',
        root: { component: 'container', props: { variant: 'compact' }, children: [
          { component: 'layout', props: { variant: 'spacious' }, children: [
            { component: 'avatar', props: { variant: 'rounded-square', fallback: '정' } },
            { component: 'input', props: { variant: 'pill-search', label: '검색' } },
            { component: 'skeleton', props: { variant: 'circle' } },
          ] },
        ] },
      } as never,
      manifest,
    );
    expect(code).toContain('variant="compact"');
    expect(code).toContain('variant="spacious"');
    expect(code).toContain('variant="rounded-square"');
    expect(code).toContain('variant="pill-search"');
    expect(code).toContain('variant="circle"');
  });

  it('css/base consumes the scoped variant token vars', () => {
    const forms = fs.readFileSync(path.join(REPO, 'css/base/forms.css'), 'utf8');
    const surfaces = fs.readFileSync(path.join(REPO, 'css/base/surfaces.css'), 'utf8');
    const layout = fs.readFileSync(path.join(REPO, 'css/base/layout.css'), 'utf8');
    expect(layout).toContain('var(--atom-container-surface-background');
    expect(surfaces).toContain('var(--atom-layout-dense-gap');
    expect(surfaces).toContain('var(--atom-avatar-rounded-square-borderRadius');
    expect(forms).toContain('var(--atom-input-pill-search-borderRadius');
    expect(surfaces).toContain('var(--atom-skeleton-circle-borderRadius');
  });
});
