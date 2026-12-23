import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

// Reservation scene (2026-12-23 cycle): choice controls already reject a
// defaultValue naming no enabled option, and date-picker/slider reject
// out-of-range defaults — but a text/number input default that breaks
// its own declared constraints validated clean. A guest-count input
// capped at max 4 preset to "9", a name preset longer than maxLength,
// or a date input preset to "2026-02-30" all passed, so the generated
// screen opened already invalid (or silently empty after the browser
// sanitizes the value) while the plan claimed success.
function validate(component: string, props: Record<string, unknown>) {
  return validateCompositionRequest(
    { id: 'reservation', root: { component, props } },
    manifest,
  );
}

describe('plan input/textarea defaultValue obeys its own constraints', () => {
  it.each([
    ['input', { label: '인원', inputType: 'number', min: 1, max: 4, defaultValue: '9' }],
    ['input', { label: '인원', inputType: 'number', min: 0, step: 2, defaultValue: '3' }],
    ['input', { label: '인원', inputType: 'number', defaultValue: '세 명' }],
    ['input', { label: '이름', maxLength: 3, defaultValue: '홍길동입니다' }],
    ['input', { label: '이름', minLength: 5, defaultValue: '홍길동' }],
    ['input', { label: '전화', pattern: '[0-9]{3}-[0-9]{4}', defaultValue: 'abc' }],
    ['input', { label: '메일', inputType: 'email', defaultValue: 'not-an-email' }],
    ['input', { label: '날짜', inputType: 'date', defaultValue: '2026-02-30' }],
    ['input', { label: '시간', inputType: 'time', defaultValue: '25:00' }],
    ['input', { label: '링크', inputType: 'url', defaultValue: 'example.com' }],
    ['input', { label: '링크', inputType: 'url', defaultValue: 'https://' }],
    ['textarea', { label: '요청', maxLength: 5, defaultValue: '아주 긴 요청 사항입니다' }],
  ])('rejects %s %o', (component, props) => {
    const { plan, report } = validate(component, props);
    expect(plan).toBeNull();
    expect(report.errors.some((e) => e.path.endsWith('.defaultValue'))).toBe(true);
  });

  it('rejects a pattern that is not a valid regular expression', () => {
    const { plan, report } = validate('input', { label: '코드', pattern: '[', defaultValue: 'x' });
    expect(plan).toBeNull();
    expect(report.errors.some((e) => e.path.endsWith('.pattern'))).toBe(true);
  });

  it.each([
    ['input', { label: '인원', inputType: 'number', min: 1, max: 4, step: 1, defaultValue: '2' }],
    ['input', { label: '이름', minLength: 2, maxLength: 10, defaultValue: '홍길동' }],
    ['input', { label: '이름', minLength: 2, defaultValue: '' }],
    ['input', { label: '전화', pattern: '[0-9]{3}-[0-9]{4}', defaultValue: '010-1234' }],
    ['input', { label: '메일', inputType: 'email', defaultValue: 'a@example.com' }],
    ['input', { label: '날짜', inputType: 'date', defaultValue: '2026-12-25' }],
    ['input', { label: '시간', inputType: 'time', defaultValue: '10:00' }],
    ['input', { label: '링크', inputType: 'url', defaultValue: 'https://example.com/reserve' }],
    ['textarea', { label: '요청', maxLength: 50, defaultValue: '창가 자리 부탁드려요' }],
  ])('accepts %s %o', (component, props) => {
    const { plan, report } = validate(component, props);
    expect(report.errors).toEqual([]);
    expect(plan).not.toBeNull();
  });
});
