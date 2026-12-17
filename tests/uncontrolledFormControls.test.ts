import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Rating } from '../components/ui/Rating';
import { RadioGroup } from '../components/ui/Radio';
import { Slider } from '../components/ui/Slider';
import { ToggleGroup } from '../components/ui/ToggleGroup';
import { planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';
import type { AtomManifest } from '../lib/services/atomManifest';

// Same dead-control pattern Switch had: Rating/Slider required `value`,
// so plan-generated screens emitted value={0} with no handler and the
// control could never move; ToggleGroup/RadioGroup had optional value
// but no internal state, so clicking without a parent state did nothing.
describe('form controls work uncontrolled', () => {
  it('ToggleGroup selects defaultValue and toggles internally', () => {
    const html = renderToStaticMarkup(React.createElement(ToggleGroup, {
      options: [{ value: 'a', label: '가' }, { value: 'b', label: '나' }],
      defaultValue: 'b', label: '선택',
    } as never));
    expect(html).toContain('aria-checked="true"');
    expect(html.indexOf('aria-checked="true"')).toBeGreaterThan(html.indexOf('>가<'));
    const src = fs.readFileSync(path.join(process.cwd(), 'components/ui/ToggleGroup.tsx'), 'utf-8');
    expect(src).toContain('if (value === undefined) setUncontrolledValue(next);');
  });

  it('RadioGroup checks defaultValue without a controlled value', () => {
    const html = renderToStaticMarkup(React.createElement(RadioGroup, {
      options: [{ value: 'a', label: '가' }, { value: 'b', label: '나' }],
      defaultValue: 'b', 'aria-label': '선택',
    } as never));
    expect(html.match(/checked=""/g)).toHaveLength(1);
    expect(html.indexOf('checked=""')).toBeGreaterThan(html.indexOf('value="a"'));
    const src = fs.readFileSync(path.join(process.cwd(), 'components/ui/Radio.tsx'), 'utf-8');
    expect(src).toContain('if (value === undefined) setUncontrolledValue(next);');
  });

  it('Rating fills defaultValue and is not inert without onChange', () => {
    const html = renderToStaticMarkup(React.createElement(Rating, { defaultValue: 3, label: '만족도' } as never));
    expect(html.match(/atom-rating-filled/g)).toHaveLength(3);
    expect(html).not.toContain('disabled=""');
    // readOnly still renders a display-only rating.
    const ro = renderToStaticMarkup(React.createElement(Rating, { value: 3, readOnly: true } as never));
    expect(ro).toContain('disabled=""');
  });

  it('Slider renders defaultValue and controlled value still wins', () => {
    const html = renderToStaticMarkup(React.createElement(Slider, { defaultValue: 40, label: '볼륨' } as never));
    expect(html).toContain('value="40"');
    const controlled = renderToStaticMarkup(React.createElement(Slider, { value: 10, defaultValue: 40, label: '볼륨' } as never));
    expect(controlled).toContain('value="10"');
  });

  it('plan codegen emits movable controls, not value={0}', () => {
    const repo = path.resolve(__dirname, '..');
    const manifest = JSON.parse(fs.readFileSync(path.join(repo, 'atom.manifest.json'), 'utf-8')) as AtomManifest;
    const request = {
      component: 'container',
      children: [
        { component: 'slider', props: { children: '볼륨' } },
        { component: 'rating', props: { children: '만족도' } },
      ],
    };
    const { plan, report } = validateCompositionRequest(request as never, manifest);
    expect(report.ok).toBe(true);
    const code = planToReactCode(plan!, manifest);
    expect(code).not.toContain('value={0}');
    expect(code).toContain('<Slider');
    expect(code).toContain('<Rating label="만족도" />');
  });
});
