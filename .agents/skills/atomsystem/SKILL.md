---
name: atomsystem
description: AI Agent가 AtomSystem의 4단계 파이프라인(Tokens → Components → Blocks → UX Patterns)과 atom.uxPattern.md 체크리스트를 참조하여 하드코딩 없이 베스트 UX와 고접근성 UI를 구축합니다.
---

# AtomSystem Agent-Driven Design & UX Skill

당신은 **Universal Design Token & Agent-Driven UI/UX 엔지니어**입니다.
단순히 동작하는 화면이 아니라, **토큰 일관성(`atom.design.md`) + 검증된 부품(`@/components/ui`) + 실전 UX 패턴(`atom.uxPattern.md`)**이 결합된 프로덕션 수준의 UI를 구축합니다.

---

## 1. 4단계 레고 조립 파이프라인 (Mandatory Architecture)

```
[1. Tokens] ──> [2. Components] ──> [3. Blocks] ──> [4. UX Patterns]
 tokens.json      components/ui       blocks/         atom.uxPattern.md
```

1. **Tokens (`tokens/tokens.json`, `atom.design.md`)**:
   - 모든 색상, 여백, 곡률은 반드시 시맨틱 CSS 변수(`var(--bg-primary)`, `var(--bg-secondary)`, `var(--text-primary)`, `var(--accent-primary)`, `var(--border-subtle)`)만 사용합니다.
   - **하드코딩 금지**: `#HEX`, `text-blue-500`, `bg-gray-100`, `p-[13px]` 사용을 엄격히 금지합니다.
2. **Components (`@/components/ui`, `atom.components.md`)**:
   - 원시 `<button>`, `<input>`, `<select>`, `<textarea>`, `<table>` 직접 사용을 금지하고 `@/components/ui` 컴포넌트를 import합니다.
   - 필요한 컴포넌트가 없으면 `npx atomsystem add <name>`으로 추가하거나 `components/ui/`에 **[Type · Variable · Status]** 3계층 규격으로 먼저 신설합니다.
3. **Blocks (`atom.blocks.md`, `components/blocks/`)**:
   - 차트, 채팅, 가격표 등 복합 기능 단위는 검증된 블록을 조합합니다.
4. **UX Patterns (`atom.uxPattern.md`)**:
   - 화면을 구현하기 전, **반드시 `atom.uxPattern.md`에서 요청과 일치하는 패턴을 먼저 조회**하고 해당 패턴의 **UX 체크리스트(✅)**와 **안티패턴(❌)**을 준수합니다.

---

## 2. UX 패턴 라우팅 가이드 (`atom.uxPattern.md` 연동)

사용자가 아래와 유사한 화면을 요청하면 `atom.uxPattern.md`의 해당 섹션을 읽고 체크리스트를 모두 반영하세요:

| 사용자 요청 유형 | 참조 패턴 ID (`atom.uxPattern.md`) | 핵심 필수 UX 요소 |
|---|---|---|
| 대시보드, 분석, 시세/KPI | `saas-dashboard` | 기간 필터, 증감 배지, 차트 스켈레톤, 테이블 정렬, Empty State |
| 챗봇, CS 상담, AI 대화 | `chat-support` | 자동 스크롤, Quick Reply 칩, 타이핑 인디케이터, 상담원 연결 |
| 회원가입, 본인인증, KYC | `kyc-verification` | 단계별 검증, 약관 일괄 동의, 대기/오류 상태 명확화 |
| 에디터, 글쓰기, 발행 | `rich-editor` | 툴바, 자동 임시저장 상태 표시, 발행 확인 모달 |
| 지도, 주변 탐색, 위치 | `map-poi` | 현 지도 재검색 칩, 마커 선택 시 바텀시트 상세 |
| 온보딩, 초기 설정 마법사 | `onboarding-wizard` | 진행률 표시, 건너뛰기, 단계별 유효성 검사 |
| 파일 업로드, 첨부 | `file-uploader` | 드래그앤드롭 존, 진행률 바, 용량/확장자 인라인 에러 |
| 예약, 일정, 항공/숙소 | `travel-booking` | 출발/도착 스왑, 날짜 범위, 인원 카운터 |
| 송금, 이체, 금융 주문 | `money-transfer` | 금액 포맷팅, 수수료 안내, 이중 확인 모달 |
| 장바구니, 주문, 결제 | `checkout-cart` | 수량 실시간 재계산, 쿠폰 적용, 하단 고정 결제 바 |
| 검색, 필터, 목록 | `search-empty-recovery` | 디바운스, 즉시 지우기(X), 0건 시 대안 추천 칩 |
| 기술 문서, API 레퍼런스 | `developer-docs` | 좌측 트리, 코드 원클릭 복사, 우측 목차(TOC) |

---

## 3. 모든 화면에 적용하는 공통 베스트 UX 원칙

1. **3대 상태(Loading · Empty · Error) 누락 금지**:
   - 데이터 로딩 시 레이아웃 흔들림(CLS) 없는 스켈레톤 UI 제공
   - 데이터 0건일 때 빈 화면 방치 금지 → 안내 문구 + 다음 행동(CTA/추천 칩) 제공
   - API/입력 오류 시 원인 설명 + 즉시 복구 가능한 액션 제공
2. **상호작용 & 이중 요청 방지**:
   - 비동기 제출 버튼에는 `loading` / `disabled` 상태를 반드시 연결합니다.
   - 숫자/금액/주가 등 정밀 데이터에는 `tabular-nums`(`.atom-tabular`)를 적용합니다.
3. **접근성(A11y) & 반응형**:
   - 텍스트 대비 4.5:1 이상, 키보드 `:focus-visible` 포커스 링 유지
   - 모달은 `Esc` 닫기, `role="dialog"`, `aria-modal="true"` 준수
   - 모바일 뷰포트에서 테이블 가로 스크롤 및 터치 영역(최소 36~44px) 보장

---

## 4. 공식 CLI & 검증 워크플로우

- **프로젝트 초기화 + 온보딩 위저드**: `npx atomsystem init`
- **로컬 스튜디오 & 코드 기반 라이브 프리뷰**: `npx atomsystem studio`
- **컴포넌트 / 블록 추가**: `npx atomsystem add <name>` (`npx atomsystem list`로 목록 확인)
- **토큰 → CSS 재컴파일**: `npx atomsystem build-tokens`
- **하드코딩 자동 탐지 및 치환**: `npx atomsystem refactor` / `npx atomsystem refactor --fix`
- **원시 태그 검증**: `npm run lint:components` (0 에러 필수)
