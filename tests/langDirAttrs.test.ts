import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Accordion } from '../components/ui/Accordion';
import { Calendar } from '../components/ui/Calendar';
import { Modal } from '../components/ui/Modal';
import { Pagination } from '../components/ui/Pagination';
import { Select } from '../components/ui/Select';
import { Tree } from '../components/ui/Tree';
import { pickDataAttrs } from '../components/ui/dataAttrs';
import fs from 'fs';
import path from 'path';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (lang/dir passthrough): HTML-spreading components accept
// lang/dir, and the locale prop localizes internal strings, but the
// named-prop display/nav/overlay components dropped lang/dir entirely.
// A Japanese Calendar inside a Korean page kept locale="ja" labels yet
// no lang="ja" on the root, so screen readers pronounced it with Korean
// rules and font fallback/hyphenation followed the page language; an
// embedded RTL quote could not set dir="rtl" either. Plans rejected
// lang/dir as unknown props on every component.
const LANG_DIR: Array<[string, React.ReactElement]> = [
  ['Accordion', React.createElement(Accordion, { items: [{ id: 'a', title: '제목', content: '본문' }], lang: 'ja', dir: 'ltr' })],
  ['Calendar', React.createElement(Calendar, { lang: 'ja', dir: 'ltr' })],
  ['Pagination', React.createElement(Pagination, { totalPages: 3, lang: 'en', dir: 'ltr' })],
  ['Tree', React.createElement(Tree, { data: [{ id: 'a', label: 'ノード' }], lang: 'ja', dir: 'ltr' })],
  ['Modal', React.createElement(Modal, { isOpen: true, title: '제목', lang: 'ja', dir: 'ltr', children: '본문' })],
  ['Select', React.createElement(Select, { options: [{ value: 'a', label: 'A' }], lang: 'en', dir: 'rtl' })],
];

describe('lang/dir reach the root element', () => {
  it.each(LANG_DIR)('%s renders lang and dir once', (_name, element) => {
    const html = renderToStaticMarkup(element);
    expect(html.match(/lang="(ja|en)"/g)).toHaveLength(1);
    expect(html.match(/dir="(ltr|rtl)"/g)).toHaveLength(1);
  });

  it('pickDataAttrs forwards lang/dir but never handlers or title', () => {
    expect(pickDataAttrs({
      lang: 'ja',
      dir: 'rtl',
      onClick: () => {},
      title: 'x',
    })).toEqual({ lang: 'ja', dir: 'rtl' });
  });

  it('a plan can set lang/dir and both codegens keep them', () => {
    const manifest = JSON.parse(
      fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
    ) as AtomManifest;
    const { plan, report } = validateCompositionRequest(
      { root: { component: 'calendar', props: { lang: 'ja-JP', dir: 'ltr' } } },
      manifest,
    );
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    expect(planToReactCode(plan!, manifest)).toContain('lang="ja-JP"');
    expect(planToReactCode(plan!, manifest)).toContain('dir="ltr"');
    const html = planToHtmlCode(plan!, manifest);
    expect(html).toContain('lang="ja-JP"');
    expect(html).toContain('dir="ltr"');
  });

  it('a plan rejects an invalid dir and a malformed lang', () => {
    const manifest = JSON.parse(
      fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
    ) as AtomManifest;
    const badDir = validateCompositionRequest(
      { root: { component: 'calendar', props: { dir: 'sideways' } } },
      manifest,
    );
    expect(badDir.report.ok).toBe(false);
    const badLang = validateCompositionRequest(
      { root: { component: 'calendar', props: { lang: 'not a lang!' } } },
      manifest,
    );
    expect(badLang.report.ok).toBe(false);
  });
});
