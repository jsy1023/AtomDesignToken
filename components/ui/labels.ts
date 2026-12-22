/**
 * Internal component strings (visible defaults + aria labels) in the
 * three shipped locales. Components accept `locale?: AtomLocale` and
 * default to 'ko', so existing Korean screens render unchanged while
 * EN/JA projects no longer get Korean "이전/다음" buttons, calendar
 * headers or screen-reader announcements they cannot override.
 */
export type AtomLocale = 'ko' | 'en' | 'ja';

export interface AtomLabels {
  close: string;
  opensInNewTab: string;
  dialog: string;
  notificationClose: string;
  online: string;
  offline: string;
  busy: string;
  calendar: string;
  prevMonth: string;
  nextMonth: string;
  monthTitle: (year: number, month: number) => string;
  weekdays: string[];
  dayLabel: (year: number, month: number, day: number) => string;
  commandPalette: string;
  commandPlaceholder: string;
  commandEmpty: string;
  mainMenu: string;
  menuOpen: string;
  menuClose: string;
  mobileMenu: string;
  pagination: string;
  prevPage: string;
  nextPage: string;
  prev: string;
  next: string;
  pageLabel: (page: number) => string;
  rating: string;
  ratingStar: (max: number, value: number) => string;
  selectPlaceholder: string;
  comboboxPlaceholder: string;
  comboboxEmpty: string;
  selectEmpty: string;
  optionsLoading: string;
  listEmpty: string;
  menuEmpty: string;
  commandLoading: string;
  sidebarExpand: string;
  sidebarCollapse: string;
  stepper: string;
  stepDone: string;
  stepCurrent: string;
  stepUpcoming: string;
  treeExpand: string;
  treeCollapse: string;
  charCount: (length: number, max: number) => string;
  tokenPlaceholder: string;
  tokenSearchPlaceholder: string;
  clearSearch: string;
  clearInput: string;
  clearSelection: string;
  clearDate: string;
  removeChip: (label: string) => string;
  showPassword: string;
  hidePassword: string;
  all: string;
  tokenEmpty: string;
  tokenEmptyHint: string;
  tokenCount: (count: number) => string;
  themeEditor: string;
  selectTheme: string;
  resetTokens: string;
  themeTab: string;
  spacingTab: string;
  fontTab: string;
  iconTab: string;
  radiusLabel: string;
  layoutGutter: string;
  fontFamily: string;
  baseFontSize: string;
  iconSize: string;
  iconStroke: string;
  iconColor: string;
  defaultPerComponent: string;
  defaultStroke: string;
  defaultInherit: string;
  brandAccent: string;
  textPrimaryLabel: string;
  textSecondaryLabel: string;
  fontDefaultSuffix: string;
  breadcrumb: string;
  bottomNav: string;
  footerNav: string;
  nav: string;
  sidebar: string;
  badgeCount: (badge: string) => string;
  avatarAlt: string;
  chartLoading: string;
  chartEmpty: string;
  chartSummary: (type: 'line' | 'bar' | 'area', entries: string) => string;
}

