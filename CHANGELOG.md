# Changelog

## Unreleased (로컬 개발분, 미발행)

다음 릴리스 후보: **v0.20.0** (minor — 기능 추가 중심, breaking change 없음).
아래는 v0.19.0 이후 로컬 커밋 기준 초안이며, 발행은 별도 승인 후 진행한다.

### Added
- Figma composition plan: 검증 코어, Plan 탭 UI, 템플릿을 시작 plan으로 불러오기, slot 메타데이터·검증·슬롯 호스트 프레임 배치, variant 축 단위 정확 매칭, 배치 동기화 코어(실패 격리·재개·진행 보고)
- Figma drift 보고: slot host 존재, AI 지시문 drift 포함
- CLI: `plan --check|--code|--figma`, `instructions`(manifest에서 AI 지시문 생성), `tokens --audit`, `tokens --contrast`, `bundle`(gzip 크기·예산)
- 모바일 템플릿 예제(mobile-list, mobile-detail-form), BottomNav 컴포넌트, Sheet 신설, Tabs 루트(value/onValueChange)
- 스튜디오: 템플릿·plan 검증 탭, 컴포넌트 미리보기 목록, 토큰 저장 시 AI 지시문 자동 재생성
- `init`이 모바일 템플릿과 AI 지시문 블록을 자동 설치

### Fixed
- `add`가 첫 번째 컴포넌트만 설치하던 문제, 전이 의존성 누락(token-select/sidemenu)
- Button ghost/outline variant 어휘 통일, `--radius` 별칭, 모든 테마(다크 포함) semantic 색상 전체 세트 출력
- 접근성: Tabs tablist/tabpanel·화살표 키, Sheet 라벨·포커스 트랩, Slider aria-label
- CLI help 누락(bundle·별칭·플래그) 보완, README 명령어 표 동기화

### Changed
- dist를 git에서 제거하고 빌드 산출물로 전환(postinstall 스크립트 배포 포함)
- Tailwind 전제를 README와 init 출력에 명시

## v0.19.0
- manifest 계약, Figma 멱등 동기화, Button 수직 슬라이스(tokenValueHash) 포함 릴리스
