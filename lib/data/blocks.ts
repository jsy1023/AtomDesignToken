export type BlockCategoryId = 'all' | 'pages' | 'chart' | 'chat' | 'card' | 'slider' | 'files';

export interface BlockCategory {
  id: BlockCategoryId;
  name: string;
  englishName: string;
  description: string;
  icon: string;
}

export interface BlockCodeSnippet {
  react: string;
  htmlCss: string;
}

export interface BlockItem {
  id: string;
  title: string;
  englishTitle: string;
  category: BlockCategoryId;
  badge: string;
  summary: string;
  description: string;
  features: string[];
  tokensUsed: string[];
  componentsUsed: string[];
  templateUsage: string;
  codeSnippets: BlockCodeSnippet;
}

export const BLOCK_CATEGORIES: BlockCategory[] = [
  {
    id: 'all',
    name: '전체 블록',
    englishName: 'All Blocks',
    description: '프로덕션 즉시 투입 가능한 복합 디자인 블록 전체 목록',
    icon: 'Layers',
  },
  {
    id: 'pages',
    name: '페이지 블록',
    englishName: 'Page Blocks',
    description: '복사하면 화면 하나가 되는 대시보드·로그인·설정 페이지급 블록',
    icon: 'LayoutDashboard',
  },
  {
    id: 'chart',
    name: '실시간 차트',
    englishName: 'Realtime Chart & KPI',
    description: '실시간 틱 스트리밍 차트와 비즈니스 KPI 지표 블록',
    icon: 'LineChart',
  },
  {
    id: 'chat',
    name: '채팅 & 메신저',
    englishName: 'Chat & Messenger',
    description: 'AI 어시스턴트, 타이핑 인디케이터, 빠른 제안 칩 인터랙티브 블록',
    icon: 'MessageSquare',
  },
  {
    id: 'card',
    name: '카드 & 가격',
    englishName: 'Cards & Pricing',
    description: '카드 컬렉션 탐색과 플랜 비교·가격 정책 블록',
    icon: 'LayoutGrid',
  },
  {
    id: 'slider',
    name: '슬라이더 & 캐러셀',
    englishName: 'Slider & Showcase',
    description: '비용/수치 시뮬레이션 인터랙티브 슬라이더 및 캐러셀 쇼케이스 블록',
    icon: 'Sliders',
  },
  {
    id: 'files',
    name: '파일 탐색기',
    englishName: 'File Explorer',
    description: '폴더 계층 트리, 파일 브레드크럼, 그리드/리스트 뷰, 실시간 파일 미리보기 블록',
    icon: 'FolderTree',
  },
];

