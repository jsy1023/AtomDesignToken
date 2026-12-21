import { describe, expect, it } from 'vitest';
import { auditSlopPlan, auditSlopSource } from '../lib/services/slopAudit';

const rules = (findings: { rule: string }[]) => findings.map((f) => f.rule);

describe('slopAudit source rules', () => {
  it('flags gradient, glow blur, decorative shadow and hover lift with line numbers', () => {
    const src = [
      'export const Hero = () => (',
      '  <section className="bg-gradient-to-r from-blue-500 shadow-xl hover:-translate-y-1 backdrop-blur">',
      '    <h1 style={{ background: "linear-gradient(red, blue)" }}>Hi</h1>',
      '  </section>',
      ');',
    ].join('\n');
    const findings = auditSlopSource({ file: 'Hero.tsx', content: src });
    expect(rules(findings)).toContain('gradient');
    expect(rules(findings)).toContain('glow-blur');
    expect(rules(findings)).toContain('decorative-shadow');
    expect(rules(findings)).toContain('hover-lift');
    expect(findings.find((f) => f.rule === 'gradient')?.path).toBe('Hero.tsx:2');
    expect(findings.every((f) => f.suggestion.length > 0)).toBe(true);
  });

  it('allows overlay shadows and atom-ignore lines', () => {
    const src = [
      '<div role="dialog" className="shadow-xl">modal</div>',
      '<div className="bg-gradient-to-r" /> {/* atom-ignore: chart legend */}',
      '// atom-ignore-start: quoted example',
      '<div className="shadow-lg" />',
      '// atom-ignore-end',
    ].join('\n');
    expect(auditSlopSource({ file: 'a.tsx', content: src })).toEqual([]);
  });

  it('flags nested Card in JSX and cliche copy as warning', () => {
    const src = '<Card><Card>Revolutionize your workflow — unleash the power</Card></Card>';
    const findings = auditSlopSource({ file: 'a.tsx', content: src });
    expect(rules(findings)).toContain('nested-card');
    const cliche = findings.find((f) => f.rule === 'cliche-copy');
    expect(cliche?.severity).toBe('warning');
  });

  it('clean flat source passes', () => {
    const src = '<section className="atom-section"><h1>가격</h1><p>월 9,900원부터</p></section>';
    expect(auditSlopSource({ file: 'a.tsx', content: src })).toEqual([]);
  });
});

describe('slopAudit plan rules', () => {
  const card = (t: string) => ({ component: 'card', props: { children: t } });
  const section3 = (t: string) => ({
    component: 'section',
    children: [card(t + '1'), card(t + '2'), card(t + '3')],
  });

  it('flags nested card, monotone 3-card sections, badge spam', () => {
    const plan = {
      root: {
        component: 'layout',
        children: [
          { component: 'layout', props: { as: 'main' }, children: [
            { component: 'heading', props: { as: 'h1', children: '홈' } },
            section3('a'),
            section3('b'),
            {
              component: 'section',
              children: [
                { component: 'card', children: [{ component: 'card' }, { component: 'badge' }, { component: 'badge' }, { component: 'badge' }] },
              ],
            },
          ] },
          { component: 'footer', props: { brand: 'Atom' } },
        ],
      },
    };
    const findings = auditSlopPlan(plan as never, { homepage: true });
    expect(rules(findings)).toContain('nested-card');
    expect(rules(findings)).toContain('monotone-grid');
    expect(rules(findings)).toContain('badge-spam');
    expect(rules(findings)).not.toContain('heading-landmark');
  });

  it('flags missing/duplicate h1 and missing main/footer on homepage plans', () => {
    const noH1 = auditSlopPlan({ root: { component: 'layout', children: [{ component: 'text', props: { children: 'x' } }] } } as never, { homepage: true });
    expect(rules(noH1)).toContain('heading-landmark');
    const twoH1 = auditSlopPlan({
      root: { component: 'layout', children: [
        { component: 'layout', props: { as: 'main' }, children: [
          { component: 'heading', props: { as: 'h1', children: 'a' } },
          { component: 'heading', props: { as: 'h1', children: 'b' } },
        ] },
        { component: 'footer' },
      ] },
    } as never, { homepage: true });
    expect(twoH1.filter((f) => f.rule === 'heading-landmark')).toHaveLength(1);
    // Non-homepage plans are not held to landmark rules.
    expect(auditSlopPlan({ root: { component: 'card' } } as never)).toEqual([]);
  });

  it('clean homepage plan passes with zero findings', () => {
    const plan = {
      root: { component: 'layout', children: [
        { component: 'layout', props: { as: 'main' }, children: [
          { component: 'heading', props: { as: 'h1', children: '토큰에서 화면까지' } },
          { component: 'split', children: [
            { component: 'text', props: { children: '설명' } },
            { component: 'media', props: { src: '/a.png', alt: '화면' } },
          ] },
          section3('기능'),
        ] },
        { component: 'footer', props: { brand: 'Atom' } },
      ] },
    };
    expect(auditSlopPlan(plan as never, { homepage: true })).toEqual([]);
  });
});
