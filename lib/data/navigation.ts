export interface SubNavItem {
  title: string;
  href: string;
  description: string;
  badge?: string;
}

export interface NavGroup {
  id: string;
  label: string;
  englishLabel: string;
  items: SubNavItem[];
}

export const NAVIGATION_DEPTH: NavGroup[] = [
  {
    id: 'docs',
    label: 'Docs',
    englishLabel: 'Docs',
    items: [
      {
        title: 'Docs',
        href: '/guide',
        description: '3분 설치 가이드, CLI 레퍼런스, AI 에이전트 연동 및 활용법',
      },
    ],
  },
  {
    id: 'components',
    label: '컴포넌트',
    englishLabel: 'Components',
    items: [
      {
        title: '컴포넌트',
        href: '/components',
        description: '버튼, 인풋, 모달 등 시맨틱 토큰과 결합된 프로덕션 UI',
      },
    ],
  },
  {
    id: 'blocks',
    label: '블록',
    englishLabel: 'Blocks',
    items: [
      {
        title: '디자인 블록',
        href: '/blocks',
        description: '실시간차트, 챗, 카드리스트, 슬라이더, 가격 등 실무 완성형 모듈',
      },
    ],
  },
  {
    id: 'recipes',
    label: '레시피',
    englishLabel: 'Recipes',
    items: [
      {
        title: '레시피',
        href: '/recipes',
        description: '목적 기반 시작 레시피 10종과 plan 플레이그라운드',
      },
    ],
  },
  {
    id: 'themes',
    label: '테마',
    englishLabel: 'Themes',
    items: [
      {
        title: '테마 갤러리',
        href: '/themes',
        description: '등록 테마 전체를 실시간 적용하고 theme --set으로 도입',
      },
    ],
  },
  {
    id: 'tokens',
    label: '토큰',
    englishLabel: 'Tokens',
    items: [
      {
        title: '디자인 토큰',
        href: '/tokens',
        description: '색상, 타이포, 곡률, 간격, 그림자 W3C DTCG 표준 명세',
      },
    ],
  },
  {
    id: 'patterns',
    label: 'UX패턴',
    englishLabel: 'Patterns',
    items: [
      {
        title: 'UX패턴',
        href: '/patterns',
        description: '대시보드, 폼 유효성, 결제 등 실무 검증 인터랙션 가이드',
      },
    ],
  },
  {
    id: 'studio',
    label: '스튜디오',
    englishLabel: 'Studio',
    items: [
      {
        title: '로컬 스튜디오',
        href: '/studio',
        description: 'npx atomsystem studio 실행 방법 및 토큰/컴포넌트 GUI 사용 가이드',
        badge: 'CLI',
      },
    ],
  },
];

export const DOCS_EXTRA_LINKS: SubNavItem[] = [
  {
    title: '원칙 (Principles)',
    href: '/principles',
    description: 'SSOT, 제로 런타임, 3계층 아키텍처 등 6대 핵심 설계 규격',
  },
  {
    title: '레이아웃 & 간격',
    href: '/layout',
    description: '컨테이너, 스택, 그리드 및 간격(Spacing) 표준 가이드',
  },
  {
    title: '모션 (Motion)',
    href: '/motion',
    description: '지속 시간(Duration)과 이징(Easing) 타이밍 토큰',
  },
  {
    title: '아이콘 (Icons)',
    href: '/icons',
    description: '3,800+ 무료 오픈소스 아이콘 명세 및 테마 연동',
  },
  {
    title: '디펜던시 (Dependencies)',
    href: '/dependencies',
    description: '0KB 런타임 아키텍처 및 프레임워크 호환성 매트릭스',
  },
];