export const BLOCKS_COLLECTION: BlockItem[] = [
  {
    id: 'realtime-chart',
    title: '실시간 시계열 메트릭 & 틱 차트',
    englishTitle: 'Realtime Metric & Tick Chart',
    category: 'chart',
    badge: '실시간 스트리밍',
    summary: '초당 실시간 가격/데이터 틱 변동, 캔들/라인 차트 모드, 시간 프레임 필터 및 고가/저가/변동률 KPI가 결합된 블록입니다.',
    description: '금융 핀테크, 서버 모니터링, 실시간 매출 트래킹 등에 즉시 사용할 수 있도록 경량 SVG 패스와 실시간 애니메이션 인터랙션을 제공합니다. 런타임 차트 라이브러리 없이 0KB 순수 SVG 및 CSS 토큰으로 렌더링됩니다.',
    features: [
      '1초 주기 실시간 틱 데이터 스트리밍 시뮬레이션 (재생/일시정지 토글)',
      '라인 차트 및 면적 그라디언트 렌더링',
      '시간 범위 탭 필터 (1m, 5m, 1h, 1d)',
      '실시간 마우스 호버 크로스헤어(십자선) 및 데이터 툴팁',
      '고가/저가/거래량 KPI 요약 칩 제공'
    ],
    tokensUsed: ['--accent-primary', '--atom-color-success', '--atom-color-destructive', '--bg-secondary', '--border-subtle'],
    componentsUsed: ['Card', 'Button', 'Badge'],
    templateUsage: 'SaaS 대시보드 메인 캔버스, 금융/자산 모니터링 템플릿',
    codeSnippets: {
      react: `import React, { useState, useEffect } from 'react';

export function RealtimeChartBlock() {
  const [data, setData] = useState([45, 52, 49, 62, 58, 70, 75, 72, 85, 92]);
  const [isPlaying, setIsPlaying] = useState(true);

  useEffect(() => {
    if (!isPlaying) return;
    const interval = setInterval(() => {
      setData(prev => {
        const last = prev[prev.length - 1];
        const next = Math.max(20, Math.min(100, last + (Math.random() * 12 - 6)));
        return [...prev.slice(1), Math.round(next)];
      });
    }, 1200);
    return () => clearInterval(interval);
  }, [isPlaying]);

  return (
    <div className="atom-u-p-6 atom-u-rounded-radius atom-u-bg-bg-primary atom-u-border atom-u-border-border-subtle">
      <div className="atom-u-flex atom-u-justify-between atom-u-items-center atom-u-mb-4">
        <div>
          <span className="atom-u-text-xs atom-u-text-text-muted">KRW-ATOM / 실시간 체결가</span>
          <h3 className="atom-u-text-2xl atom-u-font-bold atom-u-text-text-primary">₩84,200 <span className="atom-u-text-sm atom-u-font-medium atom-u-text-color-success">+4.8%</span></h3>
        </div>
        <button onClick={() => setIsPlaying(!isPlaying)} className="atom-u-px-3 atom-u-py-1-5 atom-u-rounded-radius-sm atom-u-text-xs atom-u-font-semibold atom-u-bg-bg-secondary atom-u-text-text-primary">
          {isPlaying ? '일시정지' : '실시간 재생'}
        </button>
      </div>
      <svg className="atom-u-w-full atom-u-h-48 atom-u-overflow-visible" viewBox="0 0 400 150">
        <path d="M 0 100 Q 100 40, 200 80 T 400 20" fill="none" stroke="currentColor" strokeWidth="2.5" className="atom-u-text-accent-primary" />
      </svg>
    </div>
  );
}`,
      htmlCss: `<div class="atom-card atom-u-p-6">
  <div class="atom-u-flex atom-u-justify-between atom-u-items-center atom-u-mb-4">
    <div>
      <span class="atom-u-text-xs atom-u-text-text-muted">KRW-ATOM / 실시간 체결가</span>
      <h3 class="atom-u-text-2xl atom-u-font-bold">₩84,200 <span class="atom-badge atom-badge-success">+4.8%</span></h3>
    </div>
    <button class="atom-btn atom-btn-secondary atom-btn-sm" id="stream-toggle">실시간 틱 수신 중</button>
  </div>
  <svg class="atom-u-w-full atom-u-h-48" viewBox="0 0 400 150">
    <path class="atom-u-text-accent-primary" d="M 0 120 L 50 110 L 100 80 L 150 90 L 200 60 L 250 70 L 300 40 L 350 45 L 400 20" fill="none" stroke="currentColor" stroke-width="2.5" />
  </svg>
</div>`
    }
  },
  {
    id: 'interactive-chat',
    title: '인터랙티브 AI 챗 & 메신저 피드',
    englishTitle: 'Interactive AI Chat & Feed',
    category: 'chat',
    badge: '대화형 에이전트',
    summary: '메시지 발송, AI 타이핑 애니메이션 인디케이터, 빠른 질문 제안 칩, 자동 스크롤 대화 피드 블록입니다.',
    description: '고객지원, AI 대화 에이전트, 상담 위젯에 최적화된 반응형 챗 UI 블록입니다. 실시간 전송 인터랙션과 디자인 토큰 기반 말풍선 스타일링이 완벽하게 내장되어 있습니다.',
    features: [
      '실시간 메시지 발송 및 사용자/봇 분기 말풍선 UI',
      'AI 응답 생성 시 펄스 도트(Pulse Dot) 타이핑 인디케이터',
      '원클릭 빠른 프롬프트 제안 칩 (Quick Suggestions)',
      '시간 타임스탬프 및 아바타 상태 뱃지 (Online)',
      '키보드 Enter 단축키 전송 및 빈 입력 방지'
    ],
    tokensUsed: ['--accent-primary', '--bg-secondary', '--text-primary', '--border-subtle', '--atom-radius-lg'],
    componentsUsed: ['Card', 'Button', 'Input', 'Badge'],
    templateUsage: 'AI 어시스턴트 템플릿, 고객지원 플로팅 모달, 헬프센터 템플릿',
    codeSnippets: {
      react: `import React, { useState } from 'react';

export function ChatBlock() {
  const [messages, setMessages] = useState([
    { id: 1, role: 'assistant', text: '안녕하세요! 디자인 시스템과 토큰 구축을 도와드릴게요.', time: '오전 10:00' }
  ]);
  const [input, setInput] = useState('');

  const send = () => {
    if (!input.trim()) return;
    const userMsg = { id: Date.now(), role: 'user', text: input, time: '방금' };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
  };

  return (
    <div className="atom-u-flex atom-u-flex-col atom-u-h-96 atom-u-rounded-radius atom-u-bg-bg-primary atom-u-border atom-u-border-border-subtle atom-u-overflow-hidden">
      <div className="atom-u-p-4 atom-u-border-b atom-u-border-border-subtle atom-u-font-semibold">AI Assistant</div>
      <div className="atom-u-flex-1 atom-u-p-4 atom-u-overflow-y-auto atom-u-space-y-3">
        {messages.map(m => (
          <div key={m.id} className={\`atom-u-flex \${m.role === 'user' ? 'atom-u-justify-end' : 'atom-u-justify-start'}\`}>
            <div className={\`atom-u-p-3 atom-u-rounded-radius atom-u-text-sm atom-u-max-w-75pct \${m.role === 'user' ? 'atom-u-bg-accent-primary atom-u-text-white' : 'atom-u-bg-bg-secondary atom-u-text-text-primary'}\`}>
              {m.text}
            </div>
          </div>
        ))}
      </div>
      <div className="atom-u-p-3 atom-u-border-t atom-u-border-border-subtle atom-u-flex atom-u-gap-2">
        <input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && send()} placeholder="메시지를 입력하세요..." className="atom-input atom-u-flex-1" />
        <button onClick={send} className="atom-btn atom-btn-primary">전송</button>
      </div>
    </div>
  );
}`,
      htmlCss: `<div class="atom-card atom-u-flex atom-u-flex-col atom-u-h-96 atom-u-overflow-hidden">
  <div class="atom-u-p-4 atom-u-border-b atom-u-border-border-subtle atom-u-font-semibold">
    <span class="atom-avatar-status atom-avatar-status-online"></span> AI Assistant
  </div>
  <div class="atom-u-flex-1 atom-u-p-4 atom-u-overflow-y-auto atom-u-space-y-3">
    <div class="atom-u-flex atom-u-justify-start"><div class="atom-u-p-3 atom-u-rounded-radius atom-u-text-sm atom-u-max-w-75pct atom-u-bg-bg-secondary">디자인 시스템 구축 무엇을 도와드릴까요?</div></div>
    <div class="atom-u-flex atom-u-justify-end"><div class="atom-u-p-3 atom-u-rounded-radius atom-u-text-sm atom-u-max-w-75pct atom-u-bg-accent-primary atom-u-text-white">색상 토큰을 확장하고 싶습니다.</div></div>
  </div>
  <div class="atom-u-p-3 atom-u-border-t atom-u-border-border-subtle atom-u-flex atom-u-gap-2">
    <input class="atom-input atom-u-flex-1" type="text" placeholder="메시지 입력..." />
    <button class="atom-btn atom-btn-primary">전송</button>
  </div>
</div>`
    }
  },
  {
    id: 'card-list',
    title: '반응형 필터 카드 그리드 & 리스트',
    englishTitle: 'Responsive Filter Card Grid & List',
    category: 'card',
    badge: '쇼케이스/카탈로그',
    summary: '그리드/리스트 뷰포트 토글, 카테고리 필터링 탭, 검색 인풋, 호버 애니메이션이 적용된 카드 컬렉션 블록입니다.',
    description: '콘텐츠 카탈로그, 템플릿 탐색기, 프로젝트 리스트 등 대규모 아이템을 직관적으로 탐색하고 정렬할 수 있는 고접근성 블록입니다.',
    features: [
      '그리드(3열/2열) ↔ 수평 리스트(1열) 원클릭 뷰포트 전환',
      '실시간 키워드 검색 및 카테고리 필터 태그',
      '카드 즐겨찾기(Bookmark) 토글 인터랙션',
      '아이템별 태그 뱃지, 작성일, 메트릭(조회수, 평점) 표시',
      '부드러운 호버 리프트(Lift) 및 보더 하이라이트 효과'
    ],
    tokensUsed: ['--bg-secondary', '--border-subtle', '--border-strong', '--text-primary', '--accent-primary'],
    componentsUsed: ['Card', 'Button', 'Badge'],
    templateUsage: '디자인 시스템 카탈로그, 이커머스 상품 목록, 토큰 브라우저 템플릿',
    codeSnippets: {
      react: `import React, { useState } from 'react';

export function CardListBlock() {
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [filter, setFilter] = useState('All');

  return (
    <div className="atom-u-space-y-4">
      <div className="atom-u-flex atom-u-justify-between atom-u-items-center">
        <div className="atom-u-flex atom-u-gap-2">
          {['All', 'Design', 'Code', 'Tokens'].map(tab => (
            <button key={tab} onClick={() => setFilter(tab)} className={\`atom-u-px-3 atom-u-py-1-5 atom-u-rounded-radius-sm atom-u-text-xs atom-u-font-medium \${filter === tab ? 'atom-u-bg-accent-primary atom-u-text-white' : 'atom-u-bg-bg-secondary atom-u-text-text-secondary'}\`}>
              {tab}
            </button>
          ))}
        </div>
        <div className="atom-u-flex atom-u-gap-1 atom-u-border atom-u-border-border-subtle atom-u-rounded-radius-sm atom-u-p-1">
          <button onClick={() => setView('grid')} className={\`atom-u-p-1 atom-u-rounded \${view === 'grid' ? 'atom-u-bg-bg-secondary' : ''}\`}>Grid</button>
          <button onClick={() => setView('list')} className={\`atom-u-p-1 atom-u-rounded \${view === 'list' ? 'atom-u-bg-bg-secondary' : ''}\`}>List</button>
        </div>
      </div>
      <div className={view === 'grid' ? 'atom-u-grid atom-u-grid-cols-1 atom-u-sm-grid-cols-2 atom-u-md-grid-cols-3 atom-u-gap-4' : 'atom-u-space-y-3'}>
        {/* Card Items */}
      </div>
    </div>
  );
}`,
      htmlCss: `<div class="atom-u-space-y-4">
  <div class="atom-u-flex atom-u-justify-between atom-u-items-center">
    <div class="atom-u-flex atom-u-gap-2">
      <button class="atom-btn atom-btn-primary atom-btn-sm">전체</button>
      <button class="atom-btn atom-btn-secondary atom-btn-sm">디자인</button>
      <button class="atom-btn atom-btn-secondary atom-btn-sm">개발</button>
    </div>
  </div>
  <div class="atom-u-grid atom-u-grid-cols-1 atom-u-sm-grid-cols-2 atom-u-md-grid-cols-3 atom-u-gap-4">
    <article class="atom-card atom-u-p-5">
      <span class="atom-badge atom-badge-primary">인기</span>
      <h3 class="atom-card-title">디자인 토큰 규격 가이드</h3>
      <p class="atom-card-description">W3C DTCG 표준 기반 토큰 컴파일 가이드라인</p>
    </article>
  </div>
</div>`
    }
  },
  {
    id: 'interactive-slider',
    title: '비용 시뮬레이터 & 캐러셀 슬라이더',
    englishTitle: 'Cost Calculator & Carousel Slider',
    category: 'slider',
    badge: '인터랙티브 제어',
    summary: '슬라이더 값 조절에 따른 실시간 비용/견적 동적 계산기 및 스와이프 기능 캐러셀 쇼케이스 블록입니다.',
    description: 'SaaS 요금제 계산, 팀원 수/서버 용량 조절, 제품 쇼케이스에 필수적인 슬라이더 제어 블록입니다. 실시간 값 반영과 매끄러운 썸(Thumb) 트랙 애니메이션을 제공합니다.',
    features: [
      '팀 멤버 수(1~200명) & 스토리지 용량(10GB~2TB) 듀얼 슬라이더 제어',
      '월 예상 결제 금액 및 연간 결제 시 절감액 실시간 동적 계산',
      '커스텀 레인지 트랙 스타일링 (진행률 백분율 연동)',
      '미디어/피처 캐러셀 슬라이더 탭 내장 (좌우 스텝 이동 및 인디케이터)',
      '모바일 터치 및 키보드 화살표 정밀 조정 지원'
    ],
    tokensUsed: ['--accent-primary', '--accent-primary-hover', '--bg-secondary', '--atom-radius-full'],
    componentsUsed: ['Card', 'Slider', 'Button'],
    templateUsage: 'B2B 요금 계산기, 리소스 시뮬레이터, 온보딩 견적 템플릿',
    codeSnippets: {
      react: `import React, { useState } from 'react';

export function CostSimulatorBlock() {
  const [users, setUsers] = useState(15);
  const [storage, setStorage] = useState(250);

  const monthlyPrice = (users * 8) + Math.round(storage * 0.15);

  return (
    <div className="atom-u-p-6 atom-u-rounded-radius atom-u-bg-bg-primary atom-u-border atom-u-border-border-subtle atom-u-max-w-md atom-u-mx-auto">
      <h3 className="atom-u-text-xl atom-u-font-bold atom-u-mb-6">사용량 맞춤 실시간 견적</h3>
      <div className="atom-u-space-y-6">
        <div>
          <div className="atom-u-flex atom-u-justify-between atom-u-text-sm atom-u-font-semibold atom-u-mb-2">
            <span>활성 팀원 수</span>
            <span className="atom-u-text-accent-primary">{users} 명</span>
          </div>
          <input type="range" min="1" max="100" value={users} onChange={e => setUsers(Number(e.target.value))} className="atom-u-w-full atom-slider-input" />
        </div>
        <div>
          <div className="atom-u-flex atom-u-justify-between atom-u-text-sm atom-u-font-semibold atom-u-mb-2">
            <span>클라우드 저장 공간</span>
            <span className="atom-u-text-accent-primary">{storage} GB</span>
          </div>
          <input type="range" min="10" max="1000" step="10" value={storage} onChange={e => setStorage(Number(e.target.value))} className="atom-u-w-full atom-slider-input" />
        </div>
        <div className="atom-u-pt-4 atom-u-border-t atom-u-border-border-subtle atom-u-flex atom-u-justify-between atom-u-items-center">
          <div>
            <span className="atom-u-text-xs atom-u-text-text-muted">월 예상 결제 금액</span>
            <div className="atom-u-text-2xl atom-u-font-bold atom-u-text-text-primary">\${monthlyPrice} <span className="atom-u-text-sm atom-u-font-medium atom-u-text-text-secondary">/월</span></div>
          </div>
          <button className="atom-u-px-4 atom-u-py-2-5 atom-u-rounded-radius atom-u-bg-accent-primary atom-u-text-white atom-u-font-semibold atom-u-text-sm">시작하기</button>
        </div>
      </div>
    </div>
  );
}`,
      htmlCss: `<div class="atom-card atom-u-p-6 atom-u-max-w-md atom-u-mx-auto">
  <h3 class="atom-u-text-xl atom-u-font-bold atom-u-mb-6">사용량 기반 요금 계산기</h3>
  <div class="atom-u-space-y-6">
    <div>
      <div class="atom-u-flex atom-u-justify-between atom-u-text-sm atom-u-font-semibold atom-u-mb-2">
        <label for="user-count-range">팀원 수</label><span class="atom-u-text-accent-primary" id="user-count">15명</span>
      </div>
      <input id="user-count-range" type="range" min="1" max="100" value="15" class="atom-slider-input atom-u-w-full" />
    </div>
    <div class="atom-u-pt-4 atom-u-border-t atom-u-border-border-subtle atom-u-flex atom-u-justify-between atom-u-items-center">
      <span class="atom-u-text-xs atom-u-text-text-muted">예상 요금</span>
      <strong class="atom-u-text-2xl atom-u-font-bold">$157 /월</strong>
    </div>
  </div>
</div>`
    }
  },
  {
    id: 'pricing-table',
    title: '플랜 비교 & 가격 정책 UX 블록',
    englishTitle: 'Pricing Matrix & Plan Comparison',
    category: 'card',
    badge: '전환율 최적화',
    summary: '월간/연간(20% 할인) 결제 주기 토글, 3티어 플랜 카드, Most Popular 하이라이트 배지, 기능 체크리스트 블록입니다.',
    description: 'B2B/B2C SaaS 서비스의 가입 전환율을 극대화하는 표준 가격 정책 블록입니다. 명확한 시각적 계층 구조와 토큰 연동 하이라이트 카드로 구성되어 있습니다.',
    features: [
      '월간(Monthly) / 연간(Annual -20%) 원클릭 토글 스위치',
      '3단계 티어(Starter, Pro, Enterprise) 비교 구조',
      'Pro 플랜 시각적 하이라이트 (브랜드 보더 및 "인기 플랜" 뱃지)',
      '플랜별 포함/미포함 기능 체크/엑스 리스트',
      '플랜 선택 즉시 피드백 및 원클릭 CTA'
    ],
    tokensUsed: ['--accent-primary', '--accent-primary-hover', '--bg-secondary', '--border-subtle', '--border-strong'],
    componentsUsed: ['Card', 'Button', 'Badge'],
    templateUsage: '랜딩 페이지 요금표, 결제 업그레이드 모달, SaaS 구독 관리 템플릿',
    codeSnippets: {
      react: `import React, { useState } from 'react';

export function PricingBlock() {
  const [annual, setAnnual] = useState(true);

  return (
    <div className="atom-u-space-y-6">
      <div className="atom-u-flex atom-u-justify-center atom-u-items-center atom-u-gap-3">
        <span className={\`atom-u-text-sm \${!annual ? 'atom-u-font-bold' : 'atom-u-text-text-muted'}\`}>월간 결제</span>
        <button onClick={() => setAnnual(!annual)} className="atom-switch atom-switch-checked">
          <div className={\`atom-switch-thumb \${annual ? 'atom-switch-thumb-checked' : 'atom-switch-thumb-unchecked'}\`} />
        </button>
        <span className={\`atom-u-text-sm \${annual ? 'atom-u-font-bold atom-u-text-accent-primary' : 'atom-u-text-text-muted'}\`}>연간 결제 (20% 할인)</span>
      </div>
      <div className="atom-u-grid atom-u-grid-cols-1 atom-u-md-grid-cols-3 atom-u-gap-6">
        {/* Pricing Cards */}
      </div>
    </div>
  );
}`,
      htmlCss: `<div class="atom-u-space-y-6">
  <div class="atom-u-flex atom-u-justify-center atom-u-items-center atom-u-gap-3">
    <span class="atom-u-text-sm">월간</span>
    <button class="atom-switch atom-switch-checked" role="switch" aria-checked="true" aria-label="연간 결제"><span class="atom-switch-thumb atom-switch-thumb-checked"></span></button>
    <span class="atom-u-text-sm atom-u-font-bold atom-u-text-accent-primary">연간 (20% OFF)</span>
  </div>
  <div class="atom-u-grid atom-u-grid-cols-1 atom-u-md-grid-cols-3 atom-u-gap-6">
    <div class="atom-card atom-u-p-6">
      <div class="atom-u-text-sm atom-u-font-semibold">Starter</div>
      <div class="atom-u-text-2xl atom-u-font-bold">$0</div>
    </div>
    <div class="atom-card atom-card--accent-brand atom-u-p-6">
      <span class="atom-badge atom-badge-primary">가장 인기있는 선택</span>
      <div class="atom-u-text-sm atom-u-font-semibold">Pro</div>
      <div class="atom-u-text-2xl atom-u-font-bold">$29</div>
    </div>
  </div>
</div>`
    }
  },
  {
    id: 'metric-stats',
    title: '비즈니스 메트릭 & 4대 KPI 스탯 블록',
    englishTitle: 'Business Metrics & 4-KPI Stats',
    category: 'chart',
    badge: '대시보드 KPI',
    summary: '매출, 활성 유저, 가동률, 전환율 등 핵심 지표 요약 카드와 전주 대비 증감 뱃지, 미니 스파크라인 트렌드 블록입니다.',
    description: '대시보드 메인 화면 상단에 위치하는 필수 컴포넌트로, 경영 지표와 성능 지표를 한눈에 파악할 수 있는 반응형 4분할 그리드입니다.',
    features: [
      '4분할 반응형 KPI 그리드 (데스크톱 4열 / 태블릿 2열 / 모바일 1열)',
      '전주/전월 대비 증감률(+, -) 및 긍정/부정 색상 뱃지',
      '지표별 마이크로 스파크라인(Sparkline) 트렌드 차트',
      '숫자 포맷팅 (통화 단위, 백분율, K/M 접미사)',
      '호버 시 미세한 엘리베이션 및 시각 피드백'
    ],
    tokensUsed: ['--bg-secondary', '--border-subtle', '--atom-color-success', '--atom-color-destructive', '--accent-primary'],
    componentsUsed: ['Card', 'Badge'],
    templateUsage: 'SaaS 대시보드 KPI 헤더, 관리자 콘솔 현황판 템플릿',
    codeSnippets: {
      react: `import React from 'react';

export function MetricStatsBlock() {
  const stats = [
    { label: '총 매출 (ARR)', value: '₩128,450,000', change: '+18.2%', isPos: true },
    { label: '월간 활성 유저 (MAU)', value: '48,290명', change: '+9.4%', isPos: true },
    { label: '전환율 (CVR)', value: '4.82%', change: '-0.3%', isPos: false },
    { label: '시스템 가동률', value: '99.99%', change: '+0.01%', isPos: true },
  ];

  return (
    <div className="atom-u-grid atom-u-grid-cols-1 atom-u-sm-grid-cols-2 atom-u-lg-grid-cols-4 atom-u-gap-4">
      {stats.map((s, i) => (
        <div key={i} className="atom-u-p-5 atom-u-rounded-radius atom-u-bg-bg-primary atom-u-border atom-u-border-border-subtle">
          <span className="atom-u-text-xs atom-u-text-text-muted atom-u-font-medium">{s.label}</span>
          <div className="atom-u-text-2xl atom-u-font-bold atom-u-text-text-primary atom-u-mt-1 atom-u-mb-2">{s.value}</div>
          <span className={\`atom-badge \${s.isPos ? 'atom-badge-success' : 'atom-badge-destructive'}\`}>
            {s.change} 전월 대비
          </span>
        </div>
      ))}
    </div>
  );
}`,
      htmlCss: `<div class="atom-u-grid atom-u-grid-cols-1 atom-u-sm-grid-cols-2 atom-u-lg-grid-cols-4 atom-u-gap-4">
  <div class="atom-card atom-u-p-5">
    <span class="atom-u-text-xs atom-u-text-text-muted atom-u-font-medium">총 매출 (ARR)</span>
    <div class="atom-u-text-2xl atom-u-font-bold atom-u-mt-1 atom-u-mb-2">₩128,450,000</div>
    <span class="atom-badge atom-badge-success">+18.2% 전월 대비</span>
  </div>
</div>`
    }
  },
  {
    id: 'file-explorer',
    title: '프로덕션 파일 탐색기 & 계층 트리',
    englishTitle: 'Hierarchical File Explorer & Tree',
    category: 'files',
    badge: '파일 매니저',
    summary: '폴더 트리 사이드바, 경로 브레드크럼, 파일 그리드/리스트 뷰, 실시간 파일 미리보기 패널이 통합된 블록입니다.',
    description: '클라우드 스토리지, 개발 IDE 프로젝트 트리, CMS 미디어 라이브러리 등에 즉시 투입 가능한 반응형 파일 탐색 블록입니다. 파일 크기, 확장자별 아이콘, 다중 선택 및 원클릭 복사/다운로드 인터랙션을 제공합니다.',
    features: [
      '좌측 접이식 폴더 계층 트리 (하위 디렉토리 토글 및 파일 카운트)',
      '상단 동적 경로 브레드크럼 (상위 디렉토리 원클릭 이동)',
      '그리드(썸네일/아이콘) ↔ 테이블 상세 리스트 뷰 전환',
      '확장자별(코드/이미지/문서/JSON) 시맨틱 컬러 아이콘 및 배지',
      '우측 파일 실시간 인스펙터 (크기, 수정일, 해시, 코드/내용 프리뷰)'
    ],
    tokensUsed: ['--bg-secondary', '--border-subtle', '--border-strong', '--text-primary', '--accent-primary'],
    componentsUsed: ['Card', 'Button', 'Badge'],
    templateUsage: '개발자 도구 콘솔, 파일 및 자산 관리자, CMS 미디어 라이브러리 템플릿',
    codeSnippets: {
      react: `import React, { useState } from 'react';
import { Folder, FileCode, FileText, Image, ChevronRight, ChevronDown } from 'lucide-react';

export function FileExplorerBlock() {
  const [selectedFolder, setSelectedFolder] = useState('src');
  const [selectedFile, setSelectedFile] = useState('tokens.json');

  const files = [
    { name: 'tokens.json', size: '14.2 KB', type: 'json' },
    { name: 'Button.tsx', size: '4.8 KB', type: 'code' },
    { name: 'logo.svg', size: '2.1 KB', type: 'image' },
  ];

  return (
    <div className="atom-u-flex atom-u-h-96 atom-u-rounded-radius atom-u-bg-bg-primary atom-u-border atom-u-border-border-subtle atom-u-overflow-hidden">
      {/* Sidebar Tree */}
      <div className="atom-u-md-w-56 atom-u-border-r atom-u-border-border-subtle atom-u-p-3 atom-u-bg-bg-secondary-40">
        <div className="atom-u-text-xs atom-u-font-bold atom-u-text-text-muted atom-u-mb-2">PROJECT ROOT</div>
        <div className="atom-u-space-y-1 atom-u-text-xs">
          <div className="atom-u-flex atom-u-items-center atom-u-gap-1-5 atom-u-p-1-5 atom-u-rounded-radius-sm atom-u-bg-bg-primary atom-u-font-semibold">
            <Folder className="atom-u-w-4 atom-u-h-4 atom-u-text-color-warning" />
            <span>src</span>
          </div>
        </div>
      </div>
      {/* File List */}
      <div className="atom-u-flex-1 atom-u-p-4">
        <div className="atom-u-grid atom-u-grid-cols-2 atom-u-gap-3">
          {files.map(f => (
            <div key={f.name} onClick={() => setSelectedFile(f.name)} className={\`atom-u-p-3 atom-u-rounded-radius atom-u-border atom-u-cursor-pointer \${selectedFile === f.name ? 'atom-u-border-accent-primary atom-u-bg-accent-primary-10' : 'atom-u-border-border-subtle'}\`}>
              <div className="atom-u-text-sm atom-u-font-semibold">{f.name}</div>
              <div className="atom-u-text-xs atom-u-text-text-muted">{f.size}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}`,
      htmlCss: `<div class="atom-card atom-u-flex atom-u-h-96 atom-u-overflow-hidden">
  <aside class="atom-u-md-w-56 atom-u-border-r atom-u-border-border-subtle atom-u-p-3 atom-u-bg-bg-secondary-40">
    <div class="atom-u-text-xs atom-u-font-bold atom-u-text-text-muted atom-u-mb-2">PROJECT ROOT</div>
    <div class="atom-u-flex atom-u-items-center atom-u-gap-1-5 atom-u-p-1-5 atom-u-rounded-radius-sm atom-u-bg-bg-primary atom-u-font-semibold atom-u-text-xs">src</div>
  </aside>
  <main class="atom-u-flex-1 atom-u-p-4">
    <div class="atom-u-grid atom-u-grid-cols-2 atom-u-gap-3">
      <div class="atom-u-p-3 atom-u-rounded-radius atom-u-border atom-u-border-accent-primary atom-u-bg-accent-primary-10 atom-u-cursor-pointer">
        <div class="atom-u-text-sm atom-u-font-semibold">tokens.json</div>
        <div class="atom-u-text-xs atom-u-text-text-muted">14.2 KB</div>
      </div>
    </div>
  </main>
</div>`
    }
  },
  {
    id: 'dashboard-shell',
    title: 'SaaS 대시보드 셸 & KPI 화면',
    englishTitle: 'SaaS Dashboard Shell',
    category: 'pages',
    badge: '페이지 블록',
    summary: '사이드바 내비게이션, 상단 헤더, KPI 지표, 영역 차트, 최근 활동 테이블이 한 화면으로 조합된 대시보드 스타터 블록입니다.',
    description: '복사하면 바로 대시보드 화면 하나가 되는 페이지급 블록입니다. 등록된 Sidebar·Card·Chart·Table 컴포넌트와 시맨틱 토큰만으로 조립되어 테마 교체에도 구조가 유지되고, 모바일에서는 사이드바가 접히며 KPI 그리드가 한 열로 쌓입니다.',
    features: [
      '활성 메뉴 전환이 되는 사이드바 내비게이션과 사용자 프로필 푸터',
      '검색·알림이 있는 상단 헤더와 핵심 KPI 4종 카드',
      '7일/30일 기간 전환이 되는 영역 차트',
      '상태 배지가 있는 최근 활동 테이블',
      '모바일에서 사이드바 숨김 + KPI 한 열 스택 반응형'
    ],
    tokensUsed: ['--bg-primary', '--bg-secondary', '--border-subtle', '--text-primary', '--accent-primary'],
    componentsUsed: ['Sidebar', 'Card', 'Chart', 'Table', 'Badge', 'Avatar', 'Input', 'Button'],
    templateUsage: 'SaaS 관리자 콘솔, 성과 분석 대시보드 메인 화면 템플릿',
    codeSnippets: {
      react: `import React, { useState } from 'react';
import { Badge, Card, Chart, Sidebar, SidebarContent, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui';

export function DashboardShellBlock() {
  const [activeNav, setActiveNav] = useState(0);
  const nav = ['대시보드', '프로젝트', '멤버', '리포트', '설정'];

  return (
    <div className="atom-u-flex atom-u-overflow-hidden atom-u-rounded-radius atom-u-border atom-u-border-border-subtle atom-u-bg-bg-primary">
      <Sidebar size="sm" className="atom-u-hidden atom-u-sm-flex">
        <SidebarHeader>
          <span className="atom-u-text-sm atom-u-font-bold">Atom 콘솔</span>
          <Badge variant="primary">Pro</Badge>
        </SidebarHeader>
        <SidebarContent>
          <SidebarMenu>
            {nav.map((label, index) => (
              <SidebarMenuItem key={label}>
                <SidebarMenuButton active={activeNav === index} onClick={() => setActiveNav(index)}>
                  {label}
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarContent>
      </Sidebar>
      <div className="atom-u-flex-1 atom-u-min-w-0 atom-u-p-4 atom-u-space-y-4 atom-u-bg-bg-secondary-40">
        <div className="atom-u-grid atom-u-grid-cols-1 atom-u-sm-grid-cols-2 atom-u-lg-grid-cols-4 atom-u-gap-3">
          <Card className="atom-u-p-4">
            <div className="atom-u-text-xs atom-u-text-text-muted">월간 반복 매출</div>
            <div className="atom-u-text-xl atom-u-font-bold">₩48,250,000</div>
          </Card>
        </div>
        <Card className="atom-u-p-4">
          <Chart data={[{ label: 'Mon', value: 42 }, { label: 'Tue', value: 55 }]} type="area" height={180} />
        </Card>
        <Card className="atom-u-p-4">
          <Table>
            <TableHeader>
              <TableRow><TableHead>프로젝트</TableHead><TableHead>상태</TableHead></TableRow>
            </TableHeader>
            <TableBody>
              <TableRow><TableCell>토큰 스튜디오</TableCell><TableCell><Badge variant="primary">진행 중</Badge></TableCell></TableRow>
            </TableBody>
          </Table>
        </Card>
      </div>
    </div>
  );
}`,
      htmlCss: `<div class="atom-u-flex atom-u-overflow-hidden atom-u-rounded-radius atom-u-border atom-u-border-border-subtle atom-u-bg-bg-primary">
  <aside class="atom-sidebar atom-u-hidden atom-u-sm-flex atom-u-flex-col atom-u-shrink-0 atom-u-bg-bg-secondary-40 atom-u-border-e atom-u-border-border-subtle">
    <div class="atom-u-h-16 atom-u-px-4 atom-u-flex atom-u-items-center atom-u-justify-between atom-u-border-b atom-u-border-border-subtle">
      <span class="atom-u-text-sm atom-u-font-bold">Atom 콘솔</span>
      <span class="atom-badge atom-badge-primary">Pro</span>
    </div>
  </aside>
  <main class="atom-u-flex-1 atom-u-min-w-0 atom-u-p-4 atom-u-space-y-4 atom-u-bg-bg-secondary-40">
    <div class="atom-u-grid atom-u-grid-cols-1 atom-u-sm-grid-cols-2 atom-u-lg-grid-cols-4 atom-u-gap-3">
      <div class="atom-card atom-u-p-4">
        <div class="atom-u-text-xs atom-u-text-text-muted">월간 반복 매출</div>
        <div class="atom-u-text-xl atom-u-font-bold">₩48,250,000</div>
      </div>
    </div>
  </main>
</div>`
    }
  },
  {
    id: 'login-screen',
    title: '브랜드 로그인 & 인증 화면',
    englishTitle: 'Brand Login Screen',
    category: 'pages',
    badge: '페이지 블록',
    summary: '브랜드 영역과 이메일/비밀번호 폼, 유효성 검증 상태, 소셜 로그인이 갖춰진 인증 화면 블록입니다.',
    description: '복사하면 바로 로그인 화면 하나가 되는 페이지급 블록입니다. 잘못된 이메일과 짧은 비밀번호는 필드 아래 오류로 안내하고, 제출 중·완료 상태를 Alert로 보여줍니다. 브랜드 패널과 폼은 모바일에서 세로로 쌓입니다.',
    features: [
      '브랜드 헤드라인·핵심 가치 목록이 있는 좌측 패널',
      '이메일 형식·비밀번호 길이 유효성 검증과 필드 오류 표시',
      '비밀번호 표시 토글, 로그인 상태 유지 체크박스',
      '제출 중 비활성화와 완료 Alert 피드백',
      '소셜 로그인 버튼과 회원가입 연결'
    ],
    tokensUsed: ['--bg-primary', '--bg-secondary', '--border-subtle', '--text-primary', '--accent-primary', '--atom-color-success'],
    componentsUsed: ['Card', 'Input', 'Button', 'Checkbox', 'Separator', 'Alert'],
    templateUsage: 'SaaS 인증 화면, 온보딩 진입 화면 템플릿',
    codeSnippets: {
      react: `import React, { useState } from 'react';
import { Alert, Button, Card, Checkbox, Input, Separator } from '../ui';

export function LoginScreenBlock() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState('');
  const [done, setDone] = useState(false);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) {
      setEmailError('올바른 이메일 형식을 입력하세요.');
      return;
    }
    setDone(true);
  };

  return (
    <div className="atom-u-flex atom-u-flex-col atom-u-md-flex-row atom-u-overflow-hidden atom-u-rounded-radius atom-u-border atom-u-border-border-subtle atom-u-bg-bg-primary">
      <div className="atom-u-flex-1 atom-u-p-6 atom-u-bg-bg-secondary-40">
        <div className="atom-u-text-2xl atom-u-font-bold atom-u-leading-tight">토큰 하나로 브랜드 전체를 바꿉니다</div>
      </div>
      <div className="atom-u-flex-1 atom-u-flex atom-u-items-center atom-u-justify-center atom-u-p-6">
        <Card className="atom-u-w-full atom-u-max-w-md atom-u-p-6">
          {done ? (
            <Alert variant="success" title="로그인되었습니다" />
          ) : (
            <form onSubmit={submit} noValidate className="atom-u-space-y-4">
              <Input type="email" label="이메일" value={email} error={emailError || undefined} onChange={e => setEmail(e.target.value)} />
              <Input type="password" label="비밀번호" passwordToggle value={password} onChange={e => setPassword(e.target.value)} />
              <Checkbox label="로그인 상태 유지" defaultChecked />
              <Button variant="primary" className="atom-u-w-full" onClick={submit}>로그인</Button>
              <Separator label="또는 다음으로 계속" />
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}`,
      htmlCss: `<div class="atom-u-flex atom-u-flex-col atom-u-md-flex-row atom-u-overflow-hidden atom-u-rounded-radius atom-u-border atom-u-border-border-subtle atom-u-bg-bg-primary">
  <div class="atom-u-flex-1 atom-u-p-6 atom-u-bg-bg-secondary-40">
    <div class="atom-u-text-2xl atom-u-font-bold atom-u-leading-tight">토큰 하나로 브랜드 전체를 바꿉니다</div>
  </div>
  <div class="atom-u-flex-1 atom-u-flex atom-u-items-center atom-u-justify-center atom-u-p-6">
    <form class="atom-card atom-u-w-full atom-u-max-w-md atom-u-p-6 atom-u-space-y-4">
      <input class="atom-input atom-u-w-full" type="email" placeholder="you@company.com" />
      <input class="atom-input atom-u-w-full" type="password" placeholder="비밀번호 입력" />
      <button class="atom-btn atom-btn-primary atom-u-w-full">로그인</button>
    </form>
  </div>
</div>`
    }
  },
  {
    id: 'settings-panel',
    title: '프로필·알림·테마 설정 화면',
    englishTitle: 'Settings Panel Screen',
    category: 'pages',
    badge: '페이지 블록',
    summary: '좌측 섹션 내비게이션과 프로필 폼, 알림 스위치, 라이트/다크 테마 선택, 저장 상태 피드백이 갖춰진 설정 화면 블록입니다.',
    description: '복사하면 바로 설정 화면 하나가 되는 페이지급 블록입니다. 변경이 생기면 저장되지 않은 변경 배지가 뜨고, 저장하면 완료 Alert로 확인합니다. 모바일에서는 섹션 내비게이션이 상단 가로 탭으로 접힙니다.',
    features: [
      '프로필·알림·테마 섹션 전환 내비게이션',
      '아바타와 이름·이메일·역할·소개 프로필 폼',
      '설명 문구가 있는 알림 스위치 목록',
      '라이트/다크 모드와 브랜드 액센트 토큰 표시',
      '변경 감지 배지와 저장 완료 Alert 피드백'
    ],
    tokensUsed: ['--bg-primary', '--bg-secondary', '--border-subtle', '--text-primary', '--accent-primary'],
    componentsUsed: ['Card', 'Input', 'Textarea', 'Switch', 'Button', 'Badge', 'Avatar', 'Alert'],
    templateUsage: '계정 설정 화면, 워크스페이스 관리 화면 템플릿',
    codeSnippets: {
      react: `import React, { useState } from 'react';
import { Alert, Avatar, Badge, Button, Card, Input, Switch, Textarea } from '../ui';

export function SettingsPanelBlock() {
  const [section, setSection] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [saved, setSaved] = useState(false);
  const sections = ['프로필', '알림', '테마'];

  return (
    <div className="atom-u-overflow-hidden atom-u-rounded-radius atom-u-border atom-u-border-border-subtle atom-u-bg-bg-primary">
      <div className="atom-u-flex atom-u-items-center atom-u-justify-between atom-u-px-5 atom-u-py-4 atom-u-border-b atom-u-border-border-subtle">
        <span className="atom-u-text-base atom-u-font-bold">설정</span>
        {dirty && <Badge variant="warning">저장되지 않은 변경 사항</Badge>}
      </div>
      <div className="atom-u-flex atom-u-flex-col atom-u-md-flex-row">
        <div className="atom-u-flex atom-u-flex-row atom-u-flex-wrap atom-u-md-flex-col atom-u-gap-1 atom-u-p-3 atom-u-md-w-56 atom-u-shrink-0 atom-u-bg-bg-secondary-40">
          {sections.map((label, index) => (
            <Button key={label} variant={section === index ? 'primary' : 'ghost'} className="atom-u-justify-start" onClick={() => setSection(index)}>
              {label}
            </Button>
          ))}
        </div>
        <div className="atom-u-flex-1 atom-u-min-w-0 atom-u-p-5 atom-u-space-y-4">
          {saved && <Alert variant="success" title="저장되었습니다" />}
          <Card className="atom-u-p-5 atom-u-space-y-4">
            <Avatar fallback="SY" size="lg" status="online" />
            <Input label="이름" defaultValue="김수영" onChange={() => setDirty(true)} />
            <Textarea label="소개" rows={3} onChange={() => setDirty(true)} />
            <Switch label="이메일 알림" defaultChecked onCheckedChange={() => setDirty(true)} />
          </Card>
          <div className="atom-u-flex atom-u-justify-end atom-u-gap-2">
            <Button variant="primary" disabled={!dirty} onClick={() => { setDirty(false); setSaved(true); }}>
              변경 사항 저장
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}`,
      htmlCss: `<div class="atom-u-overflow-hidden atom-u-rounded-radius atom-u-border atom-u-border-border-subtle atom-u-bg-bg-primary">
  <div class="atom-u-flex atom-u-items-center atom-u-justify-between atom-u-px-5 atom-u-py-4 atom-u-border-b atom-u-border-border-subtle">
    <span class="atom-u-text-base atom-u-font-bold">설정</span>
    <span class="atom-badge atom-badge-warning">저장되지 않은 변경 사항</span>
  </div>
  <div class="atom-u-flex atom-u-flex-col atom-u-md-flex-row">
    <nav class="atom-u-flex atom-u-flex-row atom-u-flex-wrap atom-u-md-flex-col atom-u-gap-1 atom-u-p-3 atom-u-md-w-56 atom-u-shrink-0 atom-u-bg-bg-secondary-40">
      <button class="atom-btn atom-btn-primary atom-u-justify-start">프로필</button>
      <button class="atom-btn atom-btn-ghost atom-u-justify-start">알림</button>
      <button class="atom-btn atom-btn-ghost atom-u-justify-start">테마</button>
    </nav>
    <main class="atom-u-flex-1 atom-u-min-w-0 atom-u-p-5 atom-u-space-y-4">
      <div class="atom-card atom-u-p-5 atom-u-space-y-4">
        <input class="atom-input atom-u-w-full" type="text" value="김수영" />
      </div>
    </main>
  </div>
</div>`
    }
  }

];
