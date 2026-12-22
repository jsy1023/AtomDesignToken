import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

// Pattern audit (plan href schemes): generated HTML/Vue preserves href
// verbatim, so an AI-authored plan carrying href="javascript:..." became
// a clickable script in the shipped screen. Footer columns were the only
// spelling with a scheme allowlist (and only on the sync branch); the
// direct href prop, breadcrumb label:href, tabs bracket href, tree
// scheme:// href, and pagination pageHrefTemplate all passed validation.
describe('plan href scheme safety', () => {
  const check = (node: Record<string, unknown>) =>
    validateCompositionRequest(
      { id: 'x', root: { component: 'container', children: [node] } },
      manifest,
    ).report;

  it('rejects executable schemes in the direct href prop', () => {
    for (const href of [
      'javascript:alert(1)',
      'JaVaScRiPt:alert(1)',
      '  javascript:alert(1)',
      'java\tscript:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      'vbscript:msgbox(1)',
    ]) {
      const report = check({ component: 'button', props: { href, children: '클릭' } });
      expect(report.ok, href).toBe(false);
    }
  });

  it('rejects executable schemes in breadcrumb, tabs, footer, tree, pagination spellings', () => {
    expect(check({
      component: 'breadcrumb',
      props: { items: '홈:javascript:alert(1), 현재' },
    }).ok).toBe(false);
    expect(check({
      component: 'tabs',
      props: { children: '전체 / 프로필[javascript:alert(1)]' },
    }).ok).toBe(false);
    expect(check({
      component: 'footer',
      props: { columns: '제품:기능=javascript:alert(1)' },
    }).ok).toBe(false);
    expect(check({
      component: 'tree',
      props: { data: '문서:javascript://%0aalert(1)' },
    }).ok).toBe(false);
    expect(check({
      component: 'pagination',
      props: { totalPages: 3, pageHrefTemplate: 'javascript:alert({page})' },
    }).ok).toBe(false);
  });

  it('keeps http(s), mailto, tel, and relative hrefs valid', () => {
    for (const href of ['/guide', '#top', '?page=2', './rel', '../up', 'https://example.com', 'http://example.com', 'mailto:a@example.com', 'tel:+821012345678']) {
      const report = check({ component: 'button', props: { href, children: '이동' } });
      expect(report.ok, `${href}: ${JSON.stringify(report.errors)}`).toBe(true);
    }
    expect(check({
      component: 'breadcrumb',
      props: { items: '홈:/, 설정:https://example.com/settings, 현재' },
    }).ok).toBe(true);
    expect(check({
      component: 'tabs',
      props: { children: '전체 / 프로필[/settings/profile]' },
    }).ok).toBe(true);
    expect(check({
      component: 'footer',
      props: { columns: '제품:기능=/features,문의=mailto:a@example.com' },
    }).ok).toBe(true);
    expect(check({
      component: 'tree',
      props: { data: '문서:https://example.com/docs' },
    }).ok).toBe(true);
    expect(check({
      component: 'pagination',
      props: { totalPages: 3, pageHrefTemplate: '/posts?page={page}' },
    }).ok).toBe(true);
  });
});
