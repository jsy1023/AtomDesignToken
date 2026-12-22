import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToVueCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (calendar field message in static codegen): every form
// control — including the group controls fixed last cycle — wires its
// error/helperText as a message element with an id merged into
// aria-describedby, and React Calendar does the same
// (atom-calendar-<uid>-message). The HTML/Vue calendar emitter printed
// the message text with no id and never referenced it from the group
// root, so assistive tech got aria-invalid with no announced reason and
// the helper text was not a description at all.
const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

function htmlVue(root: unknown): string[] {
  const { plan, report } = validateCompositionRequest({ root }, manifest);
  expect(report.ok, JSON.stringify(report.errors)).toBe(true);
  return [planToHtmlCode(plan!, manifest), planToVueCode(plan!, manifest)];
}

describe('plan calendar field message in HTML/Vue codegen', () => {
  it('error message gets <id>-message and merges with external describedby', () => {
    for (const code of htmlVue({
      component: 'calendar',
      props: {
        id: 'visit-date',
        selected: '2026-12-25',
        required: true,
        'aria-label': '방문일',
        'aria-describedby': 'booking-rules',
        error: '예약할 수 없는 날짜입니다',
      },
    })) {
      expect(code).toContain('aria-invalid="true"');
      expect(code).toContain('id="visit-date-message"');
      expect(code).toContain('예약할 수 없는 날짜입니다');
      const describedBy = /aria-describedby="([^"]+)"/.exec(code)?.[1] ?? '';
      expect(describedBy.split(' ')).toEqual(
        expect.arrayContaining(['booking-rules', 'visit-date-message']),
      );
      // Exactly one aria-describedby attribute on the root.
      expect(code.match(/aria-describedby=/g)).toHaveLength(1);
    }
  });

  it('helper text alone is wired as the group description', () => {
    for (const code of htmlVue({
      component: 'calendar',
      props: {
        id: 'visit-date',
        selected: '2026-12-25',
        'aria-label': '방문일',
        helperText: '예약 가능한 날짜만 선택할 수 있어요',
      },
    })) {
      expect(code).toContain('id="visit-date-message"');
      expect(code).toContain('aria-describedby="visit-date-message"');
      expect(code).toContain('예약 가능한 날짜만 선택할 수 있어요');
    }
  });

  it('generates a collision-free message id when the plan has no id', () => {
    for (const code of htmlVue({
      component: 'container',
      children: [
        { component: 'section', props: { id: 'atom-calendar-1-message' } },
        {
          component: 'calendar',
          props: { selected: '2026-12-25', 'aria-label': '방문일', error: '날짜를 선택하세요' },
        },
      ],
    })) {
      const describedBy = /aria-describedby="([^"]+)"/.exec(code)?.[1] ?? '';
      expect(describedBy).toBeTruthy();
      expect(describedBy).not.toBe('atom-calendar-1-message');
      expect(code).toContain(`id="${describedBy}"`);
      expect(code.match(new RegExp(`id="${describedBy}"`, 'g'))).toHaveLength(1);
    }
  });
});
