# 🏛️ AtomDesignToken AI 개발 가이드 (GEMINI.md)

이 문서는 AI Agent가 본 프로젝트(AtomDesignToken)의 코드를 작성, 리팩토링, 기능 확장할 때 반드시 준수해야 하는 **객체지향 개발(OOP) 및 설계 지침**입니다.

---

## 1. 핵심 설계 철학: 객체지향 프로그래밍 (OOP) & SOLID 원칙

모든 개발 및 코드 변경 시, 임시방편적인 절차적 하드코딩을 엄격히 금지하며 아래 객체지향 원칙을 필수적으로 적용합니다.

### 1) 단일 책임 원칙 (SRP: Single Responsibility Principle)
- **하나의 클래스/함수/컴포넌트는 오직 하나의 책임(관심사)**만을 가져야 합니다.
- **UI 컴포넌트**: 화면 렌더링과 사용자 인터랙션 피드백에만 집중합니다. (비즈니스 규칙, 원천 데이터 정의, 복잡한 파싱 로직을 컴포넌트 내부에 직접 인라인으로 작성하지 않습니다.)
- **데이터 모듈 (`lib/data/`)**: 도메인 엔티티 정의, 데이터 검증, 단일 진실 공급원(SSOT) 역할에만 전념합니다.
- **도메인 서비스 / 유틸리티 (`lib/services/`, `lib/utils/`)**: 순수 가공, 포맷팅, 프롬프트 생성 등의 비즈니스 로직을 전담합니다.

### 2) 캡슐화 & 단일 진실 공급원 (SSOT: Single Source of Truth)
- 데이터 모델과 상태는 전용 도메인 계층에 캡슐화하여 은닉하고, 외부에 공개된 인터페이스/게터를 통해서만 접근합니다.
- **중복 하드코딩 엄격 금지**: 특정 페이지(`page.tsx`) 내에서 데이터(토큰 목록, UX 패턴 목록, 컴포넌트 목록 등)를 자체적으로 선언하여 파편화하지 않습니다. 모든 도메인 데이터는 반드시 공유 계층(`lib/data/...`)에서 import하여 사용합니다.

### 3) 개방-폐쇄 원칙 (OCP: Open-Closed Principle)
- 기존 코드를 수정하지 않고도 새로운 기능(새로운 디자인 토큰, 신규 UX 패턴, 신규 컴포넌트)을 확장할 수 있어야 합니다.
- 데이터 레이어에 새 항목이 추가되었을 때, 갤러리/카탈로그/스튜디오 위저드가 별도의 하드코딩된 switch/case 문 변경 없이 자동으로 동기화되도록 다형성 및 매핑 구조를 유지합니다.

### 4) 인터페이스 분리 및 의존성 역전 (ISP & DIP)
- 컴포넌트나 모듈은 자신이 사용하지 않는 거대한 인터페이스에 의존하지 않고, 명확하게 분리된 인터페이스(`TokenItem`, `PatternItem`, `GalleryComponent` 등)에 의존합니다.
- UI 계층은 구체적인 구현 세부사항이 아닌 추상화된 모델 인터페이스와 계약(Contract)에 의존합니다.

---

## 2. 프로젝트 실천 지침 (Implementation Guidelines)

### A. 4대 전문 에이전트 협업 체계 (Design System Task Force)
본 프로젝트는 **`토큰 → 컴포넌트 → 블록 → 템플릿` 레고 조립 파이프라인**을 따르며, 아래 4대 역할이 엄격히 분리되어 동작합니다:
1. **토큰 감시자 (`token-guardian`)**: W3C DTCG 표준 토큰 체계 무결성 감시 및 하드코딩 유입 차단.
2. **컴포넌트 생성자 (`component-architect`)**: `components/ui/`에 순수 원자/분자 단위 고접근성 컴포넌트 개발.
3. **블록/UX 디자이너 (`block-designer`)**: 검증된 컴포넌트들을 조립하여 완성형 블록 및 템플릿(UX 패턴) 구축. (컴포넌트 우선 원칙 준수)
4. **문서/총괄 큐레이터 (`docs-curator`)**: 레고 조립 파이프라인 문서화, 카탈로그 동기화 및 E2E/타입 검증.

### B. 레이어드 아키텍처 준수
```
app/ (View Layer)
  └── UI 렌더링, 라우팅, 사용자 이벤트 핸들링 전담
lib/
  ├── data/ (SSOT Data Layer)
  │     └── tokens.ts, components.ts, patterns.ts (도메인 데이터 및 모델 규격)
  ├── services/ (Domain Logic & Services)
  │     └── 프롬프트 생성기, 토큰 컴파일러 등 비즈니스 로직
  └── utils/ (Shared Utilities)
        └── 클립보드 복사, 포맷팅 등 재사용 순수 함수
components/ (Presentation Layer)
  └── 고도로 캡슐화되고 재사용 가능한 UI 아톰/몰레큘 컴포넌트
```

