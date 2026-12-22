export type TokenJsonLayerSlice = 'all' | 'palette' | 'theme' | 'components';
export type SupportedLocale = 'ko' | 'en' | 'ja';

export function resolveSupportedLocale(rawLocale: string): SupportedLocale {
  return rawLocale === 'en' || rawLocale === 'ja' ? rawLocale : 'ko';
}

export const TOKENS_PAGE_COPY = {
  tier1Title: { ko: '원천 토큰', en: 'Primitive Tokens', ja: 'プリミティブトークン' },
  tier1DescPrefix: {
    ko: '특정 의도를 갖지 않는 순수 팔레트와 단위 (예: ',
    en: 'Pure palette values and units with no specific intent (e.g. ',
    ja: '特定の意図を持たない純粋なパレットと単位（例: ',
  },
  tier2Badge: {
    ko: 'Tier 2 · Semantic (핵심 표준)',
    en: 'Tier 2 · Semantic (Core Standard)',
    ja: 'Tier 2 · Semantic（コア標準）',
  },
  tier2Title: { ko: '시맨틱 토큰', en: 'Semantic Tokens', ja: 'セマンティックトークン' },
  tier2DescPrefix: {
    ko: '"어디에 쓰이는가" 목적과 역할에 따른 명명 (예: ',
    en: 'Named by purpose and role — "where it is used" (e.g. ',
    ja: '「どこで使われるか」目的と役割に基づく命名（例: ',
  },
  tier2DescSuffix: {
    ko: ', 테마 전환 시 자동 매핑).',
    en: ', auto-mapped on theme switch).',
    ja: '、テーマ切替時に自動マッピング）。',
  },
  tier3Title: { ko: '컴포넌트 토큰', en: 'Component Tokens', ja: 'コンポーネントトークン' },
  tier3DescPrefix: {
    ko: '특정 UI 단위에 한정된 세밀한 스타일 값 (예: ',
    en: 'Fine-grained style values scoped to a specific UI unit (e.g. ',
    ja: '特定のUI単位に限定された詳細なスタイル値（例: ',
  },
  clearSearch: { ko: '검색어 지우기', en: 'Clear search', ja: '検索をクリア' },
  clickToCopy: { ko: '클릭하여 복사', en: 'Click to copy', ja: 'クリックしてコピー' },
  copyValue: { ko: '값 복사', en: 'Copy value', ja: '値をコピー' },
  copyFailed: {
    ko: '복사에 실패했습니다. 직접 선택해 복사하세요.',
    en: 'Copy failed. Select the text and copy it manually.',
    ja: 'コピーに失敗しました。テキストを選択してコピーしてください。',
  },
  copiedAnnouncement: { ko: '복사됨', en: 'Copied', ja: 'コピー済み' },
  tierAll: { ko: '전체 티어', en: 'All tiers', ja: '全ティア' },
  tierPalette: { ko: 'Tier 1 · Palette', en: 'Tier 1 · Palette', ja: 'Tier 1 · Palette' },
  tierSemantic: { ko: 'Tier 2 · Semantic', en: 'Tier 2 · Semantic', ja: 'Tier 2 · Semantic' },
  colTier: { ko: '티어', en: 'Tier', ja: 'ティア' },
  emptyColor: {
    ko: '검색된 색상 토큰이 없습니다.',
    en: 'No matching color tokens found.',
    ja: '一致するカラートークンが見つかりません。',
  },
  emptyTypography: {
    ko: '검색된 타이포그래피 토큰이 없습니다.',
    en: 'No matching typography tokens found.',
    ja: '一致するタイポグラフィトークンが見つかりません。',
  },
  emptyRadius: {
    ko: '검색된 곡률 토큰이 없습니다.',
    en: 'No matching radius tokens found.',
    ja: '一致する角丸トークンが見つかりません。',
  },
  emptySpacing: {
    ko: '검색된 간격 토큰이 없습니다.',
    en: 'No matching spacing tokens found.',
    ja: '一致するスペーシングトークンが見つかりません。',
  },
  emptyShadow: {
    ko: '검색된 그림자 토큰이 없습니다.',
    en: 'No matching shadow tokens found.',
    ja: '一致するシャドウトークンが見つかりません。',
  },
  emptyLayout: {
    ko: '검색된 레이아웃 토큰이 없습니다.',
    en: 'No matching layout tokens found.',
    ja: '一致するレイアウトトークンが見つかりません。',
  },
  colPreview: { ko: '미리보기', en: 'Preview', ja: 'プレビュー' },
  colTokenName: { ko: '토큰 이름', en: 'Token Name', ja: 'トークン名' },
  colCssVarCopy: {
    ko: 'CSS 변수 (클릭 복사)',
    en: 'CSS Variable (Click to Copy)',
    ja: 'CSS変数（クリックでコピー）',
  },
  colCssVar: { ko: 'CSS 변수', en: 'CSS Variable', ja: 'CSS変数' },
  colRawValue: { ko: '원천 값', en: 'Raw Value', ja: '生の値' },
  colUsageDesc: { ko: '용도 및 설명', en: 'Usage & Description', ja: '用途と説明' },
  colCategory: { ko: '구분', en: 'Category', ja: '区分' },
  colSpecSizeWeight: {
    ko: '스펙 (Size / Weight)',
    en: 'Spec (Size / Weight)',
    ja: '仕様（Size / Weight）',
  },
  colLiveTextPreview: {
    ko: '실제 텍스트 미리보기',
    en: 'Live Text Preview',
    ja: 'ライブテキストプレビュー',
  },
  colValue: { ko: '값 (Value)', en: 'Value', ja: '値（Value）' },
  colRecommendedUse: { ko: '권장 용도', en: 'Recommended Use', ja: '推奨用途' },
  colWidthPreview: { ko: '너비 미리보기', en: 'Width Preview', ja: '幅プレビュー' },
  colCssRawValue: { ko: 'CSS 원천 값', en: 'CSS Raw Value', ja: 'CSS生の値' },
  colRawSpec: { ko: '원천 규격', en: 'Raw Spec', ja: '基本仕様' },
  layerAll: { ko: '전체', en: 'All', ja: 'すべて' },
  reset: { ko: '초기화', en: 'Reset', ja: 'リセット' },
  installCmd: {
    ko: '설치 명령어: npx atomsystem init',
    en: 'Install command: npx atomsystem init',
    ja: 'インストールコマンド: npx atomsystem init',
  },
  zeroRuntimeCompat: {
    ko: 'Zero-Runtime 0KB CSS Variables & Tailwind v4 호환',
    en: 'Zero-Runtime 0KB CSS Variables & Tailwind v4 Compatible',
    ja: 'Zero-Runtime 0KB CSS変数 & Tailwind v4 互換',
  },
  showcaseHeading: {
    ko: '실제 UI 컴포넌트에 토큰이 주입되는 방식',
    en: 'How Tokens Are Injected Into Live UI Components',
    ja: '実際のUIコンポーネントへのトークン注入イメージ',
  },
  frameworkCompat: {
    ko: 'React · Vue · HTML 호환',
    en: 'React · Vue · HTML Compatible',
    ja: 'React · Vue · HTML 互換',
  },
  showcaseBtnLabel: {
    ko: '1. 버튼 컴포넌트',
    en: '1. Button Component',
    ja: '1. ボタンコンポーネント',
  },
  showcaseBtnText: {
    ko: '토큰 주입된 버튼',
    en: 'Token-Injected Button',
    ja: 'トークン適用ボタン',
  },
  showcaseMetricLabel: {
    ko: '2. 데이터 수치 컴포넌트',
    en: '2. Metric Value Component',
    ja: '2. 数値データコンポーネント',
  },
  showcaseBalanceLabel: { ko: '계좌 잔액', en: 'Account Balance', ja: '口座残高' },
  showcaseBalanceValue: { ko: '1,450,000 원', en: '1,450,000 KRW', ja: '1,450,000 KRW' },
  showcaseInputBadgeLabel: {
    ko: '3. 인풋 및 뱃지 컴포넌트',
    en: '3. Input & Badge Component',
    ja: '3. インプット＆バッジコンポーネント',
  },
  showcaseInputValue: {
    ko: '토큰 테두리 인풋',
    en: 'Token-Bordered Input',
    ja: 'トークン枠線インプット',
  },
  aiPromptBadge: {
    ko: 'AI Agent 프롬프트 연동',
    en: 'AI Agent Prompt Integration',
    ja: 'AIエージェント・プロンプト連携',
  },
  aiPromptTitle: {
    ko: 'AI에게 말만 걸면 디자인 토큰이 즉시 구축됩니다',
    en: 'Simply ask AI to build your design tokens in seconds',
    ja: 'AIに話しかけるだけでデザイントークンが即座に構築されます',
  },
  aiPromptDescPrefix: {
    ko: '"presets/toss.md 가이드를 보고 디자인 토큰을 생성해줘"라고 지시하면, ',
    en: 'Instruct your agent: "Generate design tokens following presets/toss.md", and ',
    ja: '「presets/toss.md のガイドに沿ってデザイントークンを生成して」と指示すると、',
  },
  aiPromptDescSuffix: {
    ko: 'Agent가 W3C tokens.json을 갱신하고 위 변수들을 즉시 컴파일합니다.',
    en: 'the Agent updates W3C tokens.json and compiles all variables immediately.',
    ja: 'エージェントが W3C tokens.json を更新し、上記の変数を即座にコンパイルします。',
  },
  viewUxPatterns: {
    ko: 'UX 패턴 보러가기',
    en: 'Explore UX Patterns',
    ja: 'UXパターンを見る',
  },
  opensInNewTab: { ko: '(새 탭에서 열림)', en: '(opens in new tab)', ja: '(新しいタブで開く)' },
  footerHome: { ko: '홈으로', en: 'Home', ja: 'ホーム' },
  footerPatterns: { ko: 'UX 패턴', en: 'UX Patterns', ja: 'UXパターン' },
  footerComponents: {
    ko: '컴포넌트 문서',
    en: 'Component Docs',
    ja: 'コンポーネントドキュメント',
  },
} as const;

export type TokensCopyKey = keyof typeof TOKENS_PAGE_COPY;

export function getTokensCopy(locale: SupportedLocale, key: TokensCopyKey): string {
  return TOKENS_PAGE_COPY[key][locale];
}
