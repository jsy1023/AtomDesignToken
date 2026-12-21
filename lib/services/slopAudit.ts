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
  'heading-landmark': '홈페이지에는 h1 하나와 main/footer 랜드마크가 필요합니다. Heading as="h1", 섹션을 감싸는 Layout as="main", Footer를 배치하세요.',
  'cliche-copy': '상투적 AI 카피 대신 실제 제품 수치·기능을 담은 구체적 문구로 바꾸세요.',
};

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

export function auditSlopSource(source: { file: string; content: string }): SlopFinding[] {
  const findings: SlopFinding[] = [];
  const lines = source.content.split('\n');
  let ignored = false;
  let cardDepth = 0;

  lines.forEach((line, index) => {
    const path = `${source.file}:${index + 1}`;
    if (line.includes('atom-ignore-start')) { ignored = true; return; }
    if (line.includes('atom-ignore-end')) { ignored = false; return; }
    if (ignored || line.includes('atom-ignore')) return;

    if (/(linear|radial|conic)-gradient\s*\(|bg-gradient-/.test(line)) { // atom-ignore: detector pattern for banned gradients
      findings.push(finding('gradient', path, '장식 그라데이션 사용'));
    }
    if (/backdrop-filter\s*:\s*blur|backdrop-blur|box-shadow\s*:[^;]*(#[0-9a-f]{3,8}|rgba?\()/i.test(line)) { // atom-ignore: detector pattern
      findings.push(finding('glow-blur', path, '네온 글로우/유리 블러 사용'));
    }
    if (/\bshadow-(lg|xl|2xl)\b/.test(line) && !OVERLAY_HINT.test(line)) { // atom-ignore: detector pattern
      findings.push(finding('decorative-shadow', path, '비오버레이 장식 그림자 사용'));
    }
    if (/hover:-translate-y-|transform\s*:\s*translateY\(\s*-/.test(line)) { // atom-ignore: detector pattern
      findings.push(finding('hover-lift', path, '호버 리프트 사용'));
    }
    // Nested <Card> in JSX: track open/close balance per line.
    const opens = (line.match(/<Card[\s>]/g) ?? []).length;
    const selfClosing = (line.match(/<Card[^>]*\/>/g) ?? []).length;
    const closes = (line.match(/<\/Card>/g) ?? []).length;
    if (opens - selfClosing > 0 && cardDepth > 0) {
      findings.push(finding('nested-card', path, 'Card 안에 Card 중첩'));
    } else if (opens - selfClosing > 1) {
      findings.push(finding('nested-card', path, 'Card 안에 Card 중첩'));
    }
    cardDepth = Math.max(0, cardDepth + opens - selfClosing - closes);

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

  const walk = (node: SlopPlanNode, path: string, insideCard: boolean) => {
    if (node.component === 'card' && insideCard) {
      findings.push(finding('nested-card', path, 'plan에서 card 안에 card 중첩'));
    }
    if (node.component === 'heading' && node.props?.as === 'h1') h1Count += 1;
    if (node.component === 'footer') hasFooter = true;
    if ((node.component === 'layout' || node.component === 'container')
      && node.props?.as === 'main') hasMain = true;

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
