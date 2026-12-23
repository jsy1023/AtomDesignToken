import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import {
  figmaContentTextAssignments,
  figmaStructuredTextSequences,
  matchFigmaTextSequence,
  formatCompositionReportLines,
  planCompositionAssembly,
  attemptedFigmaContentProps,
  figmaStateVariantProps,
  pickVariantByAxes,
  unappliedFigmaContentProps,
  validateCompositionRequest,
} from '../packages/figma-plugin/src/compositionPlan';
import { validateAtomManifest } from '../packages/figma-plugin/src/manifestSync';

const manifest = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), 'atom.manifest.json'), 'utf-8')
);

// Representative prototype (mobile booking): the Figma handoff must carry
// the prototype's content, not just instantiate empty component shells.
const booking = {
  id: 'mobile-booking',
  name: '모바일 예약',
  root: {
    component: 'container',
    props: { componentType: 'fluid', variant: 'compact' },
    children: [
      { component: 'stepper', props: { items: '날짜·인원, 옵션, 결제', current: 1 } },
      {
        component: 'select',
        props: { label: '인원', name: 'guests', options: '1:1명,2:2명', defaultValue: '2', required: true },
      },
      { component: 'checkbox', props: { children: '늦은 체크아웃', name: 'late', defaultChecked: true } },
      {
        component: 'table',
        props: { columns: '항목, 금액', rows: '합계, ₩140\\,000' },
      },
      {
        component: 'bottom-nav',
        props: { items: 'home:홈:/, booking:예약:/booking', active: 'booking' },
      },
    ],
  },
};

function assemble() {
  const { plan, report } = validateCompositionRequest(booking, manifest);
  expect(report.errors).toEqual([]);
  const validated = validateAtomManifest(manifest).manifest!;
  const existing = ['container', 'stepper', 'select', 'checkbox', 'table', 'bottom-nav'].map(
    (id, i) => ({ nodeId: String(i + 1), name: `AtomSystem / ${id}`, manifestId: id, isComponentSet: true })
  );
  return planCompositionAssembly(plan!, validated, existing);
}