### C. 거대 컴포넌트(God Component) 금지
- 500줄 이상의 거대한 모놀리식 컴포넌트 작성을 지양합니다.
- 화면이 복잡해질 경우 역할별로 서브 컴포넌트(헤더, 사이드바, 프리뷰어, 코드 패널 등)로 분할하고 조합(Composition) 패턴을 활용합니다.

### D. 테스팅 표준: Playwright 기반 E2E 및 인터랙션 검증
- 본 프로젝트의 모든 UI 화면 및 핵심 비즈니스 로직 연동(페이지 렌더링, 파일 업로드, 트리 조작, 검색 및 모달 인터랙션 등) 검증은 **Playwright(`@playwright/test`)**를 공식 도구로 채택하여 진행합니다.
- 테스트 작성 시 하드코딩된 대기(`waitForTimeout`)를 지양하고, 웹 표준 로케이터(`getByRole`, `getByPlaceholder`, `getByText`)와 웹 안정성 대기(Web-First Assertions: `expect(locator).toBeVisible()`)를 준수합니다.

### E. 'refactor' 하드코딩 자동 탐지 및 토큰 치환 프로토콜 (Zero-Hardcoding Guarantee)
사용자가 `"refactor"`, `"하드코딩 정리해줘"`, 또는 이와 유사한 요청을 하거나 소스코드를 점검할 때, AI는 예외 없이 아래 절차로 모든 하드코딩 안티패턴을 탐색하여 시맨틱 토큰 변수로 치환해야 합니다:
1. **하드코딩 탐색 대상 안티패턴**:
   - 임의 HEX/RGB 색상 (`#3182f6`, `#ffffff` 등)
   - Tailwind 기본 컬러 유입 (`text-blue-500`, `bg-gray-100`, `border-neutral-200` 등)
   - 임의 픽셀(px) 인라인 간격 (`p-[13px]`, `gap-[11px]` 등)
   - 임의 곡률/그림자 (`rounded-[7px]` 등)
2. **시맨틱 토큰 매핑 사전**:
   - 배경/서피스: `bg-(--bg-primary)`, `bg-(--bg-secondary)`, `bg-(--bg-tertiary)`
   - 텍스트/라벨: `text-(--text-primary)`, `text-(--text-secondary)`, `text-(--text-muted)`
   - 액션/브랜드: `bg-(--accent-primary)`, `text-(--accent-primary)`, `border-(--accent-primary)`
   - 보더/구분선: `border-(--border-subtle)`, `border-(--border-strong)`
   - 곡률: `rounded-(--radius-sm)`, `rounded-(--radius)`, `rounded-(--radius-lg)`

### F. 정의된 컴포넌트 강제 규칙 (Zero-Raw-HTML-Tags Guarantee)
- 애플리케이션의 모든 뷰 계층(`app/`, `components/`)에서는 원시 태그(`<button>`, `<input>`, `<select>`, `<textarea>`, `<table>`)의 직접 작성을 엄격히 금지합니다.
- 반드시 `@/components/ui`에서 내보내는 검증된 27개 컴포넌트를 import하여 사용합니다:
  - `<button>` ➔ `<Button variant="..." size="...">`
  - `<input>` ➔ `<Input ... />`
  - `<select>` ➔ `<NativeSelect ... />` 또는 `<Select options={...} />`
  - `<textarea>` ➔ `<Textarea ... />`
  - `<table>` ➔ `<Table>`, `<TableHeader>`, `<TableBody>`, `<TableRow>`, `<TableHead>`, `<TableCell>`
  - `<input type="checkbox">` ➔ `<Checkbox label="..." />`
  - 토글 div ➔ `<Switch checked={...} onCheckedChange={...} />`
- **자동 검증 명령어**: `npm run lint:components` (CI/CD 및 리팩토링 검증 시 원시 태그 발견 즉시 실패 처리)

### G. 컴포넌트화 불변 3대 아키텍처: [Type · Variable · Status]
모든 컴포넌트(Button, Badge, Card, Input, Modal, Tabs, Table 등) 및 사용자 요청에 따른 "컴포넌트화" 수행 시 반드시 아래 3단계를 거칩니다:
1. **Type (새로운 디자인의 컴포넌트 외형)**:
   - 본질적인 형태와 조형, 뼈대가 다른 새로운 디자인 양식을 정의합니다.
   - 예: Button의 `Solid`, `Outline`, `Ghost`, `Soft`, `Pill` / Card의 `Outlined`, `Elevated`, `Flat`, `Accent-Border` 등.
