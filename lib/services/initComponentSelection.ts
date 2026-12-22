/**
 * Init component selection: catalog (category + description), presets,
 * search, and flag parsing. Pure logic shared by the CLI terminal
 * side-menu flow and the studio onboarding side-menu page, so both
 * surfaces show the same grouped catalog instead of a flat list.
 */
import { COMPONENT_DEPS, COMPONENT_MAP } from './componentDeps';
import { resolveComponentAlias } from '../../packages/figma-plugin/src/componentAliases';

export type InitComponentCategory =
  | 'foundation' | 'form' | 'navigation' | 'feedback' | 'data' | 'overlay';

export interface InitCatalogEntry {
  id: string;
  name: string;
  category: InitComponentCategory;
  description: string;
}

export const INIT_CATEGORIES: { id: InitComponentCategory; labelKo: string; labelEn: string }[] = [
  { id: 'foundation', labelKo: '기본', labelEn: 'Foundation' },
  { id: 'form', labelKo: '폼 입력', labelEn: 'Form' },
  { id: 'navigation', labelKo: '내비게이션', labelEn: 'Navigation' },
  { id: 'feedback', labelKo: '피드백', labelEn: 'Feedback' },
  { id: 'data', labelKo: '데이터 표시', labelEn: 'Data display' },
  { id: 'overlay', labelKo: '오버레이', labelEn: 'Overlay' },
];

const CATALOG: Record<string, [InitComponentCategory, string]> = {
  button: ['foundation', '기본 액션 버튼'],
  card: ['foundation', '콘텐츠 카드 표면'],
  badge: ['foundation', '상태·라벨 배지'],
  avatar: ['foundation', '프로필 아바타'],
  separator: ['foundation', '구분선'],
  container: ['foundation', '레이아웃 컨테이너'],
  layout: ['foundation', '스택·그리드 레이아웃'],
  skeleton: ['foundation', '로딩 스켈레톤'],
  input: ['form', '텍스트 입력 필드'],
  textarea: ['form', '다중행 입력'],
  select: ['form', '선택 상자'],
  checkbox: ['form', '체크박스'],
  radio: ['form', '라디오 버튼'],
  switch: ['form', '토글 스위치'],
  slider: ['form', '범위 슬라이더'],
  'date-picker': ['form', '날짜 선택'],
  calendar: ['form', '달력'],
  combobox: ['form', '검색 가능한 선택'],
  rating: ['form', '별점 입력'],
  'toggle-group': ['form', '토글 그룹'],
  'token-select': ['form', '토큰 검색 드롭다운'],
  navbar: ['navigation', '상단 내비게이션 바'],
  nav: ['navigation', '유니버설 탐색 메뉴'],
  sidebar: ['navigation', '사이드바·사이드메뉴'],
  'bottom-nav': ['navigation', '모바일 하단 내비게이션'],
  breadcrumb: ['navigation', '경로 탐색'],
  tabs: ['navigation', '탭 내비게이션'],
  pagination: ['navigation', '페이지네이션'],
  stepper: ['navigation', '단계 표시'],
  accordion: ['navigation', '접기/펼치기 패널'],
  alert: ['feedback', '알림 콜아웃'],
  toast: ['feedback', '토스트 알림'],
  progress: ['feedback', '진행 상태 바'],
  tooltip: ['feedback', '툴팁 말풍선'],
  table: ['data', '데이터 테이블'],
  chart: ['data', '차트'],
  tree: ['data', '트리 뷰'],
  'command-palette': ['data', '명령 팔레트 (Cmd+K)'],
  modal: ['overlay', '모달 다이얼로그'],
  sheet: ['overlay', '바텀시트·드로어'],
  offcanvas: ['overlay', '오프캔버스 서랍'],
  'dropdown-menu': ['overlay', '드롭다운 메뉴'],
  'theme-switcher': ['overlay', '테마 전환 패널'],
};

export const INIT_CATALOG: InitCatalogEntry[] = Object.keys(COMPONENT_MAP)
  .map((id) => {
    const [category, description] = CATALOG[id] ?? ['foundation', id];
    const name = COMPONENT_MAP[id].replace(/\.tsx$/, '');
    return { id, name, category, description };
  })
  .sort((a, b) => a.category.localeCompare(b.category) || a.id.localeCompare(b.id));

export type InitPresetId = 'minimal' | 'mobile' | 'dashboard' | 'all' | 'none';

export const INIT_PRESETS: { id: InitPresetId; labelKo: string; description: string; components: string[] }[] = [
  {
    id: 'minimal', labelKo: '미니멀', description: '어디에나 쓰는 핵심만',
    components: ['button', 'input', 'card', 'badge', 'separator'],
  },
  {
    id: 'mobile', labelKo: '모바일 앱', description: '하단 내비·시트 중심 모바일 화면',
    components: ['button', 'input', 'card', 'badge', 'avatar', 'bottom-nav', 'tabs', 'sheet', 'switch', 'checkbox', 'separator', 'progress', 'skeleton'],
  },
  {
    id: 'dashboard', labelKo: '대시보드', description: '사이드바·테이블·차트 중심 관리 화면',
    components: ['button', 'input', 'card', 'badge', 'avatar', 'sidebar', 'navbar', 'table', 'chart', 'tabs', 'select', 'pagination', 'breadcrumb', 'alert', 'progress', 'separator', 'dropdown-menu', 'command-palette'],
  },
  { id: 'all', labelKo: '전체', description: '등록된 모든 컴포넌트', components: Object.keys(COMPONENT_MAP) },
  { id: 'none', labelKo: '선택 안 함', description: '나중에 add로 추가', components: [] },
];