const MONTHS_EN = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const LABELS: Record<AtomLocale, AtomLabels> = {
  ko: {
    close: '닫기',
    opensInNewTab: '(새 탭에서 열림)',
    dialog: '다이얼로그',
    notificationClose: '알림 닫기',
    online: '온라인',
    offline: '오프라인',
    busy: '바쁨',
    calendar: '달력',
    prevMonth: '이전 달',
    nextMonth: '다음 달',
    monthTitle: (y, m) => `${y}년 ${m}월`,
    weekdays: ['일', '월', '화', '수', '목', '금', '토'],
    dayLabel: (y, m, d) => `${y}년 ${m}월 ${d}일`,
    commandPalette: '명령 팔레트',
    commandPlaceholder: '명령 검색…',
    commandEmpty: '결과가 없습니다',
    mainMenu: '주요 메뉴',
    menuOpen: '메뉴 열기',
    menuClose: '메뉴 닫기',
    mobileMenu: '모바일 메뉴',
    pagination: '페이지 네비게이션',
    prevPage: '이전 페이지',
    nextPage: '다음 페이지',
    prev: '이전',
    next: '다음',
    pageLabel: (p) => `${p} 페이지`,
    rating: '평점',
    ratingStar: (max, v) => `${max}점 만점에 ${v}점`,
    selectPlaceholder: '선택하세요',
    comboboxPlaceholder: '검색',
    comboboxEmpty: '결과 없음',
    selectEmpty: '선택할 항목이 없습니다',
    optionsLoading: '불러오는 중…',
    listEmpty: '표시할 항목이 없습니다',
    menuEmpty: '사용 가능한 항목이 없습니다',
    commandLoading: '명령 불러오는 중…',
    sidebarExpand: '사이드바 펼치기',
    sidebarCollapse: '사이드바 접기',
    stepper: '진행 단계',
    stepDone: '(완료)',
    stepCurrent: '(현재 단계)',
    stepUpcoming: '(예정)',
    treeExpand: '펼치기',
    treeCollapse: '접기',
    charCount: (len, max) => `${len} / ${max}자`,
    tokenPlaceholder: '토큰 검색 및 선택...',
    tokenSearchPlaceholder: '토큰명, var ID, HEX 검색...',
    clearSearch: '검색어 지우기',
    clearInput: '입력 지우기',
    clearSelection: '선택 지우기',
    clearDate: '날짜 지우기',
    removeChip: (label) => (label ? `${label} 제거` : '제거'),
    showPassword: '비밀번호 보기',
    hidePassword: '비밀번호 숨기기',
    all: '전체',
    tokenEmpty: '일치하는 디자인 토큰이 없습니다.',
    tokenEmptyHint: '다른 키워드나 색상값(HEX)으로 검색해 보세요.',
    tokenCount: (n) => `총 ${n}개 토큰`,
    themeEditor: '테마 에디터',
    selectTheme: '테마 선택',
    resetTokens: '토큰 초기화',
    themeTab: '테마',
    spacingTab: '간격',
    fontTab: '글씨',
    iconTab: '아이콘',
    radiusLabel: '모서리 곡률 (--radius)',
    layoutGutter: '레이아웃 간격 (--atom-layout-gutter)',
    fontFamily: '폰트 패밀리 (--font-sans)',
    baseFontSize: '기본 글자 크기 (--atom-typography-base)',
    iconSize: '아이콘 크기 (--atom-icon-size)',
    iconStroke: '선 두께 (--atom-icon-stroke)',
    iconColor: '아이콘 색상 (--atom-icon-color)',
    defaultPerComponent: '기본값 (컴포넌트별 규격)',
    defaultStroke: '기본값 (2)',
    defaultInherit: '기본값 (상속)',
    brandAccent: '브랜드 강조색 (--accent-primary)',
    textPrimaryLabel: '기본 텍스트 (--text-primary)',
    textSecondaryLabel: '보조 텍스트 (--text-secondary)',
    fontDefaultSuffix: '(기본)',
    breadcrumb: '탐색 경로',
    bottomNav: '하단 탐색',
    footerNav: '푸터 탐색',
    nav: '탐색',
    sidebar: '사이드바',
    badgeCount: (badge) => (/^\d+$/.test(badge) ? `새 알림 ${badge}개` : badge),
    avatarAlt: '아바타',
    chartLoading: '차트 불러오는 중…',
    chartEmpty: '차트 데이터가 없습니다',
    chartSummary: (type, entries) => `${{ line: '선', bar: '막대', area: '영역' }[type]} 차트: ${entries}`,
  },
  en: {
    close: 'Close',
    opensInNewTab: '(opens in new tab)',
    dialog: 'Dialog',
    notificationClose: 'Dismiss notification',
    online: 'Online',
    offline: 'Offline',
    busy: 'Busy',
    calendar: 'Calendar',
    prevMonth: 'Previous month',
    nextMonth: 'Next month',
    monthTitle: (y, m) => `${MONTHS_EN[m - 1]} ${y}`,
    weekdays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    dayLabel: (y, m, d) => `${MONTHS_EN[m - 1]} ${d}, ${y}`,
    commandPalette: 'Command palette',
    commandPlaceholder: 'Search commands…',
    commandEmpty: 'No results',
    mainMenu: 'Main menu',
    menuOpen: 'Open menu',
    menuClose: 'Close menu',
    mobileMenu: 'Mobile menu',
    pagination: 'Pagination',
    prevPage: 'Previous page',
    nextPage: 'Next page',
    prev: 'Previous',
    next: 'Next',
    pageLabel: (p) => `Page ${p}`,
    rating: 'Rating',
    ratingStar: (max, v) => `${v} out of ${max} stars`,
    selectPlaceholder: 'Select an option',
    comboboxPlaceholder: 'Search',
    comboboxEmpty: 'No results',
    selectEmpty: 'No options available',
    optionsLoading: 'Loading…',
    listEmpty: 'No items to display',
    menuEmpty: 'No actions available',
    commandLoading: 'Loading commands…',
    sidebarExpand: 'Expand sidebar',
    sidebarCollapse: 'Collapse sidebar',
    stepper: 'Progress steps',
    stepDone: '(completed)',
    stepCurrent: '(current step)',
    stepUpcoming: '(upcoming)',
    treeExpand: 'Expand',
    treeCollapse: 'Collapse',
    charCount: (len, max) => `${len} / ${max}`,
    tokenPlaceholder: 'Search and select a token...',
    tokenSearchPlaceholder: 'Search token name, var ID, HEX...',
    clearSearch: 'Clear search',
    clearInput: 'Clear input',
    clearSelection: 'Clear selection',
    clearDate: 'Clear date',
    removeChip: (label) => (label ? `Remove ${label}` : 'Remove'),
    showPassword: 'Show password',
    hidePassword: 'Hide password',
    all: 'All',
    tokenEmpty: 'No matching design tokens.',
    tokenEmptyHint: 'Try another keyword or a color value (HEX).',
    tokenCount: (n) => `${n} tokens total`,
    themeEditor: 'Theme editor',
    selectTheme: 'Select theme',
    resetTokens: 'Reset tokens',
    themeTab: 'Theme',
    spacingTab: 'Spacing',
    fontTab: 'Type',
    iconTab: 'Icons',
    radiusLabel: 'Corner radius (--radius)',
    layoutGutter: 'Layout gutter (--atom-layout-gutter)',
    fontFamily: 'Font family (--font-sans)',
    baseFontSize: 'Base font size (--atom-typography-base)',
    iconSize: 'Icon size (--atom-icon-size)',
    iconStroke: 'Stroke width (--atom-icon-stroke)',
    iconColor: 'Icon color (--atom-icon-color)',
    defaultPerComponent: 'Default (per-component size)',
    defaultStroke: 'Default (2)',
    defaultInherit: 'Default (inherit)',
    brandAccent: 'Brand accent (--accent-primary)',
    textPrimaryLabel: 'Primary text (--text-primary)',
    textSecondaryLabel: 'Secondary text (--text-secondary)',
    fontDefaultSuffix: '(default)',
    breadcrumb: 'Breadcrumb',
    bottomNav: 'Bottom navigation',
    footerNav: 'Footer navigation',
    nav: 'Navigation',
    sidebar: 'Sidebar',
    badgeCount: (badge) => (/^\d+$/.test(badge) ? `${badge} new notifications` : badge),
    avatarAlt: 'Avatar',
    chartLoading: 'Loading chart…',
    chartEmpty: 'No chart data available',
    chartSummary: (type, entries) => `${type} chart: ${entries}`,
  },
  ja: {
    close: '閉じる',
    opensInNewTab: '(新しいタブで開く)',
    dialog: 'ダイアログ',
    notificationClose: '通知を閉じる',
    online: 'オンライン',
    offline: 'オフライン',
    busy: '取り込み中',
    calendar: 'カレンダー',
    prevMonth: '前月',
    nextMonth: '翌月',
    monthTitle: (y, m) => `${y}年${m}月`,
    weekdays: ['日', '月', '火', '水', '木', '金', '土'],
    dayLabel: (y, m, d) => `${y}年${m}月${d}日`,
    commandPalette: 'コマンドパレット',
    commandPlaceholder: 'コマンドを検索…',
    commandEmpty: '結果がありません',
    mainMenu: 'メインメニュー',
    menuOpen: 'メニューを開く',
    menuClose: 'メニューを閉じる',
    mobileMenu: 'モバイルメニュー',
    pagination: 'ページネーション',
    prevPage: '前のページ',
    nextPage: '次のページ',
    prev: '前へ',
    next: '次へ',
    pageLabel: (p) => `${p}ページ`,
    rating: '評価',
    ratingStar: (max, v) => `${max}点満点中${v}点`,
    selectPlaceholder: '選択してください',
    comboboxPlaceholder: '検索',
    comboboxEmpty: '結果がありません',
    selectEmpty: '選択できる項目がありません',
    optionsLoading: '読み込み中…',
    listEmpty: '表示する項目がありません',
    menuEmpty: '利用できる項目がありません',
    commandLoading: 'コマンドを読み込み中…',
    sidebarExpand: 'サイドバーを開く',
    sidebarCollapse: 'サイドバーを閉じる',
    stepper: '進行ステップ',
    stepDone: '（完了）',
    stepCurrent: '（現在のステップ）',
    stepUpcoming: '（予定）',
    treeExpand: '開く',
    treeCollapse: '閉じる',
    charCount: (len, max) => `${len} / ${max}文字`,
    tokenPlaceholder: 'トークンを検索して選択...',
    tokenSearchPlaceholder: 'トークン名、var ID、HEXを検索...',
    clearSearch: '検索をクリア',
    clearInput: '入力をクリア',
    clearSelection: '選択をクリア',
    clearDate: '日付をクリア',
    removeChip: (label) => (label ? `${label}を削除` : '削除'),
    showPassword: 'パスワードを表示',
    hidePassword: 'パスワードを隠す',
    all: 'すべて',
    tokenEmpty: '一致するデザイントークンがありません。',
    tokenEmptyHint: '別のキーワードや色の値（HEX）で検索してください。',
    tokenCount: (n) => `合計 ${n} トークン`,
    themeEditor: 'テーマエディター',
    selectTheme: 'テーマを選択',
    resetTokens: 'トークンをリセット',
    themeTab: 'テーマ',
    spacingTab: '余白',
    fontTab: '文字',
    iconTab: 'アイコン',
    radiusLabel: '角丸 (--radius)',
    layoutGutter: 'レイアウト余白 (--atom-layout-gutter)',
    fontFamily: 'フォントファミリー (--font-sans)',
    baseFontSize: '基本文字サイズ (--atom-typography-base)',
    iconSize: 'アイコンサイズ (--atom-icon-size)',
    iconStroke: '線の太さ (--atom-icon-stroke)',
    iconColor: 'アイコン色 (--atom-icon-color)',
    defaultPerComponent: 'デフォルト（コンポーネント別）',
    defaultStroke: 'デフォルト (2)',
    defaultInherit: 'デフォルト（継承）',
    brandAccent: 'ブランド強調色 (--accent-primary)',
    textPrimaryLabel: '基本テキスト (--text-primary)',
    textSecondaryLabel: '補助テキスト (--text-secondary)',
    fontDefaultSuffix: '（デフォルト）',
    breadcrumb: 'パンくずリスト',
    bottomNav: '下部ナビゲーション',
    footerNav: 'フッターナビゲーション',
    nav: 'ナビゲーション',
    sidebar: 'サイドバー',
    badgeCount: (badge) => (/^\d+$/.test(badge) ? `新着${badge}件` : badge),
    avatarAlt: 'アバター',
    chartLoading: 'チャートを読み込み中…',
    chartEmpty: 'チャートデータがありません',
    chartSummary: (type, entries) => `${{ line: '折れ線', bar: '棒', area: 'エリア' }[type]}チャート: ${entries}`,
  },
};

export function atomLabels(locale?: AtomLocale): AtomLabels {
  return LABELS[locale ?? 'ko'] ?? LABELS.ko;
}
