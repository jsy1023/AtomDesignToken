import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// A plan is cross-format (React/HTML/Vue/Figma): text props are plain
// strings in the plan spelling. A number/boolean/null used to pass
// validation for every text prop without a dedicated branch, then
// React codegen emitted JSX that does not typecheck (title={123},
// href={123}, name={true}) while HTML codegen silently dropped the
// value and children={123} produced an empty button. showValue is a
// boolean toggle that likewise accepted "yes".
const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

const validate = (component: string, props: Record<string, unknown>) =>
  validateCompositionRequest({ root: { component, props } }, manifest);

describe('plan text prop types', () => {
  it('rejects non-string text props instead of emitting broken or empty code', () => {
    const cases: Array<[string, Record<string, unknown>]> = [
      ['button', { children: 123 }],
      ['button', { children: true }],
      ['badge', { children: 0 }],
      ['alert', { title: 123, description: true }],
      ['input', { label: 123, placeholder: 456, id: 123, name: true, 'aria-label': null }],
      ['button', { children: '이동', href: 123 }],
      ['modal', { trigger: 123, title: 456 }],
      ['avatar', { children: 123, alt: 456, fallback: true }],
      ['progress', { value: 50, showValue: 'yes' }],
      ['slider', { showValue: 1 }],
      // selectedId was the one registered string prop with no branch and
      // no text-set entry: 123/true validated (coherence only runs on
      // strings) and null was silently dropped.
      ['tree', { data: 'src > lib, README', selectedId: 123 }],
      ['tree', { data: 'src > lib, README', selectedId: true }],
      ['tree', { data: 'src > lib, README', selectedId: null }],
      // A falsy className slipped past the off-system guard and reached
      // codegen as className={0}/{false} (or vanished when null).
      ['button', { children: '저장', className: 0 }],
      ['button', { children: '저장', className: false }],
      ['button', { children: '저장', className: null }],
      ['button', { children: '저장', className: '' }],
    ];
    for (const [component, props] of cases) {
      const result = validate(component, props);
      expect(result.report.ok, `${component} ${JSON.stringify(props)}`).toBe(false);
      expect(
        result.report.errors.every(
          (e) => e.code === 'invalid-prop-value' || e.code === 'off-system-styling',
        ),
        JSON.stringify(result.report.errors),
      ).toBe(true);
    }
  });

  it('rejects token references in text props instead of rendering them literally', () => {
    // A token reference in a text prop is never substituted: the label
    // rendered as the literal "var(--atom-color-primary)", href/src
    // pointed at that literal string, and name/id submitted it. The
    // fallthrough even resolved "--atom-*" as a token while rejecting
    // legitimate literal text like "--my-custom-var" as unknown-token.
    const cases: Array<[string, Record<string, unknown>]> = [
      ['button', { children: 'var(--atom-color-primary)' }],
      ['button', { children: '--atom-color-primary' }],
      ['input', { label: 'var(--atom-color-primary)' }],
      ['alert', { title: 'var(--atom-color-primary)' }],
      ['button', { children: '이동', href: 'var(--atom-color-primary)' }],
      ['avatar', { src: '--atom-color-primary', alt: '프로필' }],
      ['input', { label: '이름', name: 'var(--atom-space-4)' }],
      ['footer', { brand: 'var(--atom-color-primary)' }],
      ['breadcrumb', { items: '홈:/', separator: 'var(--atom-space-4)' }],
    ];
    for (const [component, props] of cases) {
      const result = validate(component, props);
      expect(result.report.ok, `${component} ${JSON.stringify(props)}`).toBe(false);
      expect(
        result.report.errors.some((e) => e.code === 'invalid-prop-value'),
        JSON.stringify(result.report.errors),
      ).toBe(true);
    }
  });

  it('keeps string text props and boolean showValue valid', () => {
    // Literal text that merely looks like a CSS variable name is text,
    // and real token-variable props keep accepting var(--atom-*).
    expect(validate('button', { children: '--my-custom-var' }).report.ok).toBe(true);
    expect(
      validate('chart', { data: 'a:1', fillColor: 'var(--atom-color-primary)' }).report.ok,
    ).toBe(true);
    expect(validate('button', { children: '저장', href: '/guide' }).report.ok).toBe(true);
    expect(validate('alert', { title: '알림', description: '설명' }).report.ok).toBe(true);
    expect(validate('input', { label: '이름', placeholder: '홍길동' }).report.ok).toBe(true);
    expect(validate('progress', { value: 50, showValue: true }).report.ok).toBe(true);
    expect(validate('badge', { children: '0' }).report.ok).toBe(true);
    expect(
      validate('tree', { data: 'src > lib, README', selectedId: 'src/lib' }).report.ok,
    ).toBe(true);
  });
});
