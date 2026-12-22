// Pattern audit (new-tab hint, static codegen): shipped React link
// components announce target="_blank" with an atom-sr-only
// "(새 탭에서 열림)" hint, but plan --code --format=html|vue emitted the
// same anchors (button/avatar/card/badge) with no hint, so a screen
// reader user of the generated static page got no warning that focus
// and context would change (WCAG G200/G201, criterion 5).
import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { planToHtmlCode, planToVueCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';
import type { AtomManifest } from '../lib/services/atomManifest';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

function validPlan(children: unknown[]) {
  const { plan, report } = validateCompositionRequest(
    { id: 'new-tab-hint', name: 'New tab hint', root: { component: 'container', children } },
    manifest,
  );
  expect(report.errors).toEqual([]);
  return plan!;
}

const EXT = 'https://example.com/docs';
const HINT_KO = '<span class="atom-sr-only"> (새 탭에서 열림)</span>';

describe('plan HTML/Vue new-tab screen-reader hint', () => {
  it('every _blank anchor surface announces the new tab (ko default)', () => {
    const code = planToHtmlCode(validPlan([
      { component: 'button', props: { href: EXT, target: '_blank', children: '문서' } },
      { component: 'avatar', props: { href: EXT, target: '_blank', fallback: '문' } },
      { component: 'card', props: { href: EXT, target: '_blank', children: '문서 카드' } },
      { component: 'badge', props: { href: EXT, target: '_blank', children: '문서' } },
      { component: 'badge', props: { href: EXT, target: '_blank', removable: true, children: '태그' } },
    ]), manifest);
    expect(code.match(/target="_blank"/g)).toHaveLength(5);
    expect(code.split(HINT_KO)).toHaveLength(6);
  });

  it('hint follows the plan locale and reaches Vue output', () => {
    const plan = validPlan([
      { component: 'button', props: { href: EXT, target: '_blank', locale: 'en', children: 'Docs' } },
      { component: 'card', props: { href: EXT, target: '_blank', locale: 'ja', children: '文書' } },
    ]);
    const html = planToHtmlCode(plan, manifest);
    expect(html).toContain('<span class="atom-sr-only"> (opens in new tab)</span>');
    expect(html).toContain('<span class="atom-sr-only"> (新しいタブで開く)</span>');
    expect(planToVueCode(plan, manifest)).toContain('(opens in new tab)');
  });

  it('same-tab, disabled, and loading links carry no hint', () => {
    const code = planToHtmlCode(validPlan([
      { component: 'button', props: { href: '/docs', children: '문서' } },
      { component: 'button', props: { href: EXT, target: '_blank', disabled: true, children: '문서' } },
      { component: 'button', props: { href: EXT, target: '_blank', loading: true, children: '문서' } },
      { component: 'card', props: { href: EXT, target: '_blank', disabled: true, children: '카드' } },
      { component: 'badge', props: { href: EXT, target: '_blank', removable: true, disabled: true, children: '태그' } },
    ]), manifest);
    expect(code).not.toContain('새 탭에서 열림');
    expect(code).not.toContain('target="_blank"');
  });
});
