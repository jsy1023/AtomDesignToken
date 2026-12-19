# Changelog

## Unreleased (로컬 개발분, 미발행)

### Added
- 판정 피드백 루프 연결: MCP `record_judgment`/`get_feedback_report` 툴과 로컬 스튜디오 `GET/POST /api/studio/feedback` API, Plan 프리뷰 승인/반려 UI
- 템플릿 4종 추가(ai-chat, onboarding-wizard, pricing, search-results)로 총 10종
- 외부 소비자 E2E 스모크: `npm pack` 산출물을 격리 프로젝트에 설치해 init(--no-tailwind) → add → plan --code → tsc/esbuild → doctor 자동 검증

### Changed
- `components/blocks/` 블록 10종의 Tailwind 유틸리티를 atom-* 클래스+토큰 CSS로 전환해 `--no-tailwind` 소비자 계약 완결(가드 테스트로 재유입 차단)
- 거대 코어 파일 분해: studioServer, mcp/tools, planCodegen, StudioThemeManager/EditorModal을 책임별 모듈로 분리(공개 API·동작 동일, 각 500줄 이하)

## v0.25.2
### Changed
- PR #20 병합분 반영 릴리스

## v0.25.1
### Fixed
- 접근성 패턴 감사 후속과 Sprint 1 기반 복구: 크로스 OS·릴리즈 경로 정비 (PR #19)

## v0.25.0
### Added
- 접근성·모바일 패턴 감사 30건: 키보드 패턴, forced-colors, RTL 논리 속성, 인쇄 스타일, 모션 토큰 SSOT 등록 (PR #18)

## v0.24.0
### Added
- 내장 MCP 서버(stdio JSON-RPC), 테마 갤러리 82종, 레시피 갤러리·plan 플레이그라운드, Cmd+K 통합 검색
- CLI `doctor [--fix] [--json]`, `ci init`, plan 코드생성 html/vue 포맷, 오버레이 Portal·FocusTrap·ScrollLock과 명령형 `toast()`
- 패턴 감사 75건: 폼 컨트롤·plan 표현 확장 등 (PR #17)

## v0.23.1
v0.19.0 이후 누적된 로컬 개발분이 한 번에 발행된 릴리스(PR #6~#16).

### Added
- Figma composition plan: 검증 코어, Plan 탭 UI, 템플릿을 시작 plan으로 불러오기, slot 메타데이터·검증·슬롯 호스트 프레임 배치, variant 축 단위 정확 매칭, 배치 동기화 코어(실패 격리·재개·진행 보고)
- Figma drift 보고: slot host 존재, AI 지시문 drift 포함
- CLI: `plan --check|--fix|--code|--figma`, `instructions`(manifest에서 AI 지시문 생성), `tokens --audit|--cleanup|--contrast|--rename|--export-figma`, `bundle`(gzip 크기·예산), `release --check|--migration`, `feedback --report`
- 판정 피드백 루프: 사람의 승인·반려 사유를 집계해 규칙 개선 후보를 제안하는 코어와 리포트
- 미사용 토큰 정리 리포트: manifest 바인딩과 소스 `var()` 참조를 교차 확인해 실제 미사용 후보를 분리
- 버전 마이그레이션 가이드 생성: CHANGELOG에서 breaking 후보와 업그레이드 체크리스트 추출
- 새 컴포넌트: DatePicker, DropdownMenu, Stepper, Rating, ToggleGroup, Combobox(등록 컴포넌트 총 42종), BottomNav, Sheet, Tabs 루트(value/onValueChange)
- 템플릿 6종: dashboard, mobile-list, mobile-detail-form, login, settings, list-detail. `init`이 템플릿과 AI 지시문 블록을 자동 설치
- 스튜디오: 템플릿·plan 검증 탭, 컴포넌트 미리보기 목록, 토큰 검색·필터, 토큰 저장 시 AI 지시문 자동 재생성
- 문서 사이트: 홈페이지 디자인 블록 7종 라이브 프리뷰, 컴포넌트 실물 갤러리, 디자이너·개발자·비디자이너 역할별 온보딩

### Fixed
- `add`가 첫 번째 컴포넌트만 설치하던 문제, 전이 의존성 누락(token-select/sidemenu)
- `add`가 이미 설치된 컴포넌트·의존성·블록 파일을 경고 없이 덮어써 사용자 수정이 사라지던 문제: 기존 파일은 보존하고, 덮어쓰기는 `add <name> --force`로 명시할 때만 수행
- Button ghost/outline variant 어휘 통일, `--radius` 별칭, 모든 테마(다크 포함) semantic 색상 전체 세트 출력
- 접근성: Tabs tablist/tabpanel·화살표 키, BottomNav 키보드 이동, Sheet 라벨·포커스 트랩·포커스 복원, Slider aria-label
- CLI help 누락(bundle·별칭·플래그) 보완, README 명령어 표 동기화, 낡은 package-lock 재생성
- 문서 사이트 다크 토글이 floating ThemeSwitcher의 라이트 인라인 변수에 덮이던 문제
- CI: 빌드 시 registry `updatedAt`만 바뀌어 manifest·AI 지시문이 stale해지던 문제(저장 멱등화 + 지시문 자동 갱신)
- 스튜디오 API 보안: `Origin: null`의 쓰기 엔드포인트 접근과 비-loopback Host(DNS 리바인딩) 차단

### Changed
- 채움 색상 대비 AA 적용: primary blue.500→blue.600, success emerald.500→emerald.700, danger rose.500→rose.600, warning amber.500→amber.700 (흰 글자 기준 전부 4.5:1 이상, hover는 한 단계 더 진하게). 코어 테마 프리셋과 컴포넌트 바인딩·폴백 색상도 동기화
- dist를 git에서 제거하고 빌드 산출물로 전환(postinstall 스크립트 배포 포함)
- Tailwind를 필수 전제에서 선택 사항으로 전환: `init --tailwind|--no-tailwind`(대화형 선택 포함), 선택을 manifest `styling.tailwind`에 기록하고 `add` 안내에 반영
- 전 컴포넌트의 Tailwind 유틸리티를 토큰 바인딩 atom CSS 클래스로 교체(유틸리티 1195개 → 0개, 가드 테스트로 강제). Tailwind를 쓰는 프로젝트에서는 기존처럼 유틸리티를 섞어 쓸 수 있음

## v0.19.0
- manifest 계약, Figma 멱등 동기화, Button 수직 슬라이스(tokenValueHash) 포함 릴리스
