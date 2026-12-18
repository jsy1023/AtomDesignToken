import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { RadioGroup } from '../components/ui/Radio';
import { Rating } from '../components/ui/Rating';
import { ToggleGroup } from '../components/ui/ToggleGroup';
import fs from 'fs';
import path from 'path';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (group id): single controls (Input/Select/Switch/Slider…)
// accept `id`, so an external label, an error-summary anchor link, or a
// test selector can point at them. The three radiogroup controls had no
// id prop at all — the group element could not be anchored, and a plan
// could not name it either (manifest never exposed id).
describe('radiogroup controls accept id', () => {
  it('RadioGroup renders id on the radiogroup and derives the message id from it', () => {
    const html = renderToStaticMarkup(React.createElement(RadioGroup, {
      id: 'plan-choice', 'aria-label': '요금제', error: '선택하세요',
      options: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }],
    } as never));
    expect(html).toContain('id="plan-choice"');
    expect(html).toContain('id="plan-choice-message"');
    expect(html).toContain('aria-describedby="plan-choice-message"');
  });

  it('Rating renders id on the radiogroup and derives the message id from it', () => {
    const html = renderToStaticMarkup(React.createElement(Rating, {
      id: 'score', label: '평점', error: '별점을 선택하세요',
    } as never));
    expect(html).toContain('id="score"');
    expect(html).toContain('id="score-message"');
    expect(html).toContain('aria-describedby="score-message"');
  });

  it('ToggleGroup renders id on the radiogroup and derives the message id from it', () => {
    const html = renderToStaticMarkup(React.createElement(ToggleGroup, {
      id: 'period', label: '기간', error: '기간을 선택하세요',
      options: [{ value: 'day', label: '일간' }, { value: 'week', label: '주간' }],
    } as never));
    expect(html).toContain('id="period"');
    expect(html).toContain('id="period-message"');
    expect(html).toContain('aria-describedby="period-message"');
  });

  it('manifest exposes id for the three group controls', () => {
    const manifest = JSON.parse(fs.readFileSync(
      path.resolve(__dirname, '..', 'atom.manifest.json'), 'utf-8',
    )) as AtomManifest;
    for (const id of ['radio', 'toggle-group', 'rating']) {
      const component = manifest.components.find((c) => c.id === id);
      expect(component?.props, id).toContain('id');
    }
  });
  it('plan id validates and reaches React + HTML codegen', () => {
    const manifest = JSON.parse(fs.readFileSync(
      path.resolve(__dirname, '..', 'atom.manifest.json'), 'utf-8',
    )) as AtomManifest;
    const { plan, report } = validateCompositionRequest({
      id: 'group-id-demo', name: 'Group id demo',
      root: { component: 'container', children: [
        { component: 'radio', props: { id: 'plan-choice', 'aria-label': '요금제', options: 'a:A, b:B' } },
        { component: 'toggle-group', props: { id: 'period', label: '기간', options: 'day:일간, week:주간' } },
        { component: 'rating', props: { id: 'score', label: '평점' } },
      ] },
    }, manifest);
    expect(report.errors).toEqual([]);
    const react = planToReactCode(plan!, manifest);
    const html = planToHtmlCode(plan!, manifest);
    for (const anchor of ['plan-choice', 'period', 'score']) {
      expect(react).toContain(`id="${anchor}"`);
      expect(html).toContain(`id="${anchor}"`);
    }
  });
});