2. **Variable (기존 디자인의 세부 옵션 / 변경)**:
   - 특정 Type 디자인 내에서 변경되는 세부 속성 및 레이아웃 옵션입니다.
   - **`system`**: 디자인 테마의 시스템 토큰 연동 (Primary, Destructive/위험, Warning/경고, Success/성공, Info/안내, Neutral/중립)
   - **`slots / layout`**: 아이콘 포함 여부(`icon-left`, `icon-right`, `icon-only`, `none`), 아바타, 뱃지 등 서브 요소 결합
   - **`size / metrics`**: `sm`, `md`, `lg` 등 패딩 및 규격 옵션
3. **Status (사용자 인터랙션 / 상호작용)**:
   - 사용자 행동 및 시스템 상태에 따른 인터랙션 피드백을 바인딩합니다.
   - `default`, `hover`, `active`, `focus`, `disabled`, `loading`

---

## 3. 작업 전/후 AI 점검 체크리스트
- [ ] 컴포넌트를 설계하거나 컴포넌트화 요청을 처리할 때 [Type ➔ Variable ➔ Status] 3단계를 엄격히 준수했는가?
- [ ] 색상 변경을 독립된 컴포넌트로 파편화하지 않고 `system` Variable(시맨틱 테마 토큰)로 처리했는가?
- [ ] 새 데이터를 추가할 때 개별 페이지에 하드코딩하지 않고 `lib/data/`의 공통 도메인 모델에 추가했는가?
- [ ] 컴포넌트가 렌더링 외의 과도한 데이터 가공 책임을 지고 있지 않은가?
- [ ] 임의의 HEX/RGB나 `text-blue-500` 등의 하드코딩이 0건이며 시맨틱 토큰 변수(`var(--...)`)를 사용했는가?
- [ ] `<button>`, `<input>`, `<select>`, `<table>` 등 원시 태그를 쓰지 않고 `@/components/ui` 컴포넌트만을 사용했는가?
- [ ] `npm run lint:components` 명령을 실행하여 원시 태그 0건을 통과했는가?
- [ ] `npx tsc --noEmit` 명령으로 타입 무결성을 확인했는가?

<!-- BEGIN atomsystem:generated (do not edit; run: npx atomsystem instructions --write) -->

## AtomSystem registry (generated from atom.manifest.json)

- Manifest contentHash: `fb1b3954fde4dd543adbbe3a4bbb5dedcd9e6de71438753345eaca0403fef62a` · schema v1 · studio port 4000
- SSOT tokens: `tokens/tokens.json` · components: `components/ui` · templates: `templates`
- Only use the registered components, props, variants, types, statuses, slots and token ids below. Do not invent components or hardcode raw colors/spacing/sizes.
- Design requests are composition plans: validate with `npx atomsystem plan --check <plan.json>` before assembling (Figma or code). Raw values (hex, px, arbitrary classes, `style`) are rejected; use `*Token` fields with token ids.
- If this block is stale, regenerate it: `npx atomsystem manifest && npx atomsystem instructions --write` (CI: `npx atomsystem instructions --check`).

### Design rules (mandatory, verifiable)

1. Build screens ONLY from the registered atomsystem components below. Never re-implement a component surface (card, button, input, select, badge, tabs, modal, toast, progress, switch, checkbox, …) with custom CSS classes or raw HTML. Custom CSS is allowed for layout spacing/positioning only (flex/grid/gap/margin/padding with token values), never for a surface's background, border, radius, shadow, or typography.
2. Never hardcode or copy token values (hex, px, font sizes). Reference tokens only as `var(--atom-*)` variables from the generated CSS, or as token ids in plans. Copying a token's current value into your own stylesheet is hardcoding, even if the value matches today.
3. Get components through the consumer path before designing: `npx atomsystem init`, then `npx atomsystem recipe <purpose> --apply` and/or `npx atomsystem add <component>`, and import the installed source from the components directory. Do not write look-alike components from memory.
4. If a needed component is not registered below, say so explicitly and stop or ask. Never fake it with custom CSS and never claim an unregistered imitation is an atomsystem component.
5. Claiming "built with atomsystem" requires evidence: a mapping table of screen element → registered component id → rendered DOM `atom-*` class → installed source file path. Without that mapping, do not make the claim.
6. Apply page background and surface colors from tokens on the outermost wrapper element itself (not only on `body`/`html`, which hosts may override), and verify the background is visibly distinct from card surfaces.
7. Before reporting a screen complete, actually render it and inspect the result (screenshot and/or rendered DOM class list): confirm styles applied, background color visible, components present with their `atom-*` classes, and interactions working. If you did not render it, say "not rendered/verified" — never report unverified work as complete.