export const DEFAULT_INIT_PRESET: InitPresetId = 'minimal';

export function presetComponents(id: InitPresetId): string[] {
  return [...(INIT_PRESETS.find((p) => p.id === id)?.components ?? [])];
}

/** Expand a selection with transitive sibling dependencies (install order). */
export function expandWithDeps(ids: string[]): { installOrder: string[]; addedDeps: string[] } {
  const order: string[] = [];
  const seen = new Set<string>();
  const visit = (id: string) => {
    if (seen.has(id) || !COMPONENT_MAP[id]) return;
    seen.add(id);
    for (const dep of COMPONENT_DEPS[id] || []) visit(dep);
    order.push(id);
  };
  ids.forEach(visit);
  return { installOrder: order, addedDeps: order.filter((id) => !ids.includes(id)) };
}

export interface InitSelectionPreview {
  selected: string[];
  installOrder: string[];
  addedDeps: string[];
  byCategory: Record<string, number>;
}

export function previewSelection(ids: string[]): InitSelectionPreview {
  const selected = [...new Set(ids)].filter((id) => COMPONENT_MAP[id]);
  const { installOrder, addedDeps } = expandWithDeps(selected);
  const byCategory: Record<string, number> = {};
  for (const entry of INIT_CATALOG) {
    if (installOrder.includes(entry.id)) byCategory[entry.category] = (byCategory[entry.category] ?? 0) + 1;
  }
  return { selected, installOrder, addedDeps, byCategory };
}

export function searchCatalog(query: string): InitCatalogEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return INIT_CATALOG;
  return INIT_CATALOG.filter(
    (e) => e.id.includes(q) || e.name.toLowerCase().includes(q) || e.description.includes(q) || e.category.includes(q),
  );
}

export function catalogByCategory(): { category: InitComponentCategory; entries: InitCatalogEntry[] }[] {
  return INIT_CATEGORIES.map(({ id }) => ({
    category: id,
    entries: INIT_CATALOG.filter((e) => e.category === id),
  })).filter((g) => g.entries.length > 0);
}

export interface ParsedInitSelectionFlags {
  preset?: InitPresetId;
  components?: string[];
  unknown: string[];
  error?: string;
}

/** Parse --preset=<id> / --components=a,b,c (also space form) from argv. */
export function parseInitSelectionFlags(args: string[]): ParsedInitSelectionFlags {
  const out: ParsedInitSelectionFlags = { unknown: [] };
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    const value = (prefix: string) =>
      arg.startsWith(`${prefix}=`) ? arg.slice(prefix.length + 1) : arg === prefix ? args[++i] : undefined;
    const preset = value('--preset');
    if (preset !== undefined) {
      // Preset ids resolve like component ids in --components/add:
      // trim + case-fold, storing the canonical id.
      const match = INIT_PRESETS.find((p) => p.id === preset.trim().toLowerCase());
      if (match) out.preset = match.id;
      else out.error = `Unknown preset "${preset}". Use: ${INIT_PRESETS.map((p) => p.id).join(' | ')}`;
      continue;
    }
    const components = value('--components');
    if (components !== undefined) {
      const ids = components.split(',').map((s) => s.trim()).filter(Boolean);
      // `--components=,,,` passed the empty-value flag check yet named
      // nothing, so init installed no components and exited 0.
      if (ids.length === 0) {
        out.error = 'Flag "--components" needs at least one component id: --components=button,card (npx atomsystem list)';
        continue;
      }
      // Same name resolution as `add`/plans: dialog -> modal,
      // sidemenu -> sidebar, BottomNav -> bottom-nav. Genuinely
      // unknown names are still reported, never guessed.
      const resolved = ids.map((id) => resolveComponentAlias(id, Object.keys(COMPONENT_MAP)));
      out.components = [...new Set(resolved.filter((id): id is string => Boolean(id)))];
      out.unknown.push(...ids.filter((_, i) => !resolved[i]));
    }
  }
  // Both selectors given: resolution silently dropped the preset, so
  // `init --preset=all --components=button` installed one component
  // while looking like the full preset was applied.
  if (!out.error && out.preset && out.components) {
    out.error = 'Conflicting flags for "init": --preset and --components — use only one selector.';
  }
  return out;
}

/**
 * Resolve the final selection: explicit --components wins, then --preset,
 * then (interactive) the caller's prompt result, else the default preset.
 * Backward compatible: no flags + non-interactive keeps the old behavior
 * of installing nothing extra (none), so scripted init is unchanged.
 */
export function resolveInitSelection(
  flags: ParsedInitSelectionFlags,
  interactiveChoice?: string[] | null,
): string[] {
  if (flags.components) return flags.components;
  if (flags.preset) return presetComponents(flags.preset);
  if (interactiveChoice) return interactiveChoice;
  return [];
}

/**
 * Whether `init` should finish by launching the onboarding studio.
 * The studio is a long-running server, so launching it from a
 * non-interactive run (CI, scripts, AI agents, piped output) makes
 * init hang forever after all files are already written. Only open
 * it for a real terminal session that did not opt out.
 */
export function shouldOpenStudioOnInit(
  args: string[],
  stdinIsTTY: boolean | undefined,
  stdoutIsTTY: boolean | undefined,
): boolean {
  if (args.includes('--no-browser') || args.includes('--no-ui') || args.includes('--yes') || args.includes('--json')) return false;
  return Boolean(stdinIsTTY && stdoutIsTTY);
}
