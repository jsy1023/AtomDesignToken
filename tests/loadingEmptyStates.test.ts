import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Select } from '../components/ui/Select';
import { Combobox } from '../components/ui/Combobox';
import { Chart } from '../components/ui/Chart';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;
const source = (file: string) => fs.readFileSync(path.join(REPO, file), 'utf-8');

// Pattern audit (loading/empty consistency): Chart had loading+empty,
// Combobox/CommandPalette had emptyText, but Select opened an empty
// listbox with no message at all, neither Select nor Combobox could say
// "options are loading" (the normal async-fetch state), Combobox's
// emptyText was missing from the manifest so plans could not set it, and
// Chart's loading/empty strings could not be overridden.
describe('loading/empty states for async option & data components', () => {
  it('Select announces busy while loading', () => {
    const html = renderToStaticMarkup(
      React.createElement(Select, { options: [], loading: true } as never),
    );
    expect(html).toContain('aria-busy="true"');
  });

  it('Combobox announces busy while loading', () => {
    const html = renderToStaticMarkup(
      React.createElement(Combobox, { options: [], loading: true } as never),
    );
    expect(html).toContain('aria-busy="true"');
  });

  it('Select/Combobox menus render loading and empty rows', () => {
    const select = source('components/ui/Select.tsx');
    expect(select).toContain('atom-select-loading');
    expect(select).toContain('atom-select-empty');
    const combobox = source('components/ui/Combobox.tsx');
    expect(combobox).toContain('atom-combobox-loading');
  });

  it('Chart loading/empty text is overridable', () => {
    const loading = renderToStaticMarkup(
      React.createElement(Chart, { data: [], loading: true, loadingText: '집계 중' } as never),
    );
    expect(loading).toContain('집계 중');
    const empty = renderToStaticMarkup(
      React.createElement(Chart, { data: [], emptyText: '아직 매출이 없습니다' } as never),
    );
    expect(empty).toContain('아직 매출이 없습니다');
  });

  it('registers loading/emptyText/loadingText in the manifest', () => {
    for (const id of ['select', 'combobox', 'chart']) {
      const props = manifest.components.find((c) => c.id === id)?.props ?? [];
      expect(props, id).toEqual(
        expect.arrayContaining(['loading', 'emptyText', 'loadingText']),
      );
    }
  });

  it('plan validation accepts boolean loading and rejects string loading', () => {
    const ok = validateCompositionRequest(
      {
        id: 'p',
        root: {
          component: 'container',
          children: [
            { component: 'select', props: { label: '담당자', loading: true, emptyText: '담당자 없음' } },
            { component: 'chart', props: { loading: true, loadingText: '집계 중' } },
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
          children: [{ component: 'select', props: { loading: 'true' } }],
        },
      },
      manifest,
    );
    expect(bad.report.ok).toBe(false);
    expect(bad.report.errors.length).toBeGreaterThan(0);
  });

  it('React codegen carries loading/empty props through', () => {
    const code = planToReactCode({
      id: 'p',
      root: {
        component: 'container',
        children: [
          { component: 'combobox', props: { label: '도시', loading: true, emptyText: '도시 없음', loadingText: '도시 불러오는 중' } },
        ],
      },
    } as never, manifest);
    expect(code).toContain('loading={true}');
    expect(code).toContain('emptyText="도시 없음"');
    expect(code).toContain('loadingText="도시 불러오는 중"');
  });

  it('HTML codegen marks busy and shows the empty/loading option', () => {
    const empty = planToHtmlCode({
      id: 'p',
      root: {
        component: 'container',
        children: [
          { component: 'select', props: { label: '담당자', emptyText: '담당자 없음' } },
        ],
      },
    } as never, manifest);
    expect(empty).toContain('담당자 없음');
    const loading = planToHtmlCode({
      id: 'p',
      root: {
        component: 'container',
        children: [
          { component: 'select', props: { label: '담당자', loading: true, loadingText: '담당자 불러오는 중' } },
          { component: 'chart', props: { loading: true, loadingText: '집계 중' } },
        ],
      },
    } as never, manifest);
    expect(loading).toContain('aria-busy="true"');
    expect(loading).toContain('담당자 불러오는 중');
    expect(loading).toContain('집계 중');
  });
});