### Registered components (43)

| id | name | installed | props | variants | types | statuses | slots |
|---|---|---|---|---|---|---|---|
| `accordion` | Accordion (아코디언 접기) | yes | items, mode, openIds, emptyText, loading, loadingText, locale, id, aria-describedby, aria-labelledby, lang, dir, hidden, inert, variant, variable, componentType, type, size, status, children, className | default | default-type, outlined-type | — | — |
| `alert` | Alert (알림 콜아웃) | yes | title, description, live, locale, id, aria-describedby, aria-labelledby, lang, dir, hidden, inert, variant, variable, componentType, type, size, status, children, className | info, success, warning, destructive, neutral | soft, outlined, solid, accent-border | default, hover, active, focus, disabled, loading | default |
| `avatar` | Avatar (프로필 아바타) | yes | src, alt, fallback, presence, locale, href, target, rel, download, disabled, id, aria-describedby, aria-labelledby, lang, dir, hidden, inert, variant, variable, componentType, type, size, status, children, className | circle, rounded-square | outlined-type | — | — |
| `badge` | Badge (배지) | yes | href, target, rel, download, disabled, removable, removeLabel, locale, id, aria-describedby, aria-labelledby, lang, dir, hidden, inert, variant, variable, componentType, type, size, status, children, className | active, success, warning, destructive, sharp-neutral, primary, neutral | solid | default, hover, active, focus, disabled, loading | — |
| `bottom-nav` | BottomNav (모바일 하단 내비게이션) | yes | items, active, aria-label, locale, id, aria-describedby, aria-labelledby, lang, dir, hidden, inert, variant, variable, componentType, type, size, status, children, className | pills, segmented, default, tabs | default-type, outlined-type | — | — |
| `breadcrumb` | Breadcrumb (경로 탐색) | yes | items, aria-label, locale, separator, id, aria-describedby, aria-labelledby, lang, dir, hidden, inert, variant, variable, componentType, type, size, status, children, className | default | default-type, outlined-type | — | — |
| `button` | Button (버튼) | yes | buttonType, form, name, value, disabled, loading, isIconOnly, href, target, rel, download, id, aria-describedby, aria-labelledby, lang, dir, hidden, inert, variant, variable, componentType, type, size, status, children, className | primary, secondary, destructive, warning, success, info | solid, outline, ghost, soft, link, floating-action | default, hover, active, focus, disabled, loading | — |
| `calendar` | Calendar (달력) | yes | selected, min, max, disabledDates, name, form, required, clearable, error, helperText, aria-label, locale, id, aria-describedby, aria-labelledby, lang, dir, hidden, inert, variant, variable, componentType, type, size, status, children, className | default | default-type, outlined-type | — | — |
| `card` | Card (카드) | yes | interactive, href, target, rel, download, disabled, id, aria-describedby, aria-labelledby, lang, dir, hidden, inert, variant, variable, componentType, type, size, status, children, className | elevated, surface-muted, accent-brand | outlined, elevated, flat, accent-border | — | default |
| `chart` | Chart (차트) | yes | data, chartType, height, loading, loadingText, emptyText, aria-label, locale, showGrid, showPoints, showLabels, showTooltip, disabled, strokeColor, fillColor, gridColor, id, aria-describedby, aria-labelledby, lang, dir, hidden, inert, variant, variable, componentType, type, size, status, children, className | primary, area-volume, success, danger, bar-metric, secondary, warning | default-type, outlined-type | — | — |
| `checkbox` | Checkbox (체크박스) | yes | defaultChecked, label, description, name, form, required, disabled, readOnly, autoFocus, indeterminate, helperText, error, id, aria-describedby, aria-labelledby, lang, dir, hidden, inert, variant, variable, componentType, type, size, status, children, className | default, rounded | default-type, outlined-type | — | — |
| `combobox` | Combobox (콤보박스) | yes | defaultValue, label, aria-label, name, form, placeholder, loading, loadingText, emptyText, required, disabled, readOnly, autoFocus, autoComplete, clearable, options, helperText, error, locale, id, aria-describedby, aria-labelledby, lang, dir, hidden, inert, variant, variable, componentType, type, size, status, children, className | default | default-type, outlined-type | — | — |
| `command-palette` | CommandPalette (명령 팔레트) | yes | items, placeholder, emptyText, loading, loadingText, closeOnBackdrop, closeOnEscape, locale, id, aria-describedby, aria-labelledby, lang, dir, hidden, inert, variant, variable, componentType, type, size, status, children, className | default | default-type, outlined-type | — | — |
| `container` | Container (컨테이너) | yes | as, gutters, center, id, aria-describedby, aria-labelledby, lang, dir, hidden, inert, variant, variable, componentType, type, size, status, children, className | standard, surface, compact | boxed, fluid, bordered, centered | — | default |
| `date-picker` | DatePicker (날짜 선택) | yes | defaultValue, label, aria-label, name, form, required, disabled, readOnly, autoFocus, autoComplete, min, max, clearable, helperText, error, locale, id, aria-describedby, aria-labelledby, lang, dir, hidden, inert, variant, variable, componentType, type, size, status, children, className | default | default-type, outlined-type | — | — |
| `dropdown-menu` | DropdownMenu (드롭다운 메뉴) | yes | trigger, items, emptyText, loading, loadingText, locale, id, aria-describedby, aria-labelledby, lang, dir, hidden, inert, variant, variable, componentType, type, size, status, children, className | default | default-type, outlined-type | — | — |
| `input` | Input (입력 필드) | yes | defaultValue, label, placeholder, name, form, autoComplete, inputType, required, disabled, readOnly, autoFocus, minLength, maxLength, pattern, inputMode, enterKeyHint, spellCheck, autoCapitalize, autoCorrect, min, max, step, accept, multiple, clearable, passwordToggle, helperText, error, locale, id, aria-describedby, aria-labelledby, lang, dir, hidden, inert, variant, variable, componentType, type, size, status, children, className | standard, pill-search | outlined, filled, underlined | default, hover, active, focus, disabled, loading | — |
| `layout` | Layout & Stack (레이아웃 & 스택) | yes | as, id, aria-describedby, aria-labelledby, lang, dir, hidden, inert, variant, variable, componentType, type, size, status, children, className | balanced, dense, spacious | stack-vertical, stack-horizontal, grid-3col, app-shell | — | default |
| `modal` | Modal (모달 다이얼로그) | yes | title, trigger, aria-label, closeOnBackdrop, closeOnEscape, locale, id, aria-describedby, aria-labelledby, lang, dir, hidden, inert, variant, variable, componentType, type, size, status, children, className | standard | default-type | — | default |
| `nav` | Nav & NavItem (유니버설 탐색) | yes | orientation, fluid, aria-label, id, aria-describedby, aria-labelledby, lang, dir, hidden, inert, variant, variable, componentType, type, size, status, children, className | pills, segmented, default, tabs | default-type, outlined-type | — | default |
| `navbar` | Navbar (글로벌 네비게이션) | yes | sticky, bordered, aria-label, id, aria-describedby, aria-labelledby, lang, dir, hidden, inert, variant, variable, componentType, type, size, status, children, className | default, floating | default-type, outlined-type | — | default |
| `offcanvas` | Offcanvas (오프캔버스 / 서랍) | yes | title, trigger, aria-label, description, placement, showCloseButton, closeOnBackdrop, closeOnEscape, locale, id, aria-describedby, aria-labelledby, lang, dir, hidden, inert, variant, variable, componentType, type, size, status, children, className | right-drawer, left-nav, bottom-sheet, settings-panel | default-type, outlined-type | — | default |
| `pagination` | Pagination (페이지네이션) | yes | totalPages, currentPage, pageHrefTemplate, aria-label, locale, id, aria-describedby, aria-labelledby, lang, dir, hidden, inert, variant, variable, componentType, type, size, status, children, className | default, rounded | default-type, outlined-type | — | — |
| `progress` | Progress (진행 상태 바) | yes | value, max, indeterminate, showValue, aria-label, id, aria-describedby, aria-labelledby, lang, dir, hidden, inert, variant, variable, componentType, type, size, status, children, className | default, success, warning, primary | default-type, outlined-type | — | — |
| `radio` | Radio (라디오 버튼) | yes | defaultValue, name, form, aria-label, required, disabled, readOnly, autoFocus, options, helperText, error, id, aria-describedby, aria-labelledby, lang, dir, hidden, inert, variant, variable, componentType, type, size, status, children, className | default | default-type, outlined-type | — | — |
| `rating` | Rating (별점) | yes | defaultValue, label, name, form, max, required, disabled, readOnly, autoFocus, clearable, helperText, error, locale, id, aria-describedby, aria-labelledby, lang, dir, hidden, inert, variant, variable, componentType, type, size, status, children, className | default | default-type, outlined-type | — | — |
| `select` | Select (선택 상자) | yes | defaultValue, label, aria-label, name, form, placeholder, loading, loadingText, emptyText, required, disabled, readOnly, autoFocus, clearable, options, helperText, error, locale, id, aria-describedby, aria-labelledby, lang, dir, hidden, inert, variant, variable, componentType, type, size, status, children, className | default | default-type, outlined-type | — | — |
| `separator` | Separator (구분선) | yes | label, orientation, id, aria-describedby, aria-labelledby, lang, dir, hidden, inert, variant, variable, componentType, type, size, status, children, className | horizontal | default-type, outlined-type | — | — |
| `sheet` | Sheet (바텀시트 & 드로어) | yes | title, trigger, aria-label, closeOnBackdrop, closeOnEscape, locale, id, aria-describedby, aria-labelledby, lang, dir, hidden, inert, variant, variable, componentType, type, size, status, children, className | bottom-action, side-detail | bottom-sheet, side-drawer, floating-sheet | — | default |
| `sidebar` | Sidebar & SideMenu (사이드바 / 사이드메뉴) | yes | collapsed, width, collapsedWidth, aria-label, id, aria-describedby, aria-labelledby, lang, dir, hidden, inert, variant, variable, componentType, type, size, status, children, className | default, pills, bordered, floating | default-type, dark-side, dark-sidebar | — | default |
| `skeleton` | Skeleton (스켈레톤 로더) | yes | circle, width, height, id, aria-describedby, aria-labelledby, lang, dir, hidden, inert, variant, variable, componentType, type, size, status, children, className | default, circle | default-type, outlined-type | — | — |
| `slider` | Slider (범위 슬라이더) | yes | defaultValue, label, aria-label, name, form, disabled, readOnly, autoFocus, min, max, step, showValue, helperText, error, id, aria-describedby, aria-labelledby, lang, dir, hidden, inert, variant, variable, componentType, type, size, status, children, className | default | default-type, outlined-type | — | — |
| `stepper` | Stepper (단계 표시) | yes | items, current, aria-label, locale, id, aria-describedby, aria-labelledby, lang, dir, hidden, inert, variant, variable, componentType, type, size, status, children, className | default | default-type, outlined-type | — | — |
| `switch` | Switch (토글 스위치) | yes | defaultChecked, label, aria-label, name, form, required, disabled, readOnly, autoFocus, helperText, error, id, aria-describedby, aria-labelledby, lang, dir, hidden, inert, variant, variable, componentType, type, size, status, children, className | brand, emerald | default-type, outlined-type | — | — |
| `table` | Table (데이터 테이블) | yes | columns, rows, caption, regionLabel, emptyText, loading, loadingText, locale, striped, hoverable, id, aria-describedby, aria-labelledby, lang, dir, hidden, inert, variant, variable, componentType, type, size, status, children, className | standard | default-type | — | — |
| `tabs` | Tabs (탭 네비게이션) | yes | defaultValue, id, aria-describedby, aria-labelledby, lang, dir, hidden, inert, variant, variable, componentType, type, size, status, children, className | underlined, pills | default-type | — | default |
| `textarea` | Textarea (다중행 입력) | yes | defaultValue, label, placeholder, name, form, autoComplete, required, disabled, readOnly, autoFocus, clearable, rows, autoResize, maxRows, minLength, maxLength, inputMode, enterKeyHint, spellCheck, autoCapitalize, autoCorrect, helperText, error, locale, id, aria-describedby, aria-labelledby, lang, dir, hidden, inert, variant, variable, componentType, type, size, status, children, className | standard | default-type, outlined-type | — | — |
| `theme-switcher` | ThemeSwitcher (theme-switcher) | yes | defaultThemeId, label, showModeBadge, persistKey, locale, id, aria-describedby, aria-labelledby, lang, dir, hidden, inert, variant, variable, componentType, type, size, status, children, className | default, dropdown, pills, compact, floating | standard | default, hover, active, focus, disabled | — |
| `toast` | Toast (토스트 알림) | yes | title, description, live, duration, showCloseButton, locale, id, aria-describedby, aria-labelledby, lang, dir, hidden, inert, variant, variable, componentType, type, size, status, children, className | info, success, warning, danger, action-undo, action | default-type, outlined-type | default, hover, active, focus, disabled, loading | default |
| `toggle-group` | ToggleGroup (토글 그룹) | yes | defaultValue, label, name, form, required, disabled, readOnly, autoFocus, clearable, options, helperText, error, locale, id, aria-describedby, aria-labelledby, lang, dir, hidden, inert, variant, variable, componentType, type, size, status, children, className | default | default-type, outlined-type | — | — |
| `token-select` | TokenSelect (토큰 검색 드롭다운) | yes | defaultValue, label, aria-label, name, form, placeholder, loading, loadingText, emptyText, required, disabled, readOnly, autoFocus, clearable, helperText, error, locale, showColorSwatch, showVarId, showValueBadge, id, aria-describedby, aria-labelledby, lang, dir, hidden, inert, variant, variable, componentType, type, size, status, children, className | primary, subtle-surface | outlined, filled, subtle | — | — |
| `tooltip` | Tooltip (툴팁 말풍선) | yes | content, position, id, aria-describedby, aria-labelledby, lang, dir, hidden, inert, variant, variable, componentType, type, size, status, children, className | default, light | default-type, outlined-type | — | — |
| `tree` | Tree View (트리 뷰) | yes | data, selectedId, defaultExpandedIds, emptyText, loading, loadingText, locale, id, aria-describedby, aria-labelledby, lang, dir, hidden, inert, variant, variable, componentType, type, size, status, children, className | explorer, dark-sidebar | directory | — | — |

