// Purpose-first starting recipes: people and AI agents usually know the
// screen they want ("로그인", "관리자 목록") before they know component
// names. Each recipe points at an existing validated template, so the
// component list is derived from the manifest template refs and can never
// drift from the registry.

import type { AtomManifest } from './atomManifest';

export interface Recipe {
  id: string;
  title: string;
  /** One-line purpose, in the words a person would use to ask for it. */
  goal: string;
  when: string;
  templateId: string;
  aliases: string[];
}

export const RECIPES: Recipe[] = [
  {
    id: 'login',
    title: '로그인 화면',
    goal: '이메일·비밀번호 입력과 로그인 버튼이 있는 화면을 만든다',
    when: '서비스 진입, 회원 인증 화면을 시작할 때',
    templateId: 'login',
    aliases: ['로그인', 'signin', 'sign-in', 'auth'],
  },
  {
    id: 'admin-list',
    title: '관리자 목록·상세',
    goal: '검색·필터·목록·상세와 페이지 이동이 있는 관리 화면을 만든다',
    when: '데이터 목록을 조회하고 한 건을 자세히 보는 화면을 시작할 때',
    templateId: 'list-detail',
    aliases: ['관리자', '목록', 'list', 'list-detail', 'admin'],
  },
  {
    id: 'settings',
    title: '설정 화면',
    goal: '프로필 입력과 알림 토글, 저장 동작이 있는 설정 화면을 만든다',
    when: '사용자 설정·환경설정 화면을 시작할 때',
    templateId: 'settings',
    aliases: ['설정', '환경설정', 'profile-settings'],
  },
  {
    id: 'dashboard',
    title: '대시보드',
    goal: '핵심 지표와 상태를 한눈에 보는 대시보드를 만든다',
    when: '현황 요약·모니터링 화면을 시작할 때',
    templateId: 'dashboard',
    aliases: ['대시보드', '현황', 'overview'],
  },
  {
    id: 'mobile-list',
    title: '모바일 목록',
    goal: '필터 탭과 카드 목록, 하단 내비게이션이 있는 모바일 화면을 만든다',
    when: '모바일 웹 목록 화면을 시작할 때',
    templateId: 'mobile-list',
    aliases: ['모바일목록', '모바일 목록'],
  },
  {
    id: 'mobile-detail',
    title: '모바일 상세·폼',
    goal: '입력 폼과 하단 확인 동작, 하단 내비게이션이 있는 모바일 화면을 만든다',
    when: '모바일 상세 입력·수정 화면을 시작할 때',
    templateId: 'mobile-detail-form',
    aliases: ['모바일상세', '모바일 상세', 'mobile-detail-form', 'mobile-form'],
  },
  {
    id: 'ai-chat',
    title: 'AI 채팅 화면',
    goal: '대화 메시지와 추천 질문, 입력창이 있는 AI 채팅 화면을 만든다',
    when: '챗봇·AI 어시스턴트 화면을 시작할 때',
    templateId: 'ai-chat',
    aliases: ['ai채팅', 'ai 채팅', '챗봇', 'chat'],
  },
  {
    id: 'onboarding-wizard',
    title: '온보딩 마법사',
    goal: '단계 표시와 진행률, 단계별 입력 폼이 있는 온보딩 화면을 만든다',
    when: '가입 직후 단계별 설정 흐름을 시작할 때',
    templateId: 'onboarding-wizard',
    aliases: ['온보딩', '마법사', 'wizard', 'onboarding'],
  },
  {
    id: 'pricing',
    title: '요금제 화면',
    goal: '결제 주기 전환과 요금제 카드 비교가 있는 요금제 화면을 만든다',
    when: '구독 요금제·플랜 비교 화면을 시작할 때',
    templateId: 'pricing',
    aliases: ['요금제', '가격', '플랜', 'plans'],
  },
  {
    id: 'landing-saas',
    title: 'SaaS 홈페이지',
    goal: '비대칭 히어로와 지표·요금 표, FAQ, 푸터가 있는 노슬롭 홈페이지를 만든다',
    when: '제품·서비스 홈페이지를 백지 대신 검증된 뼈대에서 시작할 때',
    templateId: 'landing-saas',
    aliases: ['홈페이지', '랜딩', 'landing', 'homepage', 'saas'],
  },
  {
    id: 'landing-devtool',
    title: '개발자 도구 랜딩',
    goal: '스펙 시트 히어로와 설치 커맨드, 벤치마크 표, 푸터가 있는 노슬롭 개발자 도구 랜딩을 만든다',
    when: 'CLI·개발자 도구 홈페이지를 백지 대신 검증된 뼈대에서 시작할 때',
    templateId: 'landing-devtool',
    aliases: ['개발자도구', '개발도구', 'devtool', 'developer-tool', 'cli'],
  },
  {
    id: 'landing-editorial',
    title: '브랜드 에디토리얼 랜딩',
    goal: '대형 디스플레이 타이포 히어로와 풀폭 미디어, 2단 스토리, 인용 밴드, 푸터가 있는 노슬롭 브랜드 소개 페이지를 만든다',
    when: '브랜드·공방 소개 페이지를 백지 대신 검증된 뼈대에서 시작할 때',
    templateId: 'landing-editorial',
    aliases: ['브랜드', '에디토리얼', 'editorial', 'brand'],
  },
  {
    id: 'search-results',
    title: '검색 결과 화면',
    goal: '검색 입력과 필터, 결과 목록, 빈 상태 복구 안내가 있는 검색 화면을 만든다',
    when: '검색·필터링 결과 화면을 시작할 때',
    templateId: 'search-results',
    aliases: ['검색결과', '검색 결과', '검색', 'search'],
  },
];