describe('Figma assembly carries prototype content props', () => {
  it('keeps content props on every step instead of dropping them', () => {
    const assembly = assemble();
    expect(assembly.ready).toBe(true);
    const byId = Object.fromEntries(assembly.steps.map((s) => [s.componentId, s]));
    expect(byId.stepper.contentProps).toEqual({ items: '날짜·인원, 옵션, 결제', current: 1 });
    expect(byId.select.contentProps).toMatchObject({
      label: '인원',
      options: '1:1명,2:2명',
      defaultValue: '2',
    });
    expect(byId.checkbox.contentProps).toMatchObject({ defaultChecked: true });
    expect(byId.checkbox.text).toBe('늦은 체크아웃');
    expect(byId.table.contentProps).toEqual({
      columns: '항목, 금액',
      rows: '합계, ₩140\\,000',
    });
    expect(byId['bottom-nav'].contentProps).toMatchObject({ active: 'booking' });
    // Axis props stay on their own fields, not duplicated as content.
    expect(byId.container.contentProps).toEqual({});
  });

  it('splits text props the adapter can apply from props it must report', () => {
    const assembly = assemble();
    const byId = Object.fromEntries(assembly.steps.map((s) => [s.componentId, s]));
    // required:true rides into Figma as the label's " *" marker, and the
    // chosen option shows as its label ("2명"), not the raw id "2".
    expect(figmaContentTextAssignments(byId.select)).toEqual([
      { prop: 'label', value: '인원 *' },
      expect.objectContaining({ prop: 'defaultValue', value: '2명' }),
    ]);
    // Structured label props are attempted by the adapter (written into
    // label layers when they line up exactly), so the dry-run must not
    // tell the designer to retype them by hand; index/id state is
    // attempted through an exact axis variant (current=1, active=booking).
    expect(attemptedFigmaContentProps(byId.stepper)).toEqual(['items', 'current']);
    expect(attemptedFigmaContentProps(byId.table)).toEqual(['columns', 'rows']);
    expect(attemptedFigmaContentProps(byId['bottom-nav'])).toEqual(['items', 'active']);
    expect(attemptedFigmaContentProps(byId.select)).toEqual([]);
    expect(unappliedFigmaContentProps(byId.stepper)).toEqual([]);
    expect(unappliedFigmaContentProps(byId.table)).toEqual([]);
    expect(unappliedFigmaContentProps(byId['bottom-nav'])).toEqual([]);
    // name is form wiring for generated code, not something a designer
    // can or should type into a Figma instance.
    // defaultChecked:true is attempted through the synced set's state
    // variant (checked/on), not left as manual input.
    expect(attemptedFigmaContentProps(byId.checkbox)).toEqual(['defaultChecked']);
    expect(unappliedFigmaContentProps(byId.checkbox)).toEqual([]);
    expect(assembly.codeOnlyContentProps).toContainEqual({
      path: 'root.children[1]', componentId: 'select', prop: 'name', value: 'guests',
    });
    expect(assembly.unappliedContentProps.some((u) => u.prop === 'name')).toBe(false);
  });

  it('does not call the handoff content-complete while structured props need hand-editing', () => {
    const assembly = assemble();
    // Components are synced (ready) but the booking content itself is not
    // fully applied: the dry-run/report must say so before assembly, not
    // present empty shells as a finished handoff.
    expect(assembly.ready).toBe(true);
    expect(assembly.contentComplete).toBe(false);
    // Attempted structured props are not manual input, but they are not
    // guaranteed either (label layers must line up), so the handoff is
    // still not content-complete until assembly actually writes them.
    expect(assembly.unappliedContentProps.some((u) => u.prop === 'items')).toBe(false);
    expect(assembly.attemptedContentProps).toContainEqual({
      path: 'root.children[0]',
      componentId: 'stepper',
      prop: 'items',
      value: '날짜·인원, 옵션, 결제',
    });
    expect(assembly.attemptedContentProps).toContainEqual({
      path: 'root.children[3]',
      componentId: 'table',
      prop: 'rows',
      value: '합계, ₩140\\,000',
    });
    expect(assembly.attemptedContentProps).toContainEqual({
      path: 'root.children[0]',
      componentId: 'stepper',
      prop: 'current',
      value: 1,
    });
    // Text copy the adapter can place is not listed as unapplied.
    expect(assembly.unappliedContentProps.some((u) => u.prop === 'label')).toBe(false);
    const lines = formatCompositionReportLines(
      { ok: true, nodeCount: 6, errors: [], mappings: [], usedComponents: [], usedTokens: [] } as never,
      assembly
    );
    expect(lines.some((l) => l.includes('자동 적용') && l.includes('current'))).toBe(true);
    expect(lines.some((l) => l.includes('자동 적용') && l.includes('items'))).toBe(true);
  });
});

describe('Figma code-only behavior props', () => {
  it('does not tell the designer to hand-type props Figma cannot hold', () => {
    // locale/required/autoComplete/closeOnEscape… have no field on a
    // Figma instance; listing them as manual input buries the props that
    // really need hand-editing (options/defaultValue) under impossible
    // instructions. required is the exception with a visible trace: the
    // components render "label *", so the adapter writes the marker.
    const request = {
      id: 'behavior-props',
      name: '동작 prop',
      root: {
        component: 'container',
        children: [
          {
            component: 'input',
            props: {
              label: '이메일', name: 'email', inputType: 'email',
              autoComplete: 'email', required: true, locale: 'en',
              maxLength: 50, pattern: '[^@]+@[^@]+',
            },
          },
          {
            component: 'button',
            props: { children: '예약', href: '/done', target: '_blank', rel: 'noopener', locale: 'en' },
          },
          {
            component: 'modal',
            props: { title: '확인', trigger: '열기', closeOnEscape: true, closeOnBackdrop: false, locale: 'en' },
          },
        ],
      },
    };
    const { plan, report } = validateCompositionRequest(request, manifest);
    expect(report.errors).toEqual([]);
    const validated = validateAtomManifest(manifest).manifest!;
    const existing = ['container', 'input', 'button', 'modal'].map((id, i) => ({
      nodeId: String(i + 1), name: `AtomSystem / ${id}`, manifestId: id, isComponentSet: true,
    }));
    const assembly = planCompositionAssembly(plan!, validated, existing);
    const byId = Object.fromEntries(assembly.steps.map((s) => [s.componentId, s]));
    expect(figmaContentTextAssignments(byId.input)).toEqual([
      { prop: 'label', value: '이메일 *' },
    ]);
    expect(unappliedFigmaContentProps(byId.input)).toEqual([]);
    expect(unappliedFigmaContentProps(byId.button)).toEqual([]);
    expect(unappliedFigmaContentProps(byId.modal)).toEqual([]);
    expect(assembly.codeOnlyContentProps.map((u) => u.prop)).toEqual(
      expect.arrayContaining([
        'inputType', 'autoComplete', 'locale', 'maxLength', 'pattern',
        'target', 'rel', 'closeOnEscape', 'closeOnBackdrop',
      ])
    );
    // required without a label still needs the designer: nothing carries
    // the asterisk into Figma.
    const bare = { ...byId.input, contentProps: { required: true } };
    expect(unappliedFigmaContentProps(bare as never)).toEqual(['required']);
  });
});

