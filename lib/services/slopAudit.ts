// Anti-AI-Slop audit: deterministic (no-LLM) detection of the decorative
// patterns the design rules ban — gradients, glow/blur, decorative shadows
// and hover lifts, nested cards, monotone 3-card grids, badge spam,
// heading/landmark hierarchy breaks, and cliche placeholder copy.
// Pure over source text and composition plans so CLI, MCP, and plan
// validation can share one rule set. Intentional uses opt out per line
// with `atom-ignore` (or an atom-ignore-start/end block), matching the
// refactor engine's convention.

export type SlopRule =
  | 'gradient'
  | 'glow-blur'
  | 'decorative-shadow'
  | 'hover-lift'
  | 'nested-card'
  | 'monotone-grid'
  | 'badge-spam'
  | 'heading-landmark'
  | 'cliche-copy';

export interface SlopFinding {
  rule: SlopRule;
  severity: 'error' | 'warning';
  /** `file:line` for source findings, plan node path for plan findings. */
  path: string;
  message: string;
  suggestion: string;
}

export interface SlopPlanNode {
  component: string;
  props?: Record<string, string | number | boolean>;
  children?: SlopPlanNode[];
  slots?: Record<string, SlopPlanNode[]>;
}

export interface SlopPlan {
  root: SlopPlanNode;
}

const SUGGESTIONS: Record<SlopRule, string> = {
  gradient: '단색 시맨틱 토큰 표면으로 바꾸세요. 차트 등 의도적 사용이면 atom-ignore 사유를 남기세요.',
  'glow-blur': '글로우·유리 블러 대신 단색 표면과 보더로 위계를 만드세요.',
  'decorative-shadow': '일반 카드·버튼의 장식 그림자를 제거하고 보더·여백으로 구분하세요. 그림자는 모달·드롭다운·토스트 같은 오버레이 전용입니다.',
  'hover-lift': '호버 리프트 대신 색상·보더 변화 같은 정적 피드백을 쓰세요.',
  'nested-card': '카드 안 카드를 풀고 섹션·리스트·보더 구분으로 평탄화하세요.',
  'monotone-grid': '같은 3열 카드 섹션을 연속 배치하지 말고 Split 비대칭, 스펙 바, 리스트, 테이블로 리듬을 바꾸세요.',
  'badge-spam': '배지를 핵심 상태 1~2개로 줄이고 나머지는 본문 텍스트로 쓰세요.',
  'heading-landmark': '홈페이지에는 h1부터 한 단계씩 내려가는 제목 위계와 main/footer 랜드마크가 각각 하나씩 필요합니다. Heading as="h1"을 첫 제목으로, 섹션을 감싸는 Layout as="main" 하나와 Footer 하나를 배치하세요.',
  'cliche-copy': '상투적 AI 카피 대신 실제 제품 수치·기능을 담은 구체적 문구로 바꾸세요.',
};

// CSS named colors (transparent excluded: an invisible shadow is not
// decoration). A named color is the same raw shadow color as hex/rgba,
// including inside color-mix(in srgb, red 40%, transparent).
const NAMED_COLORS = (
  'aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood '
  + 'cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod '
  + 'darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon '
  + 'darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray '
  + 'dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green '
  + 'greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon '
  + 'lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon '
  + 'lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen '
  + 'magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue '
  + 'mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy '
  + 'oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip '
  + 'peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown '
  + 'seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal '
  + 'thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen'
).split(' ').join('|');

function finding(rule: SlopRule, path: string, message: string): SlopFinding {
  return {
    rule,
    severity: rule === 'cliche-copy' || rule === 'monotone-grid' || rule === 'badge-spam' ? 'warning' : 'error',
    path,
    message,
    suggestion: SUGGESTIONS[rule],
  };
}

const CLICHES = [
  'revolutionize',
  'unleash the power',
  'game-changer',
  'game changer',
  'cutting-edge solution',
  'seamless experience',
  '혁신적인 올인원',
  '올인원 솔루션',
  '차세대 혁신',
  '게임 체인저',
];

function clicheIn(text: string): string | null {
  const lower = text.toLowerCase();
  return CLICHES.find((c) => lower.includes(c)) ?? null;
}

// --- Source audit -----------------------------------------------------------