### Registered tokens (160)

- **bg** (3): `--atom-bg-muted`, `--atom-bg-primary`, `--atom-bg-surface`
- **border** (2): `--atom-border-strong`, `--atom-border-subtle`
- **breakpoint** (5): `--atom-breakpoint-2xl`, `--atom-breakpoint-lg`, `--atom-breakpoint-md`, `--atom-breakpoint-sm`, `--atom-breakpoint-xl`
- **color** (18): `--atom-color-danger`, `--atom-color-danger-hover`, `--atom-color-danger-subtle`, `--atom-color-info`, `--atom-color-info-hover`, `--atom-color-info-subtle`, `--atom-color-primary`, `--atom-color-primary-hover`, `--atom-color-primary-subtle`, `--atom-color-secondary`, `--atom-color-secondary-hover`, `--atom-color-secondary-subtle`, `--atom-color-success`, `--atom-color-success-hover`, `--atom-color-success-subtle`, `--atom-color-warning`, `--atom-color-warning-hover`, `--atom-color-warning-subtle`
- **container** (6): `--atom-container-2xl`, `--atom-container-full`, `--atom-container-lg`, `--atom-container-md`, `--atom-container-sm`, `--atom-container-xl`
- **duration** (5): `--atom-duration-fast`, `--atom-duration-instant`, `--atom-duration-moderate`, `--atom-duration-normal`, `--atom-duration-slow`
- **ease** (4): `--atom-ease-bounce`, `--atom-ease-enter`, `--atom-ease-exit`, `--atom-ease-standard`
- **font** (13): `--atom-font-body-1`, `--atom-font-body-2`, `--atom-font-display`, `--atom-font-mono`, `--atom-font-mono-scale`, `--atom-font-sans`, `--atom-font-title-1`, `--atom-font-title-2`, `--atom-font-title-3`, `--atom-font-weight-bold`, `--atom-font-weight-medium`, `--atom-font-weight-regular`, `--atom-font-weight-semibold`
- **layout** (3): `--atom-layout-gap`, `--atom-layout-gutter`, `--atom-layout-gutter-lg`
- **palette** (63): `--atom-palette-amber-100`, `--atom-palette-amber-200`, `--atom-palette-amber-300`, `--atom-palette-amber-400`, `--atom-palette-amber-50`, `--atom-palette-amber-500`, `--atom-palette-amber-600`, `--atom-palette-amber-700`, `--atom-palette-amber-800`, `--atom-palette-amber-900`, `--atom-palette-black`, `--atom-palette-blue-100`, `--atom-palette-blue-200`, `--atom-palette-blue-300`, `--atom-palette-blue-400`, `--atom-palette-blue-50`, `--atom-palette-blue-500`, `--atom-palette-blue-600`, `--atom-palette-blue-700`, `--atom-palette-blue-800`, `--atom-palette-blue-900`, `--atom-palette-emerald-100`, `--atom-palette-emerald-200`, `--atom-palette-emerald-300`, `--atom-palette-emerald-400`, `--atom-palette-emerald-50`, `--atom-palette-emerald-500`, `--atom-palette-emerald-600`, `--atom-palette-emerald-700`, `--atom-palette-emerald-800`, `--atom-palette-emerald-900`, `--atom-palette-gray-100`, `--atom-palette-gray-200`, `--atom-palette-gray-300`, `--atom-palette-gray-400`, `--atom-palette-gray-50`, `--atom-palette-gray-500`, `--atom-palette-gray-600`, `--atom-palette-gray-700`, `--atom-palette-gray-800`, `--atom-palette-gray-900`, `--atom-palette-gray-950`, `--atom-palette-purple-100`, `--atom-palette-purple-200`, `--atom-palette-purple-300`, `--atom-palette-purple-400`, `--atom-palette-purple-50`, `--atom-palette-purple-500`, `--atom-palette-purple-600`, `--atom-palette-purple-700`, `--atom-palette-purple-800`, `--atom-palette-purple-900`, `--atom-palette-rose-100`, `--atom-palette-rose-200`, `--atom-palette-rose-300`, `--atom-palette-rose-400`, `--atom-palette-rose-50`, `--atom-palette-rose-500`, `--atom-palette-rose-600`, `--atom-palette-rose-700`, `--atom-palette-rose-800`, `--atom-palette-rose-900`, `--atom-palette-white`
- **radius** (8): `--atom-radius-2xl`, `--atom-radius-full`, `--atom-radius-lg`, `--atom-radius-md`, `--atom-radius-none`, `--atom-radius-sm`, `--atom-radius-xl`, `--atom-radius-xs`
- **shadow** (4): `--atom-shadow-lg`, `--atom-shadow-md`, `--atom-shadow-sm`, `--atom-shadow-xl`
- **space** (13): `--atom-space-1`, `--atom-space-1-5`, `--atom-space-10`, `--atom-space-12`, `--atom-space-16`, `--atom-space-2`, `--atom-space-2-5`, `--atom-space-3`, `--atom-space-3-5`, `--atom-space-4`, `--atom-space-5`, `--atom-space-6`, `--atom-space-8`
- **text** (5): `--atom-text-inverse`, `--atom-text-muted`, `--atom-text-on-primary`, `--atom-text-primary`, `--atom-text-secondary`
- **typography** (8): `--atom-typography-2xl`, `--atom-typography-3xl`, `--atom-typography-4xl`, `--atom-typography-base`, `--atom-typography-lg`, `--atom-typography-sm`, `--atom-typography-xl`, `--atom-typography-xs`

