// Pattern audit (plan aria-label for link surfaces): button registered
// aria-label, but avatar/card/badge — the other href link surfaces —
// did not, so a plan link whose visible content is only an image,
// initials, or a thumbnail card could not be named for assistive tech
// (validation rejected aria-label), and React Avatar dropped the prop
// entirely (DataAttrs only, pickDataAttrs).
import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { planToHtmlCode, planToReactCode, planToVueCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';
import { Avatar } from '../components/ui/Avatar';
import type { AtomManifest } from '../lib/services/atomManifest';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

function validPlan() {
  const { plan, report } = validateCompositionRequest({
    id: 'link-names-demo',
    name: 'Link names demo',
    root: {
      component: 'section',
      props: { 'aria-label': '목록' },
      children: [
        { component: 'avatar', props: { href: '/users/kim', fallback: '김', 'aria-label': '김수영 프로필' } },
        { component: 'card', props: { href: '/posts/1', 'aria-label': '첫 글 상세' }, children: [{ component: 'text', props: { children: '첫 글' } }] },
        { component: 'badge', props: { href: '/tags/design', children: '디자인', 'aria-label': '디자인 태그 글 목록' } },
      ],
    },
  }, manifest);
  expect(report.errors).toEqual([]);
  return plan!;
}

describe('plan aria-label names link surfaces in every codegen format', () => {
  it('react passes the names through', () => {
    const code = planToReactCode(validPlan(), manifest);
    for (const name of ['김수영 프로필', '첫 글 상세', '디자인 태그 글 목록']) {
      expect(code).toContain(`aria-label="${name}"`);
    }
  });

  it.each([
    ['html', planToHtmlCode],
    ['vue', planToVueCode],
  ] as const)('%s puts the names on the anchor', (_format, emit) => {
    const code = emit(validPlan(), manifest);
    expect(code).toMatch(/<a[^>]*href="\/users\/kim"[^>]*aria-label="김수영 프로필"|<a[^>]*aria-label="김수영 프로필"[^>]*href="\/users\/kim"/);
    expect(code).toMatch(/<a[^>]*href="\/posts\/1"[^>]*aria-label="첫 글 상세"|<a[^>]*aria-label="첫 글 상세"[^>]*href="\/posts\/1"/);
    expect(code).toMatch(/<a[^>]*href="\/tags\/design"[^>]*aria-label="디자인 태그 글 목록"|<a[^>]*aria-label="디자인 태그 글 목록"[^>]*href="\/tags\/design"/);
  });

  it('react Avatar link takes aria-label', () => {
    const html = renderToStaticMarkup(
      React.createElement(Avatar, { href: '/users/kim', fallback: '김', 'aria-label': '김수영 프로필' } as never),
    );
    expect(html).toMatch(/<a[^>]*aria-label="김수영 프로필"/);
  });
});
