import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

function htmlOf(component: string, props: Record<string, unknown>): string {
  const { plan, report } = validateCompositionRequest(
    { id: 'form-group-html', root: { component: 'container', children: [{ component, props }] } },
    manifest,
  );
  expect(report.ok, JSON.stringify(report.errors)).toBe(true);
  return planToHtmlCode(plan!, manifest);
}

// React RadioGroup/ToggleGroup/Rating style their inner elements
// (atom-radio-group/-label/-text/-title, atom-toggle-group-item/-active,
// atom-rating-star/-filled). The HTML codegen emitted bare
// <label>/<input>/<button> for these groups, so generated HTML rendered
// unstyled: no segmented toggle surface or active segment, plain text
// stars with no filled state, native radio dots in a row. Worse, the
// radio fieldset root carried class atom-radio — the 1.125rem circle
// input style — instead of atom-radio-group.
describe('plan HTML form groups carry their inner atom classes', () => {
  it('radio group root, labels, inputs and titles', () => {
    const html = htmlOf('radio', {
      children: '배송 방식',
      name: 'ship',
      defaultValue: 'fast',
      options: 'fast:빠른 배송, disabled:slow:느린 배송',
    });
    expect(html).toContain('<fieldset class="atom-radio-group"');
    expect(html).not.toMatch(/<fieldset class="atom-radio"/);
    expect(html).toContain('<legend class="atom-field-label">배송 방식</legend>');
    expect(html).toContain('<label class="atom-radio-label"><input class="atom-radio" type="radio"');
    expect(html).toContain('<span class="atom-radio-text"><span class="atom-radio-title">빠른 배송</span></span>');
    expect(html).toContain('<label class="atom-radio-label atom-radio-label-disabled">');
  });

  it('toggle group items and the active segment', () => {
    const html = htmlOf('toggle-group', {
      label: '기간',
      defaultValue: 'week',
      options: 'day:일간, week:주간, disabled:year:연간',
    });
    expect(html).toContain(
      '<button type="button" class="atom-toggle-group-item" aria-pressed="false" data-value="day">일간</button>',
    );
    expect(html).toContain(
      '<button type="button" class="atom-toggle-group-item atom-toggle-group-active" aria-pressed="true" data-value="week">주간</button>',
    );
    expect(html).toMatch(/atom-toggle-group-item[^>]*data-value="year"[^>]*disabled/);
  });

  it('rating stars and the filled state', () => {
    const html = htmlOf('rating', { label: '평점', defaultValue: 3, max: 5 });
    expect(html.match(/class="atom-rating-star atom-rating-filled"/g)).toHaveLength(3);
    expect(html.match(/class="atom-rating-star"/g)).toHaveLength(2);
  });

  it('group disabled reaches every inner control', () => {
    const toggle = htmlOf('toggle-group', { disabled: true, options: 'a:A, b:B' });
    expect(toggle.match(/atom-toggle-group-item[^>]*disabled/g)).toHaveLength(2);
    const rating = htmlOf('rating', { disabled: true, defaultValue: 2 });
    expect(rating.match(/atom-rating-star[^>]*disabled/g)).toHaveLength(5);
    const radio = htmlOf('radio', { disabled: true, options: 'a:A, b:B' });
    expect(radio.match(/class="atom-radio"[^>]*disabled/g)).toHaveLength(2);
    expect(radio.match(/atom-radio-label-disabled/g)).toHaveLength(2);
  });
});