describe('Figma structured content text sequences', () => {
  it('decomposes items/table props into the labels a synced instance shows', () => {
    const assembly = assemble();
    const byId = Object.fromEntries(assembly.steps.map((s) => [s.componentId, s]));
    expect(figmaStructuredTextSequences(byId.stepper)).toEqual([
      { props: ['items'], labels: ['날짜·인원', '옵션', '결제'] },
    ]);
    expect(figmaStructuredTextSequences(byId.table)).toEqual([
      { props: ['columns', 'rows'], labels: ['항목', '금액', '합계', '₩140,000'] },
    ]);
    expect(figmaStructuredTextSequences(byId['bottom-nav'])).toEqual([
      { props: ['items'], labels: ['홈', '예약'] },
    ]);
    // A closed select shows only the chosen value, not every option, so
    // its options must stay manual instead of overwriting text layers.
    expect(figmaStructuredTextSequences(byId.select)).toEqual([]);
  });

  it('matches a sequence only when label layers line up exactly', () => {
    // Stepper instances carry step-number/check text layers between the
    // labels; those markers are not label slots.
    expect(
      matchFigmaTextSequence(['날짜·인원', '옵션', '결제'], ['✓', '단계 1', '2', '단계 2', '3', '단계 3'])
    ).toEqual([1, 3, 5]);
    // A different row count than the synced table must not half-apply.
    expect(matchFigmaTextSequence(['항목', '금액', '합계', '₩140,000'], ['이름', '값'])).toBeNull();
    expect(matchFigmaTextSequence([], ['이름'])).toBeNull();
  });
});

describe('Figma assembly node layout', () => {
  it('reports leaf-node layout as unapplied instead of dropping it silently', () => {
    // A card's gap/padding can be written onto its slot host frame (or the
    // wrapper fallback), but a leaf button has no host: its layout used to
    // vanish while the dry-run still said the handoff was complete.
    const request = {
      id: 'layout-check',
      name: '레이아웃 확인',
      root: {
        component: 'card',
        layout: { gapToken: '--atom-space-3', paddingToken: '--atom-space-4' },
        children: [
          {
            component: 'button',
            props: { children: '결제하기' },
            layout: { backgroundToken: '--atom-color-primary-subtle' },
          },
        ],
      },
    };
    const { plan, report } = validateCompositionRequest(request, manifest);
    expect(report.errors).toEqual([]);
    const validated = validateAtomManifest(manifest).manifest!;
    const existing = ['card', 'button'].map((id, i) => ({
      nodeId: String(i + 1), name: `AtomSystem / ${id}`, manifestId: id, isComponentSet: true,
    }));
    const assembly = planCompositionAssembly(plan!, validated, existing);
    expect(assembly.unappliedLayoutProps).toEqual([
      {
        path: 'root.children[0]',
        componentId: 'button',
        prop: 'backgroundToken',
        value: '--atom-color-primary-subtle',
      },
    ]);
    expect(assembly.contentComplete).toBe(false);
    const lines = formatCompositionReportLines(
      { ok: true, nodeCount: 2, errors: [], mappings: [], usedComponents: [], usedTokens: [] } as never,
      assembly
    );
    expect(lines.some((l) => l.includes('레이아웃') && l.includes('button'))).toBe(true);
  });
});

