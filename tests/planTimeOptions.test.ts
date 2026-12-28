import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';
import { parsePlanOptions } from '../packages/figma-plugin/src/planOptions';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

// Reservation scene (2026-12-23 cycle): a designer assembling a mobile
// booking prototype writes time choices as a bare list,
// options: "10:00,11:00,13:00". The value:label parser split each time
// at its colon, so validation passed while generated code silently
// offered value "10" labelled "00" — the booked time changed without
// any error (silent wrong result). A clock-time entry is one bare
// choice whose value is the time itself.
describe('plan options: clock-time entries stay whole', () => {
  it('parses bare times as value=label', () => {
    expect(parsePlanOptions('10:00,11:00,13:00')).toEqual({
      options: [
        { value: '10:00', label: '10:00' },
        { value: '11:00', label: '11:00' },
        { value: '13:00', label: '13:00' },
      ],
      error: null,
    });
  });

  it('keeps disabled times and seconds intact', () => {
    expect(parsePlanOptions('disabled:09:30, 10:00:00')).toEqual({
      options: [
        { value: '09:30', label: '09:30', disabled: true },
        { value: '10:00:00', label: '10:00:00' },
      ],
      error: null,
    });
  });

  it('keeps a labelled clock time whole as the value', () => {
    expect(
      parsePlanOptions('10:00:오전 10시,13:00:오후 1시,disabled:16:00:오후 4시 마감'),
    ).toEqual({
      options: [
        { value: '10:00', label: '오전 10시' },
        { value: '13:00', label: '오후 1시' },
        { value: '16:00', label: '오후 4시 마감', disabled: true },
      ],
      error: null,
    });
  });

  it('still splits explicit value:label pairs', () => {
    expect(parsePlanOptions('ko:한국어, ja:일본어')).toEqual({
      options: [
        { value: 'ko', label: '한국어' },
        { value: 'ja', label: '일본어' },
      ],
      error: null,
    });
  });

  it('generates the written times in React and HTML code', () => {
    const { plan, report } = validateCompositionRequest(
      {
        id: 'reservation',
        root: {
          component: 'container',
          children: [
            {
              component: 'select',
              props: { label: '시간', options: '10:00,11:00,13:00', required: true },
            },
          ],
        },
      },
      manifest,
    );
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    const react = planToReactCode(plan!, manifest);
    expect(react).toContain('{ value: "10:00", label: "10:00" }');
    expect(react).not.toContain('label: "00"');
    const html = planToHtmlCode(plan!, manifest);
    expect(html).toContain('value="10:00"');
    expect(html).toContain('>10:00<');
  });

  it('accepts a labelled time as defaultValue and generates it', () => {
    const { plan, report } = validateCompositionRequest(
      {
        id: 'reservation',
        root: {
          component: 'container',
          children: [
            {
              component: 'toggle-group',
              props: {
                label: '시간',
                name: 'time',
                required: true,
                options: '10:00:오전 10시,13:00:오후 1시,disabled:16:00:마감',
                defaultValue: '13:00',
              },
            },
          ],
        },
      },
      manifest,
    );
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    const react = planToReactCode(plan!, manifest);
    expect(react).toContain('{ value: "13:00", label: "오후 1시" }');
    expect(react).toContain('{ value: "16:00", label: "마감", disabled: true }');
    expect(react).not.toContain('label: "00:');
  });
});
