import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToVueCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (pagination HTML/Vue): the pageHrefTemplate branch renders
// prev/next with locale labels, but the default branch rendered only bare
// page anchors — no prev/next, no per-page aria-label, and every page
// (a 1,000-page plan emitted 1,000 anchors) instead of the React
// component's windowed items with ellipsis. React without getPageHref is
// button mode, so the static default is buttons, not href="#" anchors.
const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

function htmlFor(props: Record<string, unknown>): string {
  const { plan, report } = validateCompositionRequest(
    { title: '목록', root: { component: 'pagination', props } },
    manifest,
  );
  expect(report.errors).toEqual([]);
  return planToHtmlCode(plan!, manifest);
}

describe('pagination HTML/Vue window', () => {
  it('default mode renders prev/next buttons with page labels', () => {
    const html = htmlFor({ totalPages: 5, currentPage: 3 });
    expect(html).toContain('aria-label="이전 페이지"');
    expect(html).toContain('aria-label="다음 페이지"');
    expect(html).toContain('aria-label="3 페이지"');
    expect(html).toContain('<button type="button" class="atom-pagination-btn atom-pagination-active" aria-current="page" aria-label="3 페이지">3</button>');
    expect(html).not.toContain('href="#"');
  });

  it('disables prev on the first page and next on the last', () => {
    expect(htmlFor({ totalPages: 5, currentPage: 1 })).toContain('aria-label="이전 페이지" disabled');
    expect(htmlFor({ totalPages: 5, currentPage: 5 })).toContain('aria-label="다음 페이지" disabled');
  });

  it('windows large totals with ellipsis in both modes', () => {
    const plain = htmlFor({ totalPages: 1000, currentPage: 500 });
    expect(plain).toContain('atom-pagination-ellipsis');
    expect(plain).toContain('>499</button>');
    expect(plain).not.toContain('>250</button>');
    const linked = htmlFor({ totalPages: 1000, currentPage: 500, pageHrefTemplate: '/posts?page={page}' });
    expect(linked).toContain('atom-pagination-ellipsis');
    expect(linked).toContain('href="/posts?page=499"');
    expect(linked).not.toContain('page=250');
  });

  it('vue output carries the same prev/next controls', () => {
    const { plan, report } = validateCompositionRequest(
      { title: '목록', root: { component: 'pagination', props: { totalPages: 5, currentPage: 3 } } },
      manifest,
    );
    expect(report.errors).toEqual([]);
    const vue = planToVueCode(plan!, manifest);
    expect(vue).toContain('이전 페이지');
    expect(vue).toContain('다음 페이지');
  });
});