describe('Figma visual state props', () => {
  it('attempts true state through variant axes and ignores false defaults', () => {
    // A designer handing off a prototype with an on switch / disabled
    // button was told to set every state by hand — including
    // disabled:false / loading:false, which is already the synced
    // default — even when the synced set carries a state variant the
    // adapter could pick. True state is attempted via variant axes;
    // false state needs no Figma input at all.
    const request = {
      id: 'state-props', name: '상태 prop',
      root: { component: 'container', children: [
        { component: 'switch', props: { label: '알림', defaultChecked: true, disabled: false } },
        { component: 'checkbox', props: { label: '동의', defaultChecked: false } },
        { component: 'button', props: { children: '저장', variant: 'primary', disabled: true, loading: false } },
      ] },
    };
    const { plan, report } = validateCompositionRequest(request, manifest);
    expect(report.errors).toEqual([]);
    const validated = validateAtomManifest(manifest).manifest!;
    const existing = ['container', 'switch', 'checkbox', 'button'].map((id, i) => ({
      nodeId: String(i + 1), name: `AtomSystem / ${id}`, manifestId: id, isComponentSet: true,
    }));
    const assembly = planCompositionAssembly(plan!, validated, existing);
    const byId = Object.fromEntries(assembly.steps.map((s) => [s.componentId, s]));
    expect(figmaStateVariantProps(byId.switch)).toEqual(['defaultChecked']);
    expect(figmaStateVariantProps(byId.button)).toEqual(['disabled']);
    expect(attemptedFigmaContentProps(byId.switch)).toEqual(['defaultChecked']);
    expect(unappliedFigmaContentProps(byId.switch)).toEqual([]);
    expect(unappliedFigmaContentProps(byId.checkbox)).toEqual([]);
    expect(unappliedFigmaContentProps(byId.button)).toEqual([]);
    expect(assembly.codeOnlyContentProps.map((u) => u.prop)).toEqual(
      expect.arrayContaining(['disabled', 'defaultChecked', 'loading'])
    );
    // Variant picking honors state synonym groups alongside design axes.
    expect(pickVariantByAxes(
      ['variant=primary, state=default', 'variant=primary, state=disabled', 'variant=secondary, state=disabled'],
      { variant: 'primary', state: [['disabled']] }
    )).toEqual({ index: 1, matched: true });
    expect(pickVariantByAxes(
      ['checked=false', 'checked=true'],
      { state: [['checked', 'on', 'true']] }
    )).toEqual({ index: 1, matched: true });
    // No state variant in the set: not matched, adapter warns manual.
    expect(pickVariantByAxes(['variant=primary'], { variant: 'primary', state: [['disabled']] }))
      .toEqual({ index: 0, matched: false });
  });
});

describe('Figma visible defaultValue text', () => {
  it('writes the chosen/typed value instead of the placeholder', () => {
    // A prototype select with defaultValue "2" shows "2명" and an input
    // with defaultValue shows the typed text; the Figma handoff wrote
    // the placeholder copy and left defaultValue as manual input, so
    // the designer received a different screen than the prototype.
    const request = {
      id: 'visible-defaults', name: '보이는 기본값',
      root: { component: 'container', children: [
        { component: 'select', props: { label: '인원', options: '1:1명,2:2명', defaultValue: '2', placeholder: '선택하세요' } },
        { component: 'input', props: { label: '이름', placeholder: '이름을 입력하세요', defaultValue: '홍길동' } },
        { component: 'date-picker', props: { label: '날짜', defaultValue: '2026-12-25' } },
        { component: 'toggle-group', props: { label: '기간', options: 'monthly:월간,yearly:연간', defaultValue: 'monthly' } },
        { component: 'select', props: { label: '미해결', defaultValue: '2' } },
        { component: 'input', props: { label: '빈값', placeholder: '입력하세요', defaultValue: '' } },
      ] },
    };
    const { plan, report } = validateCompositionRequest(request, manifest);
    expect(report.errors).toEqual([]);
    const validated = validateAtomManifest(manifest).manifest!;
    const existing = ['container', 'select', 'input', 'date-picker', 'toggle-group'].map((id, i) => ({
      nodeId: String(i + 1), name: `AtomSystem / ${id}`, manifestId: id, isComponentSet: true,
    }));
    const assembly = planCompositionAssembly(plan!, validated, existing);
    const steps = assembly.steps.slice(1);
    // Option ids resolve to their label; the raw id "2" must never be
    // written into the instance as if it were copy.
    expect(figmaContentTextAssignments(steps[0])).toContainEqual(
      expect.objectContaining({ prop: 'defaultValue', value: '2명' })
    );
    expect(figmaContentTextAssignments(steps[0]).map((a) => a.prop)).not.toContain('placeholder');
    expect(unappliedFigmaContentProps(steps[0])).not.toContain('defaultValue');
    // The hidden placeholder is not manual input either.
    expect(unappliedFigmaContentProps(steps[0])).not.toContain('placeholder');
    expect(unappliedFigmaContentProps(steps[1])).toEqual([]);
    expect(figmaContentTextAssignments(steps[1])).toContainEqual(
      expect.objectContaining({ prop: 'defaultValue', value: '홍길동' })
    );
    expect(figmaContentTextAssignments(steps[1]).map((a) => a.prop)).not.toContain('placeholder');
    expect(figmaContentTextAssignments(steps[2])).toContainEqual(
      expect.objectContaining({ prop: 'defaultValue', value: '2026-12-25' })
    );
    // Toggle-group selection is a highlight, not text: attempted
    // through an exact state variant, not written as copy.
    expect(figmaContentTextAssignments(steps[3]).map((a) => a.prop)).not.toContain('defaultValue');
    expect(attemptedFigmaContentProps(steps[3])).toContain('defaultValue');
    expect(unappliedFigmaContentProps(steps[3])).not.toContain('defaultValue');
    // Without options the chosen label is unknown: stay manual rather
    // than writing the raw option id into Figma.
    expect(figmaContentTextAssignments(steps[4]).map((a) => a.prop)).not.toContain('defaultValue');
    expect(unappliedFigmaContentProps(steps[4])).toContain('defaultValue');
    // An empty default is the synced empty state; placeholder shows.
    expect(figmaContentTextAssignments(steps[5]).map((a) => a.prop)).toContain('placeholder');
    expect(unappliedFigmaContentProps(steps[5])).toEqual([]);
  });
});

