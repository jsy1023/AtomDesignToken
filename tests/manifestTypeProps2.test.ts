import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { ThemeSwitcher } from '../components/ui/ThemeSwitcher';
import { Tree } from '../components/ui/Tree';
import { planToReactCode } from '../lib/services/planCodegen';
import type { AtomManifest } from '../lib/services/atomManifest';

const REPO = process.cwd();
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf8'),
) as AtomManifest;

/**
 * Pattern audit (2026-12-19, type axis round 2): the manifest registers
 * design types for input (outlined/filled/underlined), badge (solid),
 * tree (directory) and theme-switcher (standard), plan validation
 * accepts them and HTML codegen emits atom-<id>--<type> — but Input and
 * Badge only echo componentType into data-type (no class, no css/base
 * rule), and Tree/ThemeSwitcher have no componentType prop at all, so
 * plan React codegen silently dropped their registered type
 * (criteria 1, 2, 3) and the emitted HTML classes rendered unchanged
 * in a consumer project.
 */
describe('manifest type props round 2 (input/badge/tree/theme-switcher)', () => {
  it('Input componentType renders the type class', () => {
    const html = renderToStaticMarkup(
      React.createElement(Input as never, { componentType: 'underlined', 'aria-label': '이름' }),
    );
    expect(html).toContain('atom-input--underlined');
  });

  it('Badge componentType solid renders the type class', () => {
    const html = renderToStaticMarkup(
      React.createElement(Badge as never, { componentType: 'solid', variant: 'success' }, '완료'),
    );
    expect(html).toContain('atom-badge--solid');
  });

  it('Tree componentType directory renders the type class', () => {
    const html = renderToStaticMarkup(
      React.createElement(Tree as never, {
        componentType: 'directory',
        data: [{ id: 'src', label: 'src', children: [{ id: 'index', label: 'index.ts' }] }],
      }),
    );
    expect(html).toContain('atom-tree--directory');
  });

  it('ThemeSwitcher componentType standard renders the type class', () => {
    const html = renderToStaticMarkup(
      React.createElement(ThemeSwitcher as never, { componentType: 'standard' }),
    );
    expect(html).toContain('atom-theme-switcher--standard');
  });

  it('plan React codegen keeps the type as componentType', () => {
    const code = planToReactCode(
      {
        id: 'type-props-2',
        root: { component: 'layout', props: {}, children: [
          { component: 'input', props: { type: 'filled', label: '이름' } },
          { component: 'badge', props: { type: 'solid', children: '완료' } },
          { component: 'tree', props: { type: 'directory', data: 'src' } },
          { component: 'theme-switcher', props: { type: 'standard' } },
        ] },
      } as never,
      manifest,
    );
    expect(code).toContain('componentType="filled"');
    expect(code).toContain('componentType="solid"');
    expect(code).toContain('componentType="directory"');
    expect(code).toContain('componentType="standard"');
  });

  it('css/base ships rules for the emitted type classes', () => {
    const forms = fs.readFileSync(path.join(REPO, 'css/base/forms.css'), 'utf8');
    const surfaces = fs.readFileSync(path.join(REPO, 'css/base/surfaces.css'), 'utf8');
    expect(forms).toContain('.atom-input--outlined');
    expect(forms).toContain('.atom-input--filled');
    expect(forms).toContain('.atom-input--underlined');
    expect(surfaces).toContain('.atom-badge--solid');
    expect(surfaces).toContain('.atom-tree--directory');
    expect(surfaces).toContain('.atom-theme-switcher--standard');
  });
});