function normalize(value: string): string {
  return value.toLowerCase().trim().replace(/[\s_]+/g, '-');
}

export function resolveRecipe(input: string): Recipe | null {
  const key = normalize(input);
  return (
    RECIPES.find(
      (recipe) =>
        recipe.id === key ||
        recipe.templateId === key ||
        recipe.aliases.some((alias) => normalize(alias) === key),
    ) ?? null
  );
}

/**
 * Registered component ids the recipe needs, from its manifest template.
 * A consumer manifest only lists templates copied into that project
 * (init does not copy the landing templates), so callers that can read
 * the packaged manifest pass it as fallback — otherwise
 * `recipe landing-saas --apply` installed 0 components while claiming
 * success (1220 Task 6 consumer E2E).
 */
export function recipeComponents(
  recipe: Recipe,
  manifest: AtomManifest,
  fallbackManifest?: AtomManifest | null,
): string[] {
  const template = manifest.templates.find((t) => t.id === recipe.templateId)
    ?? fallbackManifest?.templates.find((t) => t.id === recipe.templateId);
  return template ? [...template.componentRefs] : [];
}

export function recipeTemplatePath(recipe: Recipe): string {
  return `templates/${recipe.templateId}.template.json`;
}

export function formatRecipeListLines(): string[] {
  const lines = [
    '',
    '목적 기반 시작 레시피 — 컴포넌트 이름 대신 만들 화면으로 시작하세요:',
    '',
  ];
  for (const recipe of RECIPES) {
    lines.push(`  ${recipe.id.padEnd(14)} ${recipe.title} — ${recipe.goal}`);
  }
  lines.push(
    '',
    '자세히 보기:  npx atomsystem recipe <id>        (예: recipe login, recipe 로그인)',
    '바로 적용:    npx atomsystem recipe <id> --apply (필요한 컴포넌트 설치 + 템플릿 복사)',
    '',
  );
  return lines;
}

export function formatRecipeDetailLines(
  recipe: Recipe,
  manifest: AtomManifest,
  fallbackManifest?: AtomManifest | null,
): string[] {
  const components = recipeComponents(recipe, manifest, fallbackManifest);
  const templatePath = recipeTemplatePath(recipe);
  return [
    '',
    `${recipe.title} (${recipe.id})`,
    `  목적: ${recipe.goal}`,
    `  이럴 때: ${recipe.when}`,
    `  연결 템플릿: ${templatePath}`,
    `  필요한 컴포넌트 (${components.length}): ${components.join(', ')}`,
    '',
    '사용 흐름:',
    `  1. 적용:        npx atomsystem recipe ${recipe.id} --apply`,
    `  2. 코드 생성:   npx atomsystem plan --code ${templatePath}`,
    `  3. 규칙 검증:   npx atomsystem plan --check ${templatePath} && npx atomsystem check`,
    '',
    '적용은 기존 파일을 덮어쓰지 않습니다. 패키지 버전으로 교체하려면 --force를 붙이세요.',
    '',
  ];
}