describe('Figma index/id state props', () => {
  it('attempts non-default index/id state through exact variant axes', () => {
    // Stepper current / bottom-nav active / pagination currentPage /
    // calendar selected were always manual input, even when the synced
    // set carries an exact axis variant (current=1, active=booking).
    // Default state (page 1, first enabled nav item) is already the
    // synced default and must not be reported as manual input either.
    const request = {
      id: 'index-state', name: '인덱스 상태',
      root: { component: 'container', children: [
        { component: 'stepper', props: { items: '날짜, 옵션, 결제', current: 1 } },
        { component: 'bottom-nav', props: { items: 'home:홈:/, booking:예약:/booking', active: 'booking' } },
        { component: 'pagination', props: { totalPages: 5, currentPage: 1 } },
        { component: 'bottom-nav', props: { items: 'disabled:home:홈:/, booking:예약:/booking', active: 'booking' } },
        { component: 'calendar', props: { selected: '2026-12-25' } },
      ] },
    };
    const { plan, report } = validateCompositionRequest(request, manifest);
    expect(report.errors).toEqual([]);
    const validated = validateAtomManifest(manifest).manifest!;
    const existing = ['container', 'stepper', 'bottom-nav', 'pagination', 'calendar'].map((id, i) => ({
      nodeId: String(i + 1), name: `AtomSystem / ${id}`, manifestId: id, isComponentSet: true,
    }));
    const assembly = planCompositionAssembly(plan!, validated, existing);
    const steps = assembly.steps.slice(1);
    expect(attemptedFigmaContentProps(steps[0])).toContain('current');
    expect(unappliedFigmaContentProps(steps[0])).not.toContain('current');
    expect(attemptedFigmaContentProps(steps[1])).toContain('active');
    expect(unappliedFigmaContentProps(steps[1])).not.toContain('active');
    // Page 1 and first-enabled-item active are the synced defaults.
    expect(unappliedFigmaContentProps(steps[2])).not.toContain('currentPage');
    expect(attemptedFigmaContentProps(steps[2])).not.toContain('currentPage');
    expect(unappliedFigmaContentProps(steps[3])).not.toContain('active');
    expect(attemptedFigmaContentProps(steps[4])).toContain('selected');
    // Axis matching is exact: current=1 must not match another axis
    // that merely carries the value 1, nor current=10.
    expect(pickVariantByAxes(
      ['variant=default, size=1', 'variant=default, current=10', 'variant=default, current=1'],
      { variant: 'default', state: [['current=1']] }
    )).toEqual({ index: 2, matched: true });
    expect(pickVariantByAxes(
      ['variant=default, size=1'],
      { variant: 'default', state: [['current=1']] }
    )).toEqual({ index: 0, matched: false });
  });
});

