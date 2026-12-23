// Pattern audit (plan duplicate form names): a form control's `name` is
// the submission key codegen emits verbatim. Two single-value controls
// sharing one name validated clean, so a reservation form with 이름 and
// 이메일 both named "name" shipped and FormData.get("name") could only
// ever return the first value — the second field's input silently lost.
// Duplicate ids were already rejected (planDuplicateIds); names were not.
// Legitimate sharing stays legal: a checkbox group (multi-value), the
// "tags[]" array convention, submit buttons (only the clicked one
// submits), and the same name in different forms (`form` prop).
import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

const validate = (children: unknown[]) =>
  validateCompositionRequest(
    { title: '예약', root: { component: 'container', props: { as: 'form' }, children } },
    manifest,
  );

describe('plan validation rejects duplicate form names', () => {
  it('two inputs sharing a name fail, naming the first use', () => {
    const { plan, report } = validate([
      { component: 'input', props: { label: '이름', name: 'name' } },
      { component: 'input', props: { label: '이메일', name: 'name' } },
    ]);
    expect(plan).toBeNull();
    const dup = report.errors.find((e) => e.code === 'duplicate-name');
    expect(dup).toBeDefined();
    expect(dup!.path).toBe('root.children[1].props.name');
    expect(dup!.message).toContain('"name"');
    expect(dup!.message).toContain('root.children[0].props.name');
  });

  it('an input and a select sharing a name fail', () => {
    const { report } = validate([
      { component: 'input', props: { label: '인원', name: 'guests' } },
      {
        component: 'select',
        props: { label: '객실', name: 'guests', options: 'a:A,b:B' },
      },
    ]);
    expect(report.errors.some((e) => e.code === 'duplicate-name')).toBe(true);
  });

  it('two radio groups sharing a name fail (the browser merges them)', () => {
    const { report } = validate([
      { component: 'radio', props: { name: 'room', options: 'a:A,b:B' } },
      { component: 'radio', props: { name: 'room', options: 'c:C,d:D' } },
    ]);
    expect(report.errors.some((e) => e.code === 'duplicate-name')).toBe(true);
  });

  it('a checkbox group sharing a name stays legal', () => {
    const { plan, report } = validate([
      { component: 'checkbox', props: { children: '조식', name: 'options' } },
      { component: 'checkbox', props: { children: '주차', name: 'options' } },
    ]);
    expect(report.errors).toEqual([]);
    expect(plan).not.toBeNull();
  });

  it('the array convention "tags[]" stays legal', () => {
    const { report } = validate([
      { component: 'input', props: { label: '태그 1', name: 'tags[]' } },
      { component: 'input', props: { label: '태그 2', name: 'tags[]' } },
    ]);
    expect(report.errors).toEqual([]);
  });

  it('submit buttons sharing a name stay legal', () => {
    const { report } = validate([
      {
        component: 'button',
        props: { children: '저장', name: 'action', buttonType: 'submit' },
      },
      {
        component: 'button',
        props: { children: '삭제', name: 'action', buttonType: 'submit' },
      },
    ]);
    expect(report.errors).toEqual([]);
  });

  it('the same name in different forms stays legal', () => {
    const { report } = validateCompositionRequest(
      {
        title: '검색',
        root: {
          component: 'container',
          children: [
            {
              component: 'container',
              props: { as: 'form', id: 'search' },
              children: [{ component: 'input', props: { label: '검색', name: 'q', form: 'search' } }],
            },
            {
              component: 'container',
              props: { as: 'form', id: 'filter' },
              children: [{ component: 'input', props: { label: '필터', name: 'q', form: 'filter' } }],
            },
          ],
        },
      },
      manifest,
    );
    expect(report.errors).toEqual([]);
  });

  it('distinct names validate clean', () => {
    const { plan, report } = validate([
      { component: 'input', props: { label: '이름', name: 'name' } },
      { component: 'input', props: { label: '이메일', name: 'email' } },
    ]);
    expect(report.errors).toEqual([]);
    expect(plan).not.toBeNull();
  });
});
