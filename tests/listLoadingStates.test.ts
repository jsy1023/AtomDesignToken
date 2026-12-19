import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DropdownMenu } from '../components/ui/DropdownMenu';
import { TokenSelect } from '../components/ui/TokenSelect';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;
const source = (file: string) => fs.readFileSync(path.join(REPO, file), 'utf-8');

// Pattern audit (loading/empty consistency, round 2): Select, Combobox,
// Chart, Tree, Table, Accordion and CommandPalette can all say "loading"
// while their async data is in flight, but TokenSelect and DropdownMenu
// only had emptyText — a token list or menu still being fetched rendered
// as "nothing here", so users read a slow load as an empty result and
// screen readers got no busy signal at all.
describe('loading states for TokenSelect and DropdownMenu', () => {
  it('TokenSelect announces busy while loading', () => {
    const html = renderToStaticMarkup(
      React.createElement(TokenSelect, { options: [], loading: true } as never),
    );
    expect(html).toContain('aria-busy="true"');
  });

  it('DropdownMenu announces busy and shows the loading row instead of empty', () => {
    const html = renderToStaticMarkup(
      React.createElement(DropdownMenu, {
        trigger: '계정',
        items: [],
        defaultOpen: true,
        loading: true,
        loadingText: '메뉴 불러오는 중',
      } as never),
    );
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('atom-dropdown-loading');
    expect(html).toContain('메뉴 불러오는 중');
    expect(html).not.toContain('atom-dropdown-empty');
  });

  it('TokenSelect popover renders a loading row, not the empty message', () => {
    const tokenSelect = source('components/ui/TokenSelect.tsx');
    expect(tokenSelect).toContain('atom-token-select-loading');
    expect(tokenSelect).toContain('loadingText ?? labels.optionsLoading');
  });

  it('registers loading/loadingText in the manifest', () => {
    for (const id of ['token-select', 'dropdown-menu']) {
      const props = manifest.components.find((c) => c.id === id)?.props ?? [];
      expect(props, id).toEqual(expect.arrayContaining(['loading', 'loadingText']));
    }
  });

  it('plan validation accepts boolean loading and rejects string loading', () => {
    const ok = validateCompositionRequest(
      {
        id: 'p',
        root: {
          component: 'container',
          children: [
            { component: 'token-select', props: { label: '토큰', loading: true, loadingText: '토큰 불러오는 중' } },
            { component: 'dropdown-menu', props: { trigger: '계정', loading: true } },
          ],
        },
      },
      manifest,
    );
    expect(ok.report.ok, JSON.stringify(ok.report.errors)).toBe(true);
    const bad = validateCompositionRequest(
      {
        id: 'p',
        root: {
          component: 'container',
          children: [{ component: 'dropdown-menu', props: { trigger: '계정', loading: 'true' } }],
        },
      },
      manifest,
    );
    expect(bad.report.ok).toBe(false);
  });

  it('React codegen carries loading props through', () => {
    const code = planToReactCode({
      id: 'p',
      root: {
        component: 'container',
        children: [
          { component: 'token-select', props: { label: '토큰', loading: true, loadingText: '토큰 불러오는 중' } },
          { component: 'dropdown-menu', props: { trigger: '계정', loading: true, loadingText: '메뉴 불러오는 중' } },
        ],
      },
    } as never, manifest);
    expect(code).toContain('loading={true}');
    expect(code).toContain('loadingText="토큰 불러오는 중"');
    expect(code).toContain('loadingText="메뉴 불러오는 중"');
  });

  it('HTML codegen marks busy and shows the loading row', () => {
    const html = planToHtmlCode({
      id: 'p',
      root: {
        component: 'container',
        children: [
          { component: 'token-select', props: { label: '토큰', loading: true, loadingText: '토큰 불러오는 중' } },
          { component: 'dropdown-menu', props: { trigger: '계정', loading: true, loadingText: '메뉴 불러오는 중' } },
        ],
      },
    } as never, manifest);
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('토큰 불러오는 중');
    expect(html).toContain('메뉴 불러오는 중');
  });
});