describe('Figma selection highlight defaultValue', () => {
  it('attempts tabs/toggle-group/radio selection through exact variant axes', () => {
    // Selection-as-highlight defaultValue was always manual input, even
    // when the synced set carries an exact axis variant
    // (selected=yearly). Tabs opening on the first enabled tab is the
    // synced default and must not be reported as manual input either.
    const request = {
      id: 'selection-state', name: '선택 상태',
      root: { component: 'container', children: [
        { component: 'tabs', props: { children: '전체 / 진행 중 / 완료', defaultValue: '진행 중' } },
        { component: 'tabs', props: { children: '전체 / 진행 중 / 완료', defaultValue: '전체' } },
        { component: 'toggle-group', props: { label: '기간', options: 'monthly:월간,yearly:연간', defaultValue: 'yearly' } },
        { component: 'radio', props: { options: 'standard:일반,express:빠른', defaultValue: 'express' } },
      ] },
    };
    const { plan, report } = validateCompositionRequest(request, manifest);
    expect(report.errors).toEqual([]);
    const validated = validateAtomManifest(manifest).manifest!;
    const existing = ['container', 'tabs', 'toggle-group', 'radio'].map((id, i) => ({
      nodeId: String(i + 1), name: `AtomSystem / ${id}`, manifestId: id, isComponentSet: true,
    }));
    const assembly = planCompositionAssembly(plan!, validated, existing);
    const steps = assembly.steps.slice(1);
    expect(attemptedFigmaContentProps(steps[0])).toContain('defaultValue');
    expect(unappliedFigmaContentProps(steps[0])).not.toContain('defaultValue');
    expect(attemptedFigmaContentProps(steps[1])).not.toContain('defaultValue');
    expect(unappliedFigmaContentProps(steps[1])).not.toContain('defaultValue');
    expect(attemptedFigmaContentProps(steps[2])).toContain('defaultValue');
    expect(unappliedFigmaContentProps(steps[2])).not.toContain('defaultValue');
    expect(attemptedFigmaContentProps(steps[3])).toContain('defaultValue');
    expect(unappliedFigmaContentProps(steps[3])).not.toContain('defaultValue');
    expect(figmaStateVariantProps(steps[2])).toContain('defaultValue');
  });
});

describe('Figma numeric state', () => {
  it('attempts slider/rating/progress values through exact variant axes', () => {
    // Numeric state was always manual input, even when the synced set
    // carries an exact axis variant (value=60). Values already showing
    // in the synced default (slider at min, unrated, empty progress)
    // must not be reported as manual input either.
    const request = {
      id: 'numeric-state', name: '숫자 상태',
      root: { component: 'container', children: [
        { component: 'slider', props: { label: '예산', defaultValue: 60 } },
        { component: 'slider', props: { label: '최소', defaultValue: 0 } },
        { component: 'slider', props: { label: '범위', min: 10, defaultValue: 10 } },
        { component: 'rating', props: { label: '평점', defaultValue: 4 } },
        { component: 'rating', props: { label: '미평가', defaultValue: 0 } },
        { component: 'progress', props: { value: 75 } },
        { component: 'progress', props: { value: 0 } },
      ] },
    };
    const { plan, report } = validateCompositionRequest(request, manifest);
    expect(report.errors).toEqual([]);
    const validated = validateAtomManifest(manifest).manifest!;
    const existing = ['container', 'slider', 'rating', 'progress'].map((id, i) => ({
      nodeId: String(i + 1), name: `AtomSystem / ${id}`, manifestId: id, isComponentSet: true,
    }));
    const assembly = planCompositionAssembly(plan!, validated, existing);
    const steps = assembly.steps.slice(1);
    expect(attemptedFigmaContentProps(steps[0])).toContain('defaultValue');
    expect(unappliedFigmaContentProps(steps[0])).not.toContain('defaultValue');
    expect(attemptedFigmaContentProps(steps[1])).not.toContain('defaultValue');
    expect(unappliedFigmaContentProps(steps[1])).not.toContain('defaultValue');
    expect(unappliedFigmaContentProps(steps[2])).not.toContain('defaultValue');
    expect(attemptedFigmaContentProps(steps[3])).toContain('defaultValue');
    expect(unappliedFigmaContentProps(steps[3])).not.toContain('defaultValue');
    expect(unappliedFigmaContentProps(steps[4])).not.toContain('defaultValue');
    expect(attemptedFigmaContentProps(steps[5])).toContain('value');
    expect(unappliedFigmaContentProps(steps[5])).not.toContain('value');
    expect(unappliedFigmaContentProps(steps[6])).not.toContain('value');
    expect(figmaStateVariantProps(steps[0])).toContain('defaultValue');
    expect(figmaStateVariantProps(steps[5])).toContain('value');
    // Axis matching is exact: value=6 must not match value=60.
    expect(pickVariantByAxes(
      ['variant=default, value=60', 'variant=default, value=6'],
      { variant: 'default', state: [['value=6']] }
    )).toEqual({ index: 1, matched: true });
  });
});

