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

  it('flags React inline-style camelCase equivalents (boxShadow/backdropFilter/transform)', () => {
    const src = [
      '<section style={{ boxShadow: "0 10px 30px rgba(0,0,0,0.3)" }}>',
      '<div style={{ backdropFilter: "blur(12px)" }} />',
      '<div style={{ transform: "translateY(-4px)" }} />',
      '</section>',
    ].join('\n');
    const findings = auditSlopSource({ file: 'Hero.tsx', content: src });
    expect(rules(findings)).toContain('glow-blur');
    expect(rules(findings)).toContain('hover-lift');
    expect(findings.filter((f) => f.rule === 'glow-blur')).toHaveLength(2);
  });

  it('flags modern Tailwind spellings of the same banned decoration', () => {
    const src = [
      // Tailwind v4 renamed bg-gradient-to-* to bg-linear-to-* and
      // added bg-radial/bg-conic; the audit only knew the v3 spelling.
      '<section className="bg-linear-to-r from-blue-500 to-purple-500">',
      '<div className="bg-radial from-white to-transparent" />',
      // Small/inner/arbitrary shadows are banned classes too, not only
      // lg/xl/2xl; drop-shadow is the filter spelling of the same glow.
      '<div className="shadow-sm" />',
      '<div className="shadow-inner" />',
      '<div className="shadow-[0_10px_30px_rgba(0,0,0,0.3)]" />',
      '<div className="drop-shadow-lg" />',
      // Lift behind a variant prefix or arbitrary value is still lift.
      '<div className="group-hover:-translate-y-1" />',
      '<div className="hover:translate-y-[-4px]" />',
    ].join('\n');
    const findings = auditSlopSource({ file: 'Hero.tsx', content: src });
    expect(findings.filter((f) => f.rule === 'gradient')).toHaveLength(2);
    expect(findings.filter((f) => f.rule === 'decorative-shadow')).toHaveLength(4);
    expect(findings.filter((f) => f.rule === 'hover-lift')).toHaveLength(2);
  });

  it('allows token/none inline shadows and non-lift transforms', () => {
    const src = [
      '<div style={{ boxShadow: "var(--atom-shadow-sm)" }} />',
      '<div style={{ boxShadow: "none", transform: "translateY(4px)" }} />',
    ].join('\n');
    expect(auditSlopSource({ file: 'a.tsx', content: src })).toEqual([]);
  });

  it('flags decorative blur blobs and hover zoom, allows small image blur', () => {
    const src = [
      '<div className="absolute rounded-full blur-3xl" />',
      '<div style={{ filter: "blur(40px)" }} />',
      '<div className="transition group-hover:scale-105" />',
      '<div className="hover:scale-[1.03]" />',
      // Small blur is an image-placeholder treatment, not a glow blob.
      '<img className="blur-sm" />',
      '<div style={{ filter: "blur(4px)" }} />',
      '<div className="hover:scale-100" />',
    ].join('\n');
    const findings = auditSlopSource({ file: 'a.tsx', content: src });
    expect(findings.filter((f) => f.rule === 'glow-blur')).toHaveLength(2);
    expect(findings.filter((f) => f.rule === 'hover-lift')).toHaveLength(2);
    expect(findings).toHaveLength(4);
  });

  it('flags bare shadow, blur-md and text/filter glow spellings', () => {
    const src = [
      // Bare `shadow`/`drop-shadow` is the default-size utility, and
      // blur-md is 12px — the same threshold filter: blur(12px) flags.
      '<div className="rounded border shadow" />',
      '<div className={cn("p-4 drop-shadow")} />',
      '<div className="absolute blur-md" />',
      '.hero { text-shadow: 0 0 24px rgba(59,130,246,0.8); }',
      '<div style={{ filter: "drop-shadow(0 0 16px rgba(59,130,246,0.8))" }} />',
      // A token-category id and small blur are not decoration.
      "{ id: 'shadow', label: '그림자' }",
      '<img className="blur-sm" />',
      '<div role="dialog" className="shadow" />',
    ].join('\n');
    const findings = auditSlopSource({ file: 'a.tsx', content: src });
    expect(findings.filter((f) => f.rule === 'decorative-shadow')).toHaveLength(2);
    expect(findings.filter((f) => f.rule === 'glow-blur')).toHaveLength(3);
    expect(findings).toHaveLength(5);
  });

  it('flags modern CSS color functions, chained backdrop blur and rem blur', () => {
    const src = [
      // oklch/hsl are the same raw shadow color as hex/rgba; only the
      // older spellings were known, so modern consumer CSS passed.
      '.a { box-shadow: 0 10px 30px oklch(0.6 0.2 250); }',
      '.b { box-shadow: 0 10px 30px hsl(220 90% 56% / 0.3); }',
      '.c { text-shadow: 0 0 12px oklab(0.7 0.1 -0.1); }',
      '<div style={{ boxShadow: "0 10px 30px lch(50% 60 250)" }} />',
      '.d { filter: drop-shadow(0 0 12px hsla(220, 90%, 56%, 0.8)); }',
      // Glass recipes chain saturate() before blur(); requiring blur
      // immediately after the colon let the standard spelling pass.
      '.e { backdrop-filter: saturate(180%) blur(12px); }',
      '.f { -webkit-backdrop-filter: saturate(180%) blur(12px); }',
      // 0.75rem/0.75em is the same 12px blur threshold in relative units,
      // including the arbitrary-value utility spelling.
      '.g { filter: blur(1rem); }',
      '<div style={{ filter: "blur(0.75em)" }} />',
      '<div className="absolute blur-[1rem]" />',
      // Token shadows, token color-mix rings, saturate-only backdrop and
      // small relative blur stay clean.
      '.h { box-shadow: var(--atom-shadow-sm); }',
      '.i { box-shadow: 0 0 0 3px color-mix(in srgb, var(--atom-color-primary) 30%, transparent); }',
      '.j { backdrop-filter: saturate(180%); }',
      '.k { filter: blur(0.25rem); }',
      '<img className="blur-[4px]" />',
    ].join('\n');
    const findings = auditSlopSource({ file: 'a.css', content: src });
    expect(findings.filter((f) => f.rule === 'glow-blur')).toHaveLength(10);
    expect(findings).toHaveLength(10);
  });

  it('flags named-color, color-mix raw and colorless shadow spellings', () => {
    const src = [
      // Named colors are the same raw shadow color as hex/rgba; only
      // function/hex spellings were known, so `black`/`rebeccapurple`
      // and a raw color inside color-mix passed check slop.
      '.a { box-shadow: 0 10px 30px black; }',
      '.b { text-shadow: 0 0 12px rebeccapurple; }',
      '.c { box-shadow: 0 0 24px color-mix(in srgb, red 40%, transparent); }',
      '<div style={{ boxShadow: "0 10px 30px navy" }} />',
      '.d { filter: drop-shadow(0 0 16px dodgerblue); }',
      // currentColor and a colorless shadow (implicit currentColor)
      // are the same glow without a color token.
      '.e { box-shadow: 0 10px 30px currentColor; }',
      '.f { box-shadow: 0 10px 30px; }',
      '<div style={{ textShadow: "0 0 12px" }} />',
      '.g { filter: drop-shadow(0 0 16px); }',
      // Token shadows, token color-mix rings, transparent/none and
      // color words inside token names stay clean.
      '.h { box-shadow: var(--atom-shadow-sm); }',
      '.i { box-shadow: 0 0 0 3px color-mix(in srgb, var(--atom-color-red) 30%, transparent); }',
      '.j { box-shadow: 0 10px 30px transparent; }',
      '.k { box-shadow: none; }',
      '<div style={{ boxShadow: "var(--atom-shadow-red)" }} />',
    ].join('\n');
    const findings = auditSlopSource({ file: 'a.css', content: src });
    expect(findings.filter((f) => f.rule === 'glow-blur')).toHaveLength(9);
    expect(findings).toHaveLength(9);
  });

  it('flags Tailwind v4 inset-shadow and text-shadow utilities', () => {
    const src = [
      // Tailwind v4 added inset-shadow-* and text-shadow-* utilities;
      // the shadow-size pattern only knew shadow-*/drop-shadow-*, and
      // the hyphen before `shadow` blocked the lookbehind, so both
      // spellings of the banned decoration passed check slop.
      '<div className="inset-shadow-sm" />',
      '<div className="inset-shadow-[0_2px_8px_red]" />',
      '<div className="rounded inset-shadow" />',
      '<h1 className="text-shadow-lg">제목</h1>',
      '<p className="text-shadow-[0_0_12px_blue]">본문</p>',
      '<p className={cn("font-bold text-shadow")}>본문</p>',
      // none resets and overlay surfaces stay clean, as with shadow-*.
      '<div className="inset-shadow-none text-shadow-none" />',
      '<div role="dialog" className="inset-shadow-sm text-shadow-lg" />',
    ].join('\n');
    const findings = auditSlopSource({ file: 'a.tsx', content: src });
    expect(findings.filter((f) => f.rule === 'decorative-shadow')).toHaveLength(6);
    expect(findings).toHaveLength(6);
  });

  it('flags percent hover zoom and vendor-prefixed filter blur spellings', () => {
    const src = [
      // Arbitrary percent zoom is the same hover lift as scale-105 /
      // scale-[1.03]; only the decimal spelling was known.
      '<div className="hover:scale-[105%]" />',
      '<div className="group-hover:scale-x-[102%]" />',
      '<div className="hover:scale-y-[101%]" />',
      // Vendor-prefixed filter is the same glow blur as filter /
      // backdrop-filter; the lookbehind excluded both spellings.
      '<div style={{ WebkitFilter: "blur(40px)" }} />',
      '<div style={{ webkitFilter: "blur(12px)" }} />',
      '.a { -webkit-filter: blur(40px); }',
      '.b { -webkit-filter: saturate(180%) blur(1rem); }',
      // No-zoom resets and small placeholder blur stay clean.
      '<div className="hover:scale-[100%]" />',
      '<div className="hover:scale-100" />',
      '<div style={{ WebkitFilter: "blur(4px)" }} />',
      '.c { -webkit-filter: blur(4px); }',
      '.d { -webkit-filter: blur(0.25rem); }',
    ].join('\n');
    const findings = auditSlopSource({ file: 'a.tsx', content: src });
    expect(findings.filter((f) => f.rule === 'hover-lift')).toHaveLength(3);
    expect(findings.filter((f) => f.rule === 'glow-blur')).toHaveLength(4);
    expect(findings).toHaveLength(7);
  });

  it('flags CSS :hover zoom, arbitrary-property hover and calc blur spellings', () => {
    const src = [
      // Hand-written CSS spells hover zoom as a :hover rule, not a
      // Tailwind class; only hover:scale-* was known, so both the
      // one-line and the block form passed check slop.
      '.a:hover { transform: scale(1.05); }',
      '.b:hover {',
      '  transform: translateY(-4px) scaleX(102%);',
      '}',
      '.c {',
      '  &:hover { transform: scaleY(1.03); }',
      '}',
      // Tailwind arbitrary properties carry the same declarations.
      '<div className="hover:[transform:scale(1.05)]" />',
      '<div className="group-hover:[transform:translateY(-4px)]" />',
      // calc() around the blur length hid it from the px/rem parser.
      '.d { filter: blur(calc(2rem)); }',
      '.e { filter: blur(calc(8px + 8px)); }',
      '<div className="blur-[calc(1rem)]" />',
      '<div style={{ filter: "blur(calc(0.75rem))" }} />',
      // Resets, shrink-on-press, non-hover scale and small calc blur
      // stay clean.
      '.f:hover { transform: scale(1); }',
      '.g:active { transform: scale(0.97); }',
      '.h { transform: scale(1.2); }',
      '.i:hover { color: var(--atom-color-primary); }',
      '.j { filter: blur(calc(0.25rem)); }',
      '.k { filter: blur(calc(var(--atom-space-1))); }',
      '<div className="hover:[transform:scale(1)]" />',
    ].join('\n');
    const findings = auditSlopSource({ file: 'a.css', content: src });
    expect(findings.filter((f) => f.rule === 'hover-lift')).toHaveLength(5);
    expect(findings.filter((f) => f.rule === 'glow-blur')).toHaveLength(4);
    expect(findings).toHaveLength(9);
  });

  it('flags badge spam in JSX cards and sections like the plan audit', () => {
    const src = [
      // Plan audit caps badges at 2 per card / 5 per section, but the
      // source audit never counted <Badge>, so hand-written JSX (the
      // common homepage path) passed check slop with badge spam.
      '<Card>',
      '  <Badge>신규</Badge><Badge>인기</Badge>',
      '  <Badge>추천</Badge>',
      '</Card>',
      '<Card><Badge>하나</Badge><Badge>둘</Badge></Card>',
      '<section>',
      '  <Badge>1</Badge><Badge>2</Badge><Badge>3</Badge>',
      '  <Badge>4</Badge><Badge>5</Badge><Badge>6</Badge>',
      '</section>',
      '<Badge>카드 밖</Badge>',
    ].join('\n');
    const findings = auditSlopSource({ file: 'a.tsx', content: src });
    const spam = findings.filter((f) => f.rule === 'badge-spam');
    expect(spam).toHaveLength(2);
    expect(spam.every((f) => f.severity === 'warning')).toBe(true);
    expect(spam[0].path).toBe('a.tsx:3');
  });

  it('flags consecutive 3-card sections in JSX like the plan audit', () => {
    // Plan audit bans monotone 3-card sections, but the source audit
    // never counted sections/grids/cards, so hand-written JSX passed.
    const gridSection = (t: string) => [
      '<Section>',
      '  <Grid cols={3}>',
      `    <Card>${t}1</Card>`,
      `    <Card>${t}2</Card>`,
      `    <Card>${t}3</Card>`,
      '  </Grid>',
      '</Section>',
    ];
    const src = ['<main>', ...gridSection('a'), ...gridSection('b'), '</main>'].join('\n');
    const findings = auditSlopSource({ file: 'page.tsx', content: src });
    const monotone = findings.filter((f) => f.rule === 'monotone-grid');
    expect(monotone).toHaveLength(1);
    expect(monotone[0].severity).toBe('warning');
    expect(monotone[0].path).toBe('page.tsx:9');
    // A single 3-card section, a 2-col grid, and sections separated by
    // a different block are not monotone.
    const single = ['<main>', ...gridSection('a'), '</main>'].join('\n');
    expect(auditSlopSource({ file: 'a.tsx', content: single })).toEqual([]);
    const separated = [
      '<main>', ...gridSection('a'), '<Split><p>비교</p></Split>', ...gridSection('b'), '</main>',
    ].join('\n');
    expect(rules(auditSlopSource({ file: 'a.tsx', content: separated })))
      .not.toContain('monotone-grid');
    const twoCol = [
      '<main>',
      '<Section><Grid cols={2}><Card>a</Card><Card>b</Card><Card>c</Card></Grid></Section>',
      '<Section><Grid cols={2}><Card>d</Card><Card>e</Card><Card>f</Card></Grid></Section>',
      '</main>',
    ].join('\n');
    expect(rules(auditSlopSource({ file: 'a.tsx', content: twoCol })))
      .not.toContain('monotone-grid');
  });

  it('flags duplicate h1/main/footer in one file like the plan audit', () => {
    // Plan audit bans duplicate h1/main/footer, but the source audit
    // never counted landmarks, so hand-written JSX passed check slop.
    const src = [
      '<main>',
      '  <Heading as="h1">제목</Heading>',
      '  <h1>또 다른 제목</h1>',
      '</main>',
      '<Layout as="main"><p>본문</p></Layout>',
      '<Footer />',
      '<footer>하단</footer>',
    ].join('\n');
    const findings = auditSlopSource({ file: 'page.tsx', content: src })
      .filter((f) => f.rule === 'heading-landmark');
    expect(findings.map((f) => f.path)).toEqual(['page.tsx:3', 'page.tsx:5', 'page.tsx:7']);
    expect(findings.every((f) => f.severity === 'error')).toBe(true);
    // One of each (the normal page shape) stays clean, and a fragment
    // file with none is not judged — a layout may supply them.
    const clean = '<main><Heading as="h1">제목</Heading></main><Footer />';
    expect(auditSlopSource({ file: 'page.tsx', content: clean })).toEqual([]);
    expect(auditSlopSource({ file: 'Hero.tsx', content: '<section><h2>소개</h2></section>' }))
      .toEqual([]);
    // A tag spelled inside a string label is copy, not markup.
    const labelled = '<XRay label="--atom-typography-4xl · <h1>"><h1>제목</h1></XRay>';
    expect(auditSlopSource({ file: 'Hero.tsx', content: labelled })).toEqual([]);
    // A tag spelled inside a comment is documentation, not markup:
    // the Footer component's own doc comment ("one semantic <footer>:")
    // was counted as a second footer landmark.
    const commented = [
      '/**',
      ' * Brand and legal line in one semantic <footer>:',
      ' * exactly one <h1> and one <main> per page.',
      ' */',
      'export const F = () => <footer>하단</footer>;',
      '// <h1>예시</h1> and <main>예시</main> in a line comment',
      'export const P = () => <main><h1>제목</h1></main>;',
    ].join('\n');
    expect(auditSlopSource({ file: 'Footer.tsx', content: commented })).toEqual([]);
  });

  it('flags heading-level skips in one file like the plan audit', () => {
    // Plan audit bans h1 -> h4 jumps, but the source audit only counted
    // duplicate landmarks, so hand-written JSX skips passed check slop.
    const src = [
      '<main>',
      '  <Heading as="h1">제목</Heading>',
      '  <Heading as="h3">단계 건너뛴 소제목</Heading>',
      '  <h2>섹션</h2>',
      '  <h4>또 건너뜀</h4>',
      '</main>',
    ].join('\n');
    const findings = auditSlopSource({ file: 'page.tsx', content: src })
      .filter((f) => f.rule === 'heading-landmark');
    expect(findings.map((f) => f.path)).toEqual(['page.tsx:3', 'page.tsx:5']);
    // One step at a time (and back up) stays clean; a fragment whose
    // first heading is h2 is not judged — a layout may supply the h1.
    const clean = '<h2>섹션</h2><Heading>소제목</Heading><h3>세부</h3><h2>다음 섹션</h2>';
    expect(auditSlopSource({ file: 'Hero.tsx', content: clean })).toEqual([]);
    // A bare Heading renders h2, so h4 right after it is a skip.
    const bare = '<Heading>섹션</Heading><h4>건너뜀</h4>';
    expect(auditSlopSource({ file: 'Hero.tsx', content: bare })
      .filter((f) => f.rule === 'heading-landmark')).toHaveLength(1);
  });

  it('sees multiline opening tags (Prettier formatting) like single-line ones', () => {
    // Each attribute on its own line is the default formatter output;
    // structural checks keyed on `<Tag ...>` per line missed all of
    // these when the opening tag spanned lines.
    const nested = ['<Card', '  className="p-4"', '>', '  <Card>inner</Card>', '</Card>'].join('\n');
    expect(rules(auditSlopSource({ file: 'a.tsx', content: nested }))).toContain('nested-card');

    const badges = ['<Card>', '<Badge', '>a</Badge><Badge', '>b</Badge><Badge', '>c</Badge>', '</Card>'].join('\n');
    expect(rules(auditSlopSource({ file: 'a.tsx', content: badges }))).toContain('badge-spam');

    const dupH1 = ['<h1', '>a</h1>', '<h1', '>b</h1>'].join('\n');
    const dupFindings = auditSlopSource({ file: 'a.tsx', content: dupH1 });
    expect(rules(dupFindings)).toContain('heading-landmark');
    // Findings keep the line the tag starts on.
    expect(dupFindings.find((f) => f.rule === 'heading-landmark')?.path).toBe('a.tsx:3');

    const skip = ['<Heading', '  as="h1"', '>제목</Heading>', '<Heading as="h4">소제목</Heading>'].join('\n');
    expect(rules(auditSlopSource({ file: 'a.tsx', content: skip }))).toContain('heading-landmark');

    // Content after a multiline tag's closing > stays visible, and a
    // clean multiline tag produces no findings.
    const clean = ['<Section', '  surface="default"', '>', '  <h1>가격</h1>', '</Section>'].join('\n');
    expect(auditSlopSource({ file: 'a.tsx', content: clean })).toEqual([]);
  });

  it('tracks Card nesting by token order, not per-line counts', () => {
    // Sibling cards sharing a line (compact/generated JSX) are not
    // nested; counting opens per line flagged them as nested.
    const siblings = '<div><Card>a</Card><Card>b</Card><Card /></div>';
    expect(auditSlopSource({ file: 'a.tsx', content: siblings })).toEqual([]);
    // A self-closing card inside a card is still a nested card; the
    // per-line count subtracted self-closing opens and missed it.
    const selfClosing = ['<Card>', '  <Card />', '</Card>'].join('\n');
    const findings = auditSlopSource({ file: 'a.tsx', content: selfClosing });
    expect(rules(findings)).toContain('nested-card');
    expect(findings.find((f) => f.rule === 'nested-card')?.path).toBe('a.tsx:2');
    expect(rules(auditSlopSource({ file: 'a.tsx', content: '<Card><Card /></Card>' })))
      .toContain('nested-card');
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

  it('flags heading order breaks and duplicate main/footer landmarks on homepage plans', () => {
    const plan = {
      root: { component: 'layout', children: [
        // Default Heading renders h2: a section heading before the h1
        // breaks the document outline screen readers navigate by.
        { component: 'heading', props: { children: '먼저 나온 섹션 제목' } },
        { component: 'layout', props: { as: 'main' }, children: [
          { component: 'heading', props: { as: 'h1', children: '제목' } },
          { component: 'heading', props: { as: 'h4', children: '단계 건너뛴 소제목' } },
        ] },
        { component: 'layout', props: { as: 'main' }, children: [
          { component: 'text', props: { children: '두 번째 main' } },
        ] },
        { component: 'footer', props: { brand: 'A' } },
        { component: 'footer', props: { brand: 'B' } },
      ] },
    };
    const findings = auditSlopPlan(plan as never, { homepage: true })
      .filter((f) => f.rule === 'heading-landmark');
    // h2-before-h1, h1->h4 skip, duplicate main, duplicate footer.
    expect(findings).toHaveLength(4);
    expect(findings.map((f) => f.message).join(' ')).toContain('h1');
    expect(findings.map((f) => f.message).join(' ')).toContain('main');
    expect(findings.map((f) => f.message).join(' ')).toContain('footer');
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