### Registered templates (10)

- `ai-chat` (templates/ai-chat.template.json) — components: alert, avatar, badge, button, card, container, separator, textarea, toggle-group; tokens: --atom-color-primary, --atom-radius-md, --atom-space-3, --atom-space-4, --atom-space-6
- `dashboard` (templates/dashboard.template.json) — components: badge, button, card, container, input; tokens: --atom-color-primary, --atom-color-primary-subtle, --atom-radius-md, --atom-space-3, --atom-space-4, --atom-space-6
- `list-detail` (templates/list-detail.template.json) — components: avatar, badge, breadcrumb, button, card, container, input, pagination, progress, rating, separator, stepper, tabs; tokens: --atom-color-primary, --atom-radius-md, --atom-space-3, --atom-space-4, --atom-space-6
- `login` (templates/login.template.json) — components: badge, button, card, checkbox, container, input, separator; tokens: --atom-color-primary, --atom-radius-md, --atom-space-3, --atom-space-4, --atom-space-6
- `mobile-detail-form` (templates/mobile-detail-form.template.json) — components: bottom-nav, button, card, checkbox, container, input, select, sheet, switch, textarea; tokens: --atom-color-primary, --atom-radius-md, --atom-space-2, --atom-space-3, --atom-space-4
- `mobile-list` (templates/mobile-list.template.json) — components: avatar, badge, bottom-nav, button, card, container, progress, separator, tabs; tokens: --atom-color-primary, --atom-radius-md, --atom-space-2, --atom-space-3, --atom-space-4
- `onboarding-wizard` (templates/onboarding-wizard.template.json) — components: badge, button, card, checkbox, container, input, progress, select, separator, stepper; tokens: --atom-color-primary, --atom-radius-md, --atom-space-3, --atom-space-4, --atom-space-6
- `pricing` (templates/pricing.template.json) — components: alert, badge, breadcrumb, button, card, container, toggle-group; tokens: --atom-color-primary, --atom-radius-md, --atom-space-3, --atom-space-4, --atom-space-6
- `search-results` (templates/search-results.template.json) — components: alert, badge, button, card, container, input, pagination, select, tabs; tokens: --atom-space-3, --atom-space-4, --atom-space-6
- `settings` (templates/settings.template.json) — components: alert, avatar, breadcrumb, button, card, checkbox, container, input, select, switch, tabs, textarea; tokens: --atom-color-primary, --atom-radius-md, --atom-space-3, --atom-space-4, --atom-space-6

<!-- END atomsystem:generated -->