describe('Figma numeric config props', () => {
  it('classifies defaults/code-only step and attempts non-default visual config', () => {
    const request = {
      id: 'numeric-config', name: '숫자 설정',
      root: { component: 'container', children: [
        { component: 'slider', props: { label: '기본', min: 0, max: 100, step: 5, showValue: false } },
        { component: 'slider', props: { label: '범위', min: 10, max: 200, showValue: true } },
        { component: 'rating', props: { label: '기본별', max: 5 } },
        { component: 'rating', props: { label: '열별', max: 10 } },
        { component: 'progress', props: { max: 100, showValue: false, indeterminate: false } },
        { component: 'progress', props: { max: 5, showValue: true, indeterminate: true } },
      ] },
    };
    const { plan, report } = validateCompositionRequest(request, manifest);
    expect(report.errors).toEqual([]);
    const validated = validateAtomManifest(manifest).manifest!;
    const existing = ['container', 'slider', 'rating', 'progress'].map((id, i) => ({
      nodeId: String(i + 1), name: `AtomSystem / ${id}`, manifestId: id, isComponentSet: true,
    }));
    const steps = planCompositionAssembly(plan!, validated, existing).steps.slice(1);
    // Defaults already showing + step (interaction granularity, no Figma
    // visual) must not be manual input.
    for (const prop of ['min', 'max', 'step', 'showValue']) {
      expect(unappliedFigmaContentProps(steps[0])).not.toContain(prop);
    }
    expect(unappliedFigmaContentProps(steps[2])).not.toContain('max');
    for (const prop of ['max', 'showValue', 'indeterminate']) {
      expect(unappliedFigmaContentProps(steps[4])).not.toContain(prop);
    }
    // Non-default range/star-count/percent scale and visible value text
    // change what the designer sees: attempt exact axis variants.
    for (const prop of ['min', 'max', 'showValue']) {
      expect(attemptedFigmaContentProps(steps[1])).toContain(prop);
      expect(unappliedFigmaContentProps(steps[1])).not.toContain(prop);
    }
    expect(attemptedFigmaContentProps(steps[3])).toContain('max');
    for (const prop of ['max', 'showValue', 'indeterminate']) {
      expect(attemptedFigmaContentProps(steps[5])).toContain(prop);
      expect(unappliedFigmaContentProps(steps[5])).not.toContain(prop);
    }
  });
});

describe('Figma date config props', () => {
  it('attempts calendar range/disabled days and classifies closed-input constraints code-only', () => {
    const request = {
      id: 'date-config', name: '날짜 설정',
      root: { component: 'container', children: [
        { component: 'calendar', props: { selected: '2026-12-25', min: '2026-12-20', max: '2026-12-31', disabledDates: '2026-12-24,2026-12-26' } },
        { component: 'date-picker', props: { label: '날짜', defaultValue: '2026-12-25', min: '2026-12-20', max: '2026-12-31' } },
        { component: 'input', props: { label: '수량', inputType: 'number', min: 1, max: 10, step: 1 } },
      ] },
    };
    const { plan, report } = validateCompositionRequest(request, manifest);
    expect(report.errors).toEqual([]);
    const validated = validateAtomManifest(manifest).manifest!;
    const existing = ['container', 'calendar', 'date-picker', 'input'].map((id, i) => ({
      nodeId: String(i + 1), name: `AtomSystem / ${id}`, manifestId: id, isComponentSet: true,
    }));
    const steps = planCompositionAssembly(plan!, validated, existing).steps.slice(1);
    // Calendar range/disabled days grey out visible day cells: attempt
    // exact axis variants instead of always reporting manual input.
    for (const prop of ['min', 'max']) {
      expect(attemptedFigmaContentProps(steps[0])).toContain(prop);
      expect(unappliedFigmaContentProps(steps[0])).not.toContain(prop);
    }
    // disabledDates is a comma list no axis name can carry: it stays
    // manual so the designer greys those days out by hand.
    expect(unappliedFigmaContentProps(steps[0])).toContain('disabledDates');
    // Closed date-picker/input show only the value; min/max/step are
    // validation constraints with nowhere to put them in Figma.
    for (const prop of ['min', 'max']) {
      expect(unappliedFigmaContentProps(steps[1])).not.toContain(prop);
      expect(attemptedFigmaContentProps(steps[1])).not.toContain(prop);
    }
    for (const prop of ['min', 'max', 'step']) {
      expect(unappliedFigmaContentProps(steps[2])).not.toContain(prop);
      expect(attemptedFigmaContentProps(steps[2])).not.toContain(prop);
    }
  });
});