const OVERLAY_HINT = /role=["'](dialog|menu|listbox|tooltip)["']|modal|dropdown|toast|popover|sheet|offcanvas/i;

/** Index of the `>` closing a tag that starts at `start`, skipping
 * quoted strings and `=>`; -1 when the tag is still open at line end. */
function tagCloseIndex(text: string, start: number): number {
  let quote: string | null = null;
  for (let i = start; i < text.length; i += 1) {
    const ch = text[i];
    if (quote) {
      if (ch === quote && text[i - 1] !== '\\') quote = null;
    } else if (ch === '"' || ch === "'" || ch === '`') quote = ch;
    else if (ch === '>' && text[i - 1] !== '=') return i;
  }
  return -1;
}

/**
 * Prettier-style JSX puts each attribute on its own line, so an opening
 * tag often spans lines (`<Card\n className=...>`). Every structural
 * check below is line-based and keyed on `<Tag ...>`, so a multiline
 * tag was invisible: nested cards, badge spam, duplicate h1 and
 * heading skips all passed when formatted that way. Join each multiline
 * tag onto its starting line (findings keep that line number), blank
 * the consumed attribute lines, and leave whatever follows the closing
 * `>` on its own line. Line count is preserved.
 */
function joinMultilineTags(input: string[]): string[] {
  const lines = [...input];
  for (let i = 0; i < lines.length; i += 1) {
    for (;;) {
      let openStart = -1;
      for (const m of lines[i].matchAll(/<\/?[A-Za-z][\w.]*/g)) {
        if (tagCloseIndex(lines[i], m.index) === -1) openStart = m.index;
      }
      if (openStart === -1) break;
      let joined: string | null = null;
      let endLine = -1;
      let remainder = '';
      let acc = lines[i];
      for (let j = i + 1; j < Math.min(lines.length, i + 21); j += 1) {
        acc += ` ${lines[j]}`;
        const close = tagCloseIndex(acc, openStart);
        if (close !== -1) {
          joined = acc.slice(0, close + 1);
          endLine = j;
          // Whatever follows the tag on its closing line stays there.
          remainder = lines[j].slice(close + 1 - (acc.length - lines[j].length));
          break;
        }
      }
      if (joined === null) break;
      for (let j = i + 1; j < endLine; j += 1) lines[j] = '';
      lines[endLine] = remainder;
      lines[i] = joined;
    }
  }
  return lines;
}

/** Evaluate a calc() length expression to px (rem/em at 16px), or 0
 * when it references a var()/unknown unit the audit cannot resolve —
 * token-driven blur stays clean, like the plain-length parser. */
function calcLengthPx(expr: string): number {
  const converted = expr.replace(/_/g, ' ')
    .replace(/([\d.]+)(rem|em|px)\b/gi, (_m, n: string, unit: string) =>
      String(Number(n) * (unit.toLowerCase() === 'px' ? 1 : 16)));
  if (/[a-z%]/i.test(converted)) return 0;
  let pos = 0;
  const parseExpr = (): number => {
    let value = parseTerm();
    while (converted[pos] === ' ') pos += 1;
    while (converted[pos] === '+' || converted[pos] === '-') {
      const op = converted[pos]; pos += 1;
      const rhs = parseTerm();
      value = op === '+' ? value + rhs : value - rhs;
      while (converted[pos] === ' ') pos += 1;
    }
    return value;
  };
  const parseTerm = (): number => {
    let value = parseFactor();
    while (converted[pos] === ' ') pos += 1;
    while (converted[pos] === '*' || converted[pos] === '/') {
      const op = converted[pos]; pos += 1;
      const rhs = parseFactor();
      value = op === '*' ? value * rhs : value / rhs;
      while (converted[pos] === ' ') pos += 1;
    }
    return value;
  };
  const parseFactor = (): number => {
    while (converted[pos] === ' ') pos += 1;
    if (converted[pos] === '(') {
      pos += 1;
      const value = parseExpr();
      if (converted[pos] === ')') pos += 1;
      return value;
    }
    if (converted[pos] === '-') { pos += 1; return -parseFactor(); }
    const num = /^[\d.]+/.exec(converted.slice(pos));
    if (!num) return 0;
    pos += num[0].length;
    return Number(num[0]);
  };
  const value = parseExpr();
  return Number.isFinite(value) ? value : 0;
}

/** Largest blur(calc(...)) length on the line, in px. Wrapping the
 * length in calc() hid it from the plain px/rem parser, so
 * filter: blur(calc(2rem)) passed while blur(2rem) was flagged. */
function calcBlurPx(line: string): number {
  let max = 0;
  const starts = /(?<![-\w])(?:-webkit-|webkit)?filter\s*[:=][^;\n]*?blur\(\s*calc\(|(?<![-\w])blur-\[\s*calc\(/gi;
  for (const m of line.matchAll(starts)) {
    let depth = 1;
    let i = m.index + m[0].length;
    const start = i;
    while (i < line.length && depth > 0) {
      if (line[i] === '(') depth += 1;
      else if (line[i] === ')') depth -= 1;
      i += 1;
    }
    if (depth === 0) max = Math.max(max, calcLengthPx(line.slice(start, i - 1)));
  }
  return max;
}

/** True when a scale()/scaleX()/scaleY() or `scale:` declaration on
 * the line zooms past 1 (or 100%); scale(1) resets and shrink-on-press
 * scale(0.97) stay clean. */
function hasZoomScale(line: string): boolean {
  for (const m of line.matchAll(/scale[XY]?\(\s*([\d.]+)(%?)(?:\s*,\s*([\d.]+)(%?))?\s*\)/gi)) {
    const zoom = (n?: string, pct?: string) => n !== undefined && Number(n) > (pct ? 100 : 1);
    if (zoom(m[1], m[2]) || zoom(m[3], m[4])) return true;
  }
  const prop = /(?:^|[;{\s])scale\s*:\s*([\d.]+)(%?)/i.exec(line);
  return prop !== null && Number(prop[1]) > (prop[2] ? 100 : 1);
}

export function auditSlopSource(source: { file: string; content: string }): SlopFinding[] {
  const findings: SlopFinding[] = [];
  const lines = joinMultilineTags(source.content.split('\n'));
  let ignored = false;
  let cardDepth = 0;
  // Hand-written CSS spells hover zoom as a :hover rule, often with
  // the transform on the next line inside the block; only the
  // Tailwind hover:scale-* class was known, so .card:hover {
  // transform: scale(1.05) } passed. Track brace depth and which
  // depths were opened by a :hover selector.
  let braceDepth = 0;
  const hoverDepths: number[] = [];
  // Badge-spam parity with the plan audit (max 2 per card, 5 per
  // section): hand-written JSX is the common homepage path, and the
  // source audit never counted <Badge>, so spam passed check slop.
  // Each open card/section counts badges in its subtree, like the
  // plan walk; flag once per container at the crossing badge.
  const badgeScopes: { kind: 'card' | 'section'; badges: number; flagged: boolean }[] = [];
  // Monotone-grid parity with the plan audit: two consecutive 3-card
  // sections are banned there, but the source audit never counted
  // sections/grids/cards, so hand-written JSX passed check slop.
  // Track an element stack; each frame aggregates its subtree card
  // count and whether a 3-column grid appears inside, and each parent
  // counts consecutive three-card section-like children (any other
  // element child resets the run, mirroring the plan walk).
  interface Frame {
    tag: string;
    startLine: number;
    cards: number;
    directCards: number;
    hasGrid3: boolean;
    sectionLike: boolean;
    run: number;
  }
  // Heading/landmark parity with the plan audit, narrowed to what one
  // file proves on its own: a second h1/main/footer in the same file
  // is a duplicate landmark no matter what layout wraps it (missing
  // h1/main/footer cannot be judged per file — a layout may supply
  // them — so only duplicates are flagged here).
  const landmarkCounts = { h1: 0, main: 0, footer: 0 };
  // Heading-level skips are provable within one file the same way:
  // h1 -> h3 (or a bare Heading, which renders h2, followed by h4)
  // breaks the outline regardless of what a layout supplies, while
  // the first heading's level cannot be judged per file.
  let prevHeadingLevel: number | null = null;
  let inBlockComment = false;
  const LANDMARK_PATTERNS: { kind: keyof typeof landmarkCounts; label: string; pattern: RegExp }[] = [
    { kind: 'h1', label: 'h1 제목이', pattern: /<h1(?=[\s>])|<Heading[^>]*\bas=h1\b/g },
    { kind: 'main', label: 'main 랜드마크가', pattern: /<main(?=[\s>])|<(?:Layout|Container)[^>]*\bas=main\b/g },
    { kind: 'footer', label: 'footer 랜드마크가', pattern: /<footer(?=[\s>])|<Footer(?=[\s>/])/g },
  ];
  const rootFrame: Frame = { tag: '', startLine: 1, cards: 0, directCards: 0, hasGrid3: false, sectionLike: false, run: 0 };
  const stack: Frame[] = [rootFrame];
  const isGrid3Tag = (tag: string, attrs: string): boolean => {
    if (/(?:^|[\s"':-])(?:atom-)?grid-cols-3(?=[\s"'`])/.test(attrs)) return true;
    if (tag === 'Layout') return /type\s*=\s*["']grid-3col["']/.test(attrs);
    if (tag !== 'Grid') return false;
    const cols = /cols\s*=\s*(?:\{\s*(\d+)\s*\}|["'](\d+)["'])/.exec(attrs);
    // Grid defaults to cols=3, so a bare <Grid> is a 3-column grid.
    return cols === null || Number(cols[1] ?? cols[2]) === 3;
  };
  const closeFrame = (frame: Frame) => {
    const parent = stack[stack.length - 1];
    parent.cards += frame.cards;
    parent.hasGrid3 = parent.hasGrid3 || frame.hasGrid3;
    if (frame.tag === 'Card') parent.directCards += 1;
    const threeCard = frame.sectionLike
      && frame.cards >= 3
      && (frame.hasGrid3 || frame.directCards >= 3);
    parent.run = threeCard ? parent.run + 1 : 0;
    if (parent.run === 2) {
      findings.push(finding(
        'monotone-grid', `${source.file}:${frame.startLine}`,
        '동일한 3열 카드 섹션이 연속 배치됨',
      ));
    }
  };

  lines.forEach((line, index) => {
    const path = `${source.file}:${index + 1}`;
    const inHoverRule = hoverDepths.length > 0 || /:hover\b/.test(line);
    {
      let segmentStart = 0;
      for (let i = 0; i < line.length; i += 1) {
        if (line[i] === '{') {
          braceDepth += 1;
          if (/:hover\b/.test(line.slice(segmentStart, i))) hoverDepths.push(braceDepth);
          segmentStart = i + 1;
        } else if (line[i] === '}') {
          if (hoverDepths[hoverDepths.length - 1] === braceDepth) hoverDepths.pop();
          braceDepth -= 1;
          segmentStart = i + 1;
        } else if (line[i] === ';') segmentStart = i + 1;
      }
    }
    if (line.includes('atom-ignore-start')) { ignored = true; return; }
    if (line.includes('atom-ignore-end')) { ignored = false; return; }
    if (ignored || line.includes('atom-ignore')) return;

    // Tailwind v4 spells the same utilities bg-linear-to-*/bg-radial/
    // bg-conic; v3 bg-gradient-* alone let modern consumer code pass.
    if (/(linear|radial|conic)-gradient\s*\(|bg-gradient-|bg-(linear|radial|conic)(?=[-\s"'`])/.test(line)) { // atom-ignore: detector pattern for banned gradients
      findings.push(finding('gradient', path, '장식 그라데이션 사용'));
    }
    // CSS syntax and the React/Vue inline-style camelCase equivalents:
    // style={{ boxShadow: '0 10px 30px rgba(0,0,0,.3)' }} and
    // backdropFilter: 'blur(12px)' are the same banned decoration the
    // kebab-case patterns catch, and token/none shadows stay clean.
    // A large plain blur (blur-3xl blob, filter: blur(40px)) is the same
    // decorative glow as backdrop blur; small blur (blur-sm, 4px) is an
    // image-placeholder treatment and stays clean. The lookbehind keeps
    // backdrop-blur-* (already flagged above) from double-counting.
    // The 12px threshold in relative units is 0.75rem/em; px-only
    // parsing let filter: blur(1rem) and blur-[1rem] pass.
    // Vendor-prefixed spellings (-webkit-filter, WebkitFilter) are the
    // same property; the lookbehind that keeps backdrop-filter out
    // also excluded both, so prefixed glow blur passed.
    const blurLength = /(?<![-\w])(?:-webkit-|webkit)?filter\s*[:=][^;\n]*?blur\(\s*([\d.]+)(px|rem|em)\s*\)|(?<![-\w])blur-\[\s*([\d.]+)(px|rem|em)\s*\]/i.exec(line);
    const blurPx = blurLength === null ? 0
      : Number(blurLength[1] ?? blurLength[3]) * ((blurLength[2] ?? blurLength[4]).toLowerCase() === 'px' ? 1 : 16);
    // blur-md is 12px, the same threshold the filter check below uses;
    // omitting md let the utility spelling of a flagged blur pass.
    const largeBlur = /(?<![-\w])blur-(md|lg|xl|2xl|3xl)\b/.test(line)
      || blurPx >= 12
      || calcBlurPx(line) >= 12;
    // Kebab text-shadow and filter drop-shadow(...) are the same neon
    // glow as the camelCase forms; only the latter were known.
    // Raw shadow colors include the modern color functions (hsl, oklch,
    // oklab, lab, lch, hwb, color), not only hex/rgba; token var() and
    // color-mix(var(--atom-*)) rings carry none of these and stay clean.
    // Glass recipes chain saturate() before blur(), so backdrop-filter
    // must scan the whole value, not require blur right after the colon.
    // The lookarounds keep color words inside token names
    // (var(--atom-color-red)) clean; currentColor is a raw color too.
    const rawColor = String.raw`(?:#[0-9a-f]{3,8}|(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb|color)\(|(?<![-\w])(?:${NAMED_COLORS}|currentcolor)(?![-\w]))`;
    // A shadow ending in a length has no color token at all: it renders
    // in currentColor, the same glow. Token/var/color-mix values end in
    // `)` and none/transparent carry no trailing length, so they stay
    // clean.
    const colorlessShadow = /(?:box-shadow|text-shadow)\s*:[^;{}]*\d(?:px|rem|em)\s*(?:!important\s*)?(?:;|})|(?:boxShadow|textShadow)\s*[:=]\s*["'`][^"'`]*\d(?:px|rem|em)\s*["'`]|drop-shadow\([^)]*\d(?:px|rem|em)\s*\)/i.test(line); // atom-ignore: detector pattern
    if (new RegExp(String.raw`backdrop-filter\s*:[^;]*blur\(|backdrop-blur|(?:box-shadow|text-shadow)\s*:[^;]*${rawColor}|filter\s*[:=][^;\n]*drop-shadow\([^)]*${rawColor}|(?:backdropFilter|WebkitBackdropFilter)\s*[:=][^;\n]*blur\(|(?:boxShadow|textShadow)\s*[:=][^;\n]*${rawColor}`, 'i').test(line) || largeBlur || colorlessShadow) { // atom-ignore: detector pattern
      findings.push(finding('glow-blur', path, '네온 글로우/유리 블러 사용'));
    }
    // Every shadow utility size is banned on non-overlay surfaces, not
    // only lg/xl/2xl; arbitrary shadow-[...] and drop-shadow-* are the
    // same decoration. Tailwind v4 inset-shadow-*/text-shadow-* are
    // too, and the hyphen before `shadow` blocked the lookbehind, so
    // both spellings passed. The lookbehind keeps token references
    // such as var(--atom-shadow-sm) clean; *-none resets stay clean.
    // Bare `shadow`/`drop-shadow`/`inset-shadow`/`text-shadow` is the
    // default-size utility; require a class attribute or a
    // space-delimited class string so ids and token category names
    // ('shadow') stay clean.
    const bareShadow = /(?:class|className)\s*=\s*(?:\{[^}]*?)?["'`][^"'`]*?(?<![-\w])(?:drop-|inset-|text-)?shadow(?=[\s"'`])|["'`][^"'`]*?\s(?:drop-|inset-|text-)?shadow(?=\s[^"'`]*["'`])/.test(line);
    if ((/(?<![-\w])(?:drop-|inset-|text-)?shadow-(xs|sm|md|lg|xl|2xl|inner)\b|(?<![-\w])(?:drop-|inset-|text-)?shadow-\[/.test(line) || bareShadow) && !OVERLAY_HINT.test(line)) { // atom-ignore: detector pattern
      findings.push(finding('decorative-shadow', path, '비오버레이 장식 그림자 사용'));
    }
    // Hover zoom (hover:scale-105, group-hover:scale-110, arbitrary
    // scale-[1.03]) is the same lift feedback as translate; scale-100
    // resets stay clean. The percent arbitrary spelling
    // (hover:scale-[105%]) is the same zoom as scale-[1.05], and
    // axis variants (scale-x-[1.03]) zoom too; only the plain decimal
    // spelling was known, so both passed.
    // The same zoom in hand-written CSS (:hover rule, tracked above)
    // or a Tailwind arbitrary property (hover:[transform:scale(1.05)])
    // is hover lift too; a non-hover scale(1.2) crop stays clean.
    const hoverZoom = hasZoomScale(line)
      && (inHoverRule || /(?:group-)?hover:\[(?:transform|scale)\b/.test(line));
    if (hoverZoom || /(?:group-)?hover:-translate-y-|hover:translate-y-\[\s*-|transform\s*[:=]\s*['"`]?\s*translateY\(\s*-|(?:group-)?hover:scale-(?:x-|y-)?(?:10[1-9]|1[1-9]\d|[2-9]\d\d)\b|(?:group-)?hover:scale-(?:x-|y-)?\[\s*(?:1\.\d|(?:100\.\d*[1-9]\d*|(?:10[1-9]|1[1-9]\d|[2-9]\d\d)(?:\.\d+)?)\s*%)/.test(line)) { // atom-ignore: detector pattern
      findings.push(finding('hover-lift', path, '호버 리프트 사용'));
    }
    // Nested <Card> in JSX: walk Card tokens in order. Counting opens
    // per line flagged sibling cards sharing a line (compact/generated
    // JSX) as nested and missed a self-closing <Card /> inside a card,
    // because self-closing opens were subtracted from the line total.
    let nestedCardOnLine = false;
    for (const token of line.matchAll(/<(\/?)Card(?=[\s>/])[^>]*?(\/?)>/g)) {
      const [, closing, selfClose] = token;
      if (closing) {
        cardDepth = Math.max(0, cardDepth - 1);
      } else {
        if (cardDepth > 0) nestedCardOnLine = true;
        if (!selfClose) cardDepth += 1;
      }
    }
    if (nestedCardOnLine) {
      findings.push(finding('nested-card', path, 'Card 안에 Card 중첩'));
    }

    for (const token of line.matchAll(/<(\/?)(Card|Badge|Section|section)(?=[\s>/])[^>]*?(\/?)>/g)) {
      const [, closing, tag, selfClose] = token;
      if (tag === 'Badge') {
        if (closing) continue;
        for (const scope of badgeScopes) {
          scope.badges += 1;
          const limit = scope.kind === 'card' ? 2 : 5;
          if (!scope.flagged && scope.badges > limit) {
            scope.flagged = true;
            findings.push(finding(
              'badge-spam', path,
              `${scope.kind === 'card' ? '카드' : '섹션'} 하나에 배지 ${scope.badges}개 이상 (최대 ${limit}개)`,
            ));
          }
        }
      } else if (closing) {
        const kind = tag === 'Card' ? 'card' : 'section';
        for (let i = badgeScopes.length - 1; i >= 0; i -= 1) {
          if (badgeScopes[i].kind === kind) { badgeScopes.splice(i, 1); break; }
        }
      } else if (!selfClose) {
        badgeScopes.push({ kind: tag === 'Card' ? 'card' : 'section', badges: 0, flagged: false });
      }
    }

    for (const token of line.matchAll(/<(\/?)([A-Za-z][\w.]*)([^>]*?)(\/?)>/g)) {
      const [, closing, tag, attrs, selfClose] = token;
      if (closing) {
        // Pop to the matching open tag; unmatched closes are ignored.
        for (let i = stack.length - 1; i >= 1; i -= 1) {
          if (stack[i].tag === tag) {
            while (stack.length > i) closeFrame(stack.pop()!);
            break;
          }
        }
        continue;
      }
      const grid3 = isGrid3Tag(tag, attrs);
      const frame: Frame = {
        tag,
        startLine: index + 1,
        cards: tag === 'Card' ? 1 : 0,
        directCards: 0,
        hasGrid3: grid3,
        sectionLike: tag === 'Section' || tag === 'section' || tag === 'Grid' || grid3,
        run: 0,
      };
      if (selfClose) closeFrame(frame);
      else stack.push(frame);
    }

    // A tag spelled inside a string label ("--atom-typography-4xl ·
    // <h1>") is copy, not markup: protect as="h1"/as="main" values,
    // then blank remaining quoted strings before counting.
    // A tag spelled inside a comment is documentation, not markup
    // (the Footer component's doc comment says "one semantic
    // <footer>:"), so strip block/line comments before counting.
    let uncommented = line;
    if (inBlockComment) {
      const end = uncommented.indexOf('*/');
      if (end === -1) uncommented = '';
      else { uncommented = uncommented.slice(end + 2); inBlockComment = false; }
    }
    uncommented = uncommented.replace(/\/\*[\s\S]*?\*\//g, '');
    if (!inBlockComment && uncommented.includes('/*')) {
      uncommented = uncommented.slice(0, uncommented.indexOf('/*'));
      inBlockComment = true;
    }
    uncommented = uncommented.replace(/(^|[\s{;])\/\/.*$/, '$1');
    const scrubbed = uncommented
      .replace(/\bas\s*=\s*(?:["'](h[1-6]|main)["']|\{\s*["'](h[1-6]|main)["']\s*\})/g, 'as=$1$2')
      .replace(/(["'`])(?:\\.|(?!\1).)*\1/g, '""');
    for (const { kind, label, pattern } of LANDMARK_PATTERNS) {
      for (const _match of scrubbed.matchAll(pattern)) {
        landmarkCounts[kind] += 1;
        if (landmarkCounts[kind] > 1) {
          findings.push(finding(
            'heading-landmark', path,
            `한 파일에 ${label} ${landmarkCounts[kind]}개 (정확히 1개 필요)`,
          ));
        }
      }
    }
    const headingLevels = [
      ...scrubbed.matchAll(/<h([1-6])(?=[\s>])/g),
    ].map((m) => ({ index: m.index, level: Number(m[1]) }));
    for (const m of scrubbed.matchAll(/<Heading(?=[\s>/])([^>]*?)>/g)) {
      const as = /\bas=h([1-6])\b/.exec(m[1]);
      headingLevels.push({ index: m.index, level: as ? Number(as[1]) : 2 });
    }
    headingLevels.sort((a, b) => a.index - b.index);
    for (const { level } of headingLevels) {
      if (prevHeadingLevel !== null && level > prevHeadingLevel + 1) {
        findings.push(finding(
          'heading-landmark', path,
          `제목 단계 건너뜀: h${prevHeadingLevel} 다음 h${level} (한 단계씩 내려가야 함)`,
        ));
      }
      prevHeadingLevel = level;
    }

    const cliche = clicheIn(line);
    if (cliche) findings.push(finding('cliche-copy', path, `AI 클리셰 카피: "${cliche}"`));
  });

  return findings;
}

// --- Plan audit -------------------------------------------------------------

function childNodes(node: SlopPlanNode): SlopPlanNode[] {
  return [...(node.children ?? []), ...Object.values(node.slots ?? {}).flat()];
}

function countInSubtree(node: SlopPlanNode, component: string): number {
  let count = node.component === component ? 1 : 0;
  for (const child of childNodes(node)) count += countInSubtree(child, component);
  return count;
}

/** A section-like node whose direct content is a 3-card row. */
function isThreeCardSection(node: SlopPlanNode): boolean {
  const kids = childNodes(node);
  const directCards = kids.filter((k) => k.component === 'card').length;
  if (directCards >= 3) return true;
  // layout grid-3col wrapping cards, possibly one level down inside a section.
  const isGrid3 = (n: SlopPlanNode) =>
    (n.component === 'layout' && n.props?.type === 'grid-3col') ||
    (n.component === 'grid' && Number(n.props?.cols ?? 3) === 3);
  if (isGrid3(node) && countInSubtree(node, 'card') >= 3) return true;
  return kids.some((k) => isGrid3(k) && countInSubtree(k, 'card') >= 3);
}

export function auditSlopPlan(
  plan: SlopPlan,
  options: { homepage?: boolean } = {},
): SlopFinding[] {
  const findings: SlopFinding[] = [];
  let h1Count = 0;
  let hasFooter = false;
  let hasMain = false;
  // Document outline in walk order: Heading defaults to h2, so a bare
  // heading before the h1 (or an h1 -> h4 jump) breaks the hierarchy
  // screen readers navigate by even when exactly one h1 exists.
  const headings: { level: number; path: string }[] = [];
  const mainPaths: string[] = [];
  const footerPaths: string[] = [];

  const walk = (node: SlopPlanNode, path: string, insideCard: boolean) => {
    if (node.component === 'card' && insideCard) {
      findings.push(finding('nested-card', path, 'plan에서 card 안에 card 중첩'));
    }
    if (node.component === 'heading') {
      const level = /^h([1-4])$/.exec(String(node.props?.as ?? 'h2'))?.[1];
      if (level) headings.push({ level: Number(level), path });
      if (node.props?.as === 'h1') h1Count += 1;
    }
    if (node.component === 'footer') { hasFooter = true; footerPaths.push(path); }
    if ((node.component === 'layout' || node.component === 'container')
      && node.props?.as === 'main') { hasMain = true; mainPaths.push(path); }

    if (node.component === 'card' && countInSubtree(node, 'badge') >= 3) {
      findings.push(finding('badge-spam', path, `카드 하나에 배지 ${countInSubtree(node, 'badge')}개`));
    }
    if (node.component === 'section' && countInSubtree(node, 'badge') >= 6) {
      findings.push(finding('badge-spam', path, `섹션 하나에 배지 ${countInSubtree(node, 'badge')}개`));
    }

    // Homepage copy lives in title/description/label props as often as in
    // children; scan every human-copy prop, not just children.
    const copy = ['children', 'title', 'description', 'label']
      .map((k) => node.props?.[k])
      .filter((v): v is string => typeof v === 'string')
      .join(' ');
    const cliche = copy ? clicheIn(copy) : null;
    if (cliche) findings.push(finding('cliche-copy', path, `AI 클리셰 카피: "${cliche}"`));

    const kids = childNodes(node);
    // Monotone rhythm: two or more consecutive 3-card sections.
    let run = 0;
    kids.forEach((kid, i) => {
      run = isThreeCardSection(kid) ? run + 1 : 0;
      if (run === 2) {
        findings.push(finding('monotone-grid', `${path}.children[${i}]`, '동일한 3열 카드 섹션이 연속 배치됨'));
      }
    });

    kids.forEach((kid, i) => walk(kid, `${path}.children[${i}]`, insideCard || node.component === 'card'));
  };

  walk(plan.root, 'root', false);

  if (options.homepage) {
    if (h1Count !== 1) {
      findings.push(finding('heading-landmark', 'root', `홈페이지 h1이 ${h1Count}개 (정확히 1개 필요)`));
    }
    if (!hasMain) {
      findings.push(finding('heading-landmark', 'root', '홈페이지에 main 랜드마크 없음'));
    }
    if (!hasFooter) {
      findings.push(finding('heading-landmark', 'root', '홈페이지에 footer 랜드마크 없음'));
    }
    // One main and one site footer per page: duplicates make landmark
    // navigation ambiguous (and nested/duplicate <main> is invalid).
    for (const path of mainPaths.slice(1)) {
      findings.push(finding('heading-landmark', path, `홈페이지 main 랜드마크가 ${mainPaths.length}개 (정확히 1개 필요)`));
    }
    for (const path of footerPaths.slice(1)) {
      findings.push(finding('heading-landmark', path, `홈페이지 footer 랜드마크가 ${footerPaths.length}개 (정확히 1개 필요)`));
    }
    if (h1Count >= 1 && headings.length > 0 && headings[0].level !== 1) {
      findings.push(finding(
        'heading-landmark', headings[0].path,
        `홈페이지 첫 제목이 h${headings[0].level} — h1보다 먼저 나옴 (제목 위계는 h1부터)`,
      ));
    }
    for (let i = 1; i < headings.length; i += 1) {
      if (headings[i].level > headings[i - 1].level + 1) {
        findings.push(finding(
          'heading-landmark', headings[i].path,
          `제목 단계 건너뜀: h${headings[i - 1].level} 다음 h${headings[i].level} (한 단계씩 내려가야 함)`,
        ));
      }
    }
  }

  return findings;
}

/** Landing/homepage plans are held to heading/landmark rules by default. */
export function isHomepagePlan(plan: { id?: string; name?: string }): boolean {
  return /landing|homepage|홈페이지|랜딩/i.test(`${plan.id ?? ''} ${plan.name ?? ''}`);
}

export function formatSlopFindings(findings: SlopFinding[]): string[] {
  if (findings.length === 0) return ['Anti-Slop 감사: 0건'];
  return findings.map(
    (f) => `${f.severity === 'error' ? '✗' : '⚠'} [${f.rule}] ${f.path} — ${f.message}. ${f.suggestion}`,
  );
}
