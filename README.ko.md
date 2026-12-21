# 🏛️ AtomSystem (`atomsystem`)

> **"하드코딩 없는 순수 토큰 생태계: 사람이든 AI든 레고처럼 조립하고, 말로 완성하는 프론트엔드 표준"**  
> **Universal Design Token & Agent-Driven UI System (Zero-Hardcoding Guarantee)**

[English](README.md) | [한국어](README.ko.md) | [日本語](README.ja.md)

[![npm version](https://img.shields.io/npm/v/atomsystem.svg)](https://www.npmjs.com/package/atomsystem)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Zero Hardcoding](https://img.shields.io/badge/Hardcoding-0%25-emerald.svg)](#-2-하드코딩-자동-탐지-및-치환-refactor-엔진)
[![W3C DTCG](https://img.shields.io/badge/W3C_DTCG-Compliant-blue.svg)](https://design-tokens.github.io/community-group/format/)

---

## 💡 왜 AtomSystem인가?

기존 UI 개발과 AI 코딩 어시스턴트는 종종 **임의 색상(`#3182f6`)과 불규칙한 여백(`p-[13px]`), 생 HTML 태그**를 양산하여 디자인 시스템을 파편화시킵니다.

**AtomSystem은 토큰부터 템플릿까지 전체 계층의 일관성을 강제합니다:**
1. **단일 진실 공급원(SSOT)**: 모든 스타일은 W3C DTCG 표준 토큰(`tokens/tokens.json`)과 시맨틱 CSS 변수(`css/atom-ui.css`)로 관리됩니다.
2. **Zero-Hardcoding Guarantee**: `npx atomsystem refactor --fix`로 기존 코드의 임의 HEX/px/Tailwind 컬러를 시맨틱 토큰으로 일괄 변환합니다.
3. **AI Agent 원클릭 동기화**: Cursor, Claude Code, Antigravity 어디서든 `AGENTS.md`, `CLAUDE.md`, `.cursorrules`, `GEMINI.md`, `SKILL.md`와 `atom.uxPattern.md`가 자동 장착됩니다.
4. **코드 기반 로컬 스튜디오 & 프로젝트 Docs**: `.stories.tsx` 없이도 실제 프로젝트 컴포넌트(`.tsx`)를 라이브 렌더링하고, **Docs 탭**에서 토큰·컴포넌트·UX 규칙을 한눈에 확인합니다.

---

## 🏛️ 4단계 레고 조립 파이프라인

```
[1. W3C DTCG Tokens] ──> [2. UI Components] ──> [3. Content Blocks] ──> [4. UX Patterns]
  tokens/tokens.json        components/ui/         components/blocks/      atom.uxPattern.md
```

---

## ⚡ 빠른 시작 (Quick Start)

### 1. 프로젝트 초기화 & 가이드 온보딩
```bash
npx atomsystem init [--tailwind | --no-tailwind]
```
* AI 지침서(`AGENTS.md`, `CLAUDE.md`, `.cursorrules`, `.agents/skills/atomsystem/SKILL.md`), 4단계 규격서(`atom.*.md`), W3C 토큰 및 `css/atom-ui.css`를 자동 생성합니다.
* 브라우저에서 **4단계 온보딩 위저드**가 열려 **기존 프로젝트 스캔·토큰화 적용** 또는 **새 프로젝트 프리셋 구성**을 바로 완료할 수 있습니다. (`--no-browser`로 CLI 전용 실행 가능)

### 2. 하드코딩 자동 탐지 및 치환 (`refactor` 엔진)
```bash
# 하드코딩 패턴 스캔 및 리포트
npx atomsystem refactor

# 표준 시맨틱 토큰으로 일괄 치환
npx atomsystem refactor --fix

# 임의 HEX에 가장 가까운 시맨틱 토큰(CIE Lab Delta-E) 추천 +
# 원시 HTML 태그의 @/components/ui 마이그레이션 힌트 리포트
npx atomsystem refactor --suggest
```

### 3. 로컬 토큰 스튜디오 & 프로젝트 Docs
```bash
npx atomsystem studio
```
* **코드 기반 라이브 프리뷰**: 프로젝트 내 실제 `.tsx` 컴포넌트를 즉석 번들링하여 스튜디오에서 바로 확인합니다.
* **프로젝트 Docs 탭**: 내 프로젝트의 활성 테마, 시맨틱 토큰, 컴포넌트, UX 패턴 체크리스트를 한눈에 봅니다.

### 4. 컴포넌트 & 블록 추가
```bash
npx atomsystem list
npx atomsystem add button
npx atomsystem add modal
npx atomsystem add realtime-chart
```

---

## 🛠️ CLI 명령어 요약

| 명령어 | 설명 |
| :--- | :--- |
| `npx atomsystem init` | AI 지침서, 4단계 규격서, W3C 토큰, CSS 세팅 및 온보딩 위저드 실행 |
| `npx atomsystem refactor` | 소스코드 내 하드코딩 탐색 및 리포트 (`--fix`로 자동 치환; dry run은 `--fix`가 바꿀 전부를 미리 보여주며 임의 HEX를 CIE Lab Delta-E 최근접 시맨틱 토큰으로 추천 — `--fix`는 가까운 매치만 치환 — 하고 원시 `<button>`/`<input>`/`<select>`/`<textarea>`/`<table>`에 `@/components/ui` 마이그레이션 힌트 제공) |
| `npx atomsystem studio` | 로컬 웹 스튜디오 · 코드 기반 프리뷰 · 프로젝트 Docs 실행 (`http://localhost:4000`) |
| `npx atomsystem skill install` | Cursor, Claude Code, Antigravity용 Agent Skill 설치 |
| `npx atomsystem build:tokens` | `tokens/tokens.json`을 `css/atom-ui.css`로 컴파일 |
| `npx atomsystem add <name> [--force]` | 검증된 컴포넌트 또는 기능형 블록 소스 추가 (기존 파일은 `--force` 없이는 보존) |
| `npx atomsystem recipe [id] [--apply] [--json]` | 목적별 시작 레시피 (login, admin-list, settings, dashboard, mobile-list, mobile-detail, ai-chat, onboarding-wizard, pricing, search-results, landing-saas, landing-devtool, landing-editorial); `--apply`는 필요한 컴포넌트와 템플릿을 설치하고 기존 파일은 `--force` 없이는 보존 |
| `npx atomsystem list` | 사용 가능한 컴포넌트 및 블록 전체 목록 출력 |
| `npx atomsystem manifest` | `atom.manifest.json` 계약 생성 (`--check`: 스튜디오↔프로젝트 drift와 `templates/*.template.json` 참조 검증) |
| `npx atomsystem mcp` | AI 에이전트용 내장 MCP 서버(stdio JSON-RPC, 의존성 없음): 실시간 SSOT 툴 — 프로젝트 상태·컴포넌트·토큰·레시피·plan 검증/수정/코드생성·감사 — 실행형 툴 `apply_theme`/`install_components`/`run_doctor`(전부 `dryRun` 지원, 쓰기는 프로젝트 루트 안으로 제한), 판정 피드백 툴 `record_judgment`/`get_feedback_report`(프로젝트 로컬 `.atomsystem/judgments.json` 로그), 워크플로 프롬프트 `build_screen_from_recipe`/`build_homepage`(노슬롭 랜딩 플레이북)/`audit_and_fix_hardcoding`/`switch_project_theme`(`prompts/list`, `prompts/get`), manifest/tokens/guidelines 리소스. `--print-config`는 `.mcp.json` 스니펫 출력, `--write-config`는 생성/병합, `init --mcp`는 초기화 때 함께 연결 |
| `npx atomsystem doctor [--fix] [--json]` | 설치된 프로젝트 자가 진단: 토큰/CSS 존재·전역 CSS 링크, tsconfig `@/*` alias, manifest·AI 지침 drift, `.mcp.json` 연결, 설치 컴포넌트 의존성, WCAG AA 대비. 기본은 읽기 전용, `--fix`는 기계적 문제만 고치고(대비·깨진 설정은 건드리지 않음) 다시 점검 |
| `npx atomsystem ci init [--force] [--budget=<gzipKB>]` | `.github/workflows/atomsystem-guard.yml`을 생성해 PR에서도 로컬과 같은 게이트(`check`, `refactor --check`, `tokens --contrast`, `bundle --budget=30`)를 실행. 내용이 다른 기존 워크플로는 `--force` 없이는 유지 |
| `npx atomsystem check` | CI 게이트: manifest·AI 지침 동기화 검증 (`check slop [dir...] [--json]`은 Anti-AI-Slop 감사 — 그라데이션·글로우·장식 그림자·호버 리프트·카드 중첩·클리셰 카피, 슬롭 오류 exit 1·경고는 통과) |
| `npx atomsystem plan --check <file>` | composition plan을 manifest로 검증 + Anti-AI-Slop 감사(카드 중첩·3열 카드 도배·배지 스팸·클리셰 카피, 랜딩/홈페이지 plan은 h1 1개+footer 필수·`--homepage`로 강제, 슬롭 오류 exit 1·경고는 통과) (`--code` React JSX·시맨틱 HTML·Vue SFC 생성 `--format=react|html|vue`, `--figma` 조립 dry-run, `--fix` 안전 매핑 자동 수정) |
| `npx atomsystem tokens --audit` | 사용/미사용 토큰 보고 (`--contrast` WCAG 감사, `--rename=<기존>=<새>` dry-run 영향) |
| `npx atomsystem bundle` | 컴포넌트 원본/gzip 크기 보고 (`--budget=<gzipKB>` 초과 시 실패) |
| `npx atomsystem instructions` | manifest에서 AI 지시문 블록 생성 (`--write`, `--check`) |

---

## 🔭 둘러보기

- [테마](https://system.atomground.com/ko/themes) (`/themes`) — 라이트/다크 필터가 있는 브랜드 테마 82종, `npx atomsystem theme --set=<id>`로 적용
- [레시피](https://system.atomground.com/ko/recipes) (`/recipes`) — 목적별 시작 레시피 13종과 실시간 plan 플레이그라운드(React / HTML / Vue 출력)
- [컴포넌트](https://system.atomground.com/ko/components) — 등록 컴포넌트 52종 전체 라이브 프리뷰
- [로컬 스튜디오 가이드](https://system.atomground.com/ko/studio) — Figma ↔ Studio ↔ Code ↔ MCP 게이트웨이 흐름과 `doctor` 체크리스트

기여자: `npm run build:figma`가 Figma 플러그인(`packages/figma-plugin`)을 타입체크·번들하며, CI가 모든 PR에서 실행합니다.

---

## 📄 라이선스
MIT License © 2026 [AtomGround](https://system.atomground.com)