describe('Figma boolean visual config props', () => {
  it('classifies synced defaults and attempts non-default toggles', () => {
    const request = {
      id: 'boolean-config', name: '토글 설정',
      root: { component: 'container', props: { gutters: true, center: true }, children: [
        { component: 'input', props: { label: '기본', inputType: 'password', clearable: false, passwordToggle: false } },
        { component: 'input', props: { label: '지우기', inputType: 'password', clearable: true, passwordToggle: true } },
        { component: 'modal', props: { title: '기본', showCloseButton: true } },
        { component: 'modal', props: { title: '닫기없음', showCloseButton: false } },
        { component: 'table', props: { columns: '항목', rows: '값', striped: false, hoverable: true } },
        { component: 'table', props: { columns: '항목', rows: '값', striped: true, hoverable: false } },
        { component: 'chart', props: { data: '1월:10', showGrid: true, showPoints: true } },
        { component: 'chart', props: { data: '1월:10', showGrid: false, showPoints: false } },
        { component: 'sidebar', props: { collapsed: false } },
        { component: 'sidebar', props: { collapsed: true } },
      ] },
    };
    const { plan, report } = validateCompositionRequest(request, manifest);
    expect(report.errors).toEqual([]);
    const validated = validateAtomManifest(manifest).manifest!;
    const existing = ['container', 'input', 'modal', 'table', 'chart', 'sidebar'].map((id, i) => ({
      nodeId: String(i + 1), name: `AtomSystem / ${id}`, manifestId: id, isComponentSet: true,
    }));
    const steps = planCompositionAssembly(plan!, validated, existing).steps;
    // Defaults already showing in the synced instance need no input.
    for (const prop of ['gutters', 'center']) {
      expect(unappliedFigmaContentProps(steps[0])).not.toContain(prop);
      expect(attemptedFigmaContentProps(steps[0])).not.toContain(prop);
    }
    const defaults: [number, string[]][] = [
      [1, ['clearable', 'passwordToggle']],
      [3, ['showCloseButton']],
      [5, ['striped', 'hoverable']],
      [7, ['showGrid', 'showPoints']],
      [9, ['collapsed']],
    ];
    for (const [index, props] of defaults) {
      for (const prop of props) {
        expect(unappliedFigmaContentProps(steps[index])).not.toContain(prop);
        expect(attemptedFigmaContentProps(steps[index])).not.toContain(prop);
      }
    }
    // Non-default toggles change visible chrome: attempt exact variants.
    const attempted: [number, string[]][] = [
      [2, ['clearable', 'passwordToggle']],
      [4, ['showCloseButton']],
      [6, ['striped', 'hoverable']],
      [8, ['showGrid', 'showPoints']],
      [10, ['collapsed']],
    ];
    for (const [index, props] of attempted) {
      for (const prop of props) {
        expect(attemptedFigmaContentProps(steps[index])).toContain(prop);
        expect(unappliedFigmaContentProps(steps[index])).not.toContain(prop);
      }
    }
  });
});

describe('Figma assembly applies plan visibility', () => {
  it('hidden=true is applied by the adapter, hidden=false is the visible default', () => {
    const request = {
      name: '예약',
      root: {
        component: 'container',
        children: [
          { component: 'alert', props: { title: '마감 임박', hidden: true } },
          { component: 'alert', props: { title: '안내', hidden: false } },
        ],
      },
    };
    const { plan, report } = validateCompositionRequest(request, manifest);
    expect(report.errors).toEqual([]);
    const validated = validateAtomManifest(manifest).manifest!;
    const existing = ['container', 'alert'].map((id, i) => ({
      nodeId: String(i + 1), name: `AtomSystem / ${id}`, manifestId: id, isComponentSet: true,
    }));
    const assembly = planCompositionAssembly(plan!, validated, existing);
    // Neither value is manual input: true hides the assembled node,
    // false is already how a synced instance shows.
    expect(assembly.unappliedContentProps.filter((p) => p.prop === 'hidden')).toEqual([]);
    expect(assembly.contentComplete).toBe(true);
    const code = fs.readFileSync(
      path.join(process.cwd(), 'packages/figma-plugin/src/code.ts'), 'utf-8'
    );
    expect(code).toContain('visible = false');
  });
});
