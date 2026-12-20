# 🏛️ AtomSystem Universal AI Coding Guidelines

> 이 프로젝트는 **AtomSystem (Universal Design Token & Agentic UI System)**을 공식 디자인 시스템으로 채택하고 있습니다.  
> 모든 AI 어시스턴트(Cursor, Claude, Copilot, Antigravity, Windsurf 등)는 새로운 UI를 구현하거나 기존 코드를 리팩토링할 때 아래 원칙을 **절대적으로 준수**해야 합니다.

---

## 🚀 1. 핵심 아키텍처: 4단계 레고 조립 파이프라인

```
[1. W3C DTCG Tokens] ──> [2. UI Components] ──> [3. Content Blocks] ──> [4. UX Patterns / Templates]
 (CSS 변수: 색상/간격)     (Button, Card, Badge)   (RealtimeChart, Chat)     (Dashboard, Checkout)
```

1. **Tokens (`atom.design.md`, `tokens/tokens.json`)**:
   - 모든 색상, 간격, 보더, 폰트 크기는 반드시 CSS 변수(`var(--text-primary)`, `var(--bg-primary)`, `var(--border-subtle)` 등)를 사용합니다.
   - **하드코딩 절대 금지**: `text-blue-500`, `bg-[#123456]`, `p-[13px]`, `border-gray-200` 등 임의의 인라인 값 사용을 엄격히 금지합니다.
2. **Components (`atom.components.md`, `components/ui/`)**:
   - 화면을 구성하는 공식 원자입니다 (`Button`, `Card`, `Badge`, `Input`, `NativeSelect`, `Table`, `Tabs`, `Switch`, `Modal`, `Checkbox`, `Navbar`, `Sidebar` 등).
   - **원시 태그 사용 전면 금지**: 날림 원시 태그(`<button>`, `<input>`, `<select>`, `<textarea>`, `<table>`, `<div class="rounded-lg ...">`)를 작성하는 것을 엄격히 금지하며, 반드시 검증된 `components/ui/` 컴포넌트를 import하여 조립합니다.
3. **Blocks (`atom.blocks.md`, `components/blocks/`)**:
   - 컴포넌트들을 조립하여 완성한 독립 기능형 콘텐츠 블록입니다 (`realtime-chart`, `interactive-chat`, `pricing-table`, `card-list`, `file-explorer` 등).
   - 블록에 필요한 새 컴포넌트가 없다면, 컴포넌트를 먼저 `components/ui/`에 신설하고 블록을 조립합니다 (**Component-First 원칙**).
4. **UX Patterns & Templates (`atom.uxPattern.md`)**:
   - 완성된 블록과 레이아웃을 조립하여 완성형 사용자 경험(대시보드, 폼 유효성, 결제 플로우 등)을 구축합니다.

---

## 🧬 2. 모든 컴포넌트 불변 3대 아키텍처: [Type · Variable · Status]

모든 컴포넌트(Button, Badge, Card, Input, Modal, Tabs, Table 등)는 예외 없이 아래 **3대 계층 구조**를 엄격히 준수해야 하며, 사용자가 "컴포넌트화를 해달라"고 요청했을 때 AI는 반드시 이 과정을 거쳐야 합니다:

```
[Type (새로운 디자인 외형)] ➔ [Variable (디자인 세부 옵션/변경)] ➔ [Status (상호작용 인터랙션)]
```

### 1) Type (새로운 디자인의 컴포넌트 외형)
- **정의**: 형태와 조형, 뼈대 자체가 다른 **새로운 디자인 양식**입니다.
- **예시**:
  - `Button`: `Solid`(솔리드 채움형), `Outline`(외곽선형), `Ghost`(고스트 투명형), `Soft`(연한 배경형), `Pill`(라운드형), `Elevated`(그림자 입체형)
  - `Card`: `Outlined`(기본 테두리형), `Elevated`(그림자형), `Flat`(평면형), `Accent-Border`(강조 라인형)
  - `Badge`: `Solid`(채움형), `Subtle`(연한 배경형), `Outline`(테두리형), `Dot`(점 인디케이터형)
  - `Input`: `Outlined`(테두리형), `Filled`(배경형), `Underlined`(밑줄형)

### 2) Variable (기존 디자인의 세부 옵션 / 변경)
- **정의**: 특정 Type 디자인 내부에서 선택할 수 있는 **세부 설정 및 옵션 변형**입니다.
- **포함 요소**:
  - **`system` (시맨틱 색상 연동)**: 디자인 테마의 시스템 토큰을 가져와 적용 (`primary`, `destructive`/위험, `warning`/경고, `success`/성공, `info`/안내, `neutral`/중립)
  - **`slots / layout` (구조적 변경)**: 왼쪽 아이콘(`icon-left`), 오른쪽 아이콘(`icon-right`), 아이콘 단독(`icon-only`), 아바타 포함, 서브라벨 포함 여부 등
  - **`size / metrics` (규격)**: `sm`, `md`, `lg` 등 패딩 및 크기 변경

### 3) Status (사용자 인터랙션 / 상호작용)
- **정의**: 사용자 동작(Action) 및 시스템 상태에 따른 **실시간 시각 피드백**입니다.
- **상태 목록**: `default`(기본), `hover`(마우스 오버), `active`(클릭/누름), `focus`(키보드 포커스 링), `disabled`(비활성 차단), `loading`(비동기 진행)

### 🤖 AI 컴포넌트화 강제 프로토콜 (Mandatory Componentization Rule)
사용자가 임의의 UI를 "컴포넌트화해줘"라고 요청하면 AI는 절대 임의의 단일 코드를 만들지 않고 다음 **4단계 절차**를 거쳐야 합니다:
1. **[1단계: Type 선언]**: 컴포넌트의 핵심 디자인 외형 양식(Solid, Outline, Ghost 등)을 정의합니다.
2. **[2단계: Variable 옵션화]**:
   - 색상은 반드시 `system` 옵션(Primary, Destructive, Warning, Success 등)으로 테마 토큰과 바인딩합니다.
   - 왼쪽/오른쪽 아이콘 슬롯, 크기(`size`) 등 옵션을 `Variable` 속성으로 구현합니다.
3. **[3단계: Status 바인딩]**: `default`, `hover`, `active`, `focus`, `disabled` 등 상호작용 상태별 토큰을 연결합니다.
4. **[4단계: @/components/ui 등록]**: 원자 단위로 캡슐화하고 표준 인터페이스를 export합니다.

---

## 🔒 2. 정의된 컴포넌트 강제 규칙 (Zero Raw HTML Elements Guarantee)

AI 어시스턴트는 화면을 구축할 때 **임의의 원시 HTML 인터랙티브 태그 작성을 엄격히 금지**하며, 반드시 아래 대응표에 따라 `@/components/ui`의 공식 컴포넌트를 사용해야 합니다:

| 금지되는 원시 태그/패턴 | 공식 대체 컴포넌트 (`@/components/ui`) | 올바른 사용 예시 |
|---|---|---|
| `<button>`, `<button type="...">` | `<Button variant="..." size="...">` | `<Button variant="primary">확인</Button>` |
| `<input type="text/password/search">` | `<Input ... />` | `<Input placeholder="검색어 입력" />` |
| `<select>`, `<option>` | `<NativeSelect>` 또는 `<Select options={...}>` | `<NativeSelect value={val} onChange={...}><option ...></NativeSelect>` |
| `<textarea>` | `<Textarea ... />` | `<Textarea rows={4} label="내용" />` |
| `<table>`, `<thead>`, `<tbody>`, `<tr>`, `<th>`, `<td>` | `<Table>`, `<TableHeader>`, `<TableBody>`, `<TableRow>`, `<TableHead>`, `<TableCell>` | `<Table><TableHeader><TableRow><TableHead>...</TableHead></TableRow></TableHeader>...</Table>` |
| `<input type="checkbox">` | `<Checkbox label="..." />` | `<Checkbox checked={agree} onChange={...} label="약관 동의" />` |
| 토글형 `<div class="w-12 h-6 ...">` | `<Switch checked={...} onCheckedChange={...} />` | `<Switch checked={isActive} onCheckedChange={setIsActive} />` |
| 배지형 `<span class="rounded px-2 ...">` | `<Badge variant="...">` | `<Badge variant="success">Active</Badge>` |
| 모달형 `<div class="fixed inset-0 ...">` | `<Modal isOpen={...} onClose={...}>` | `<Modal isOpen={open} onClose={() => setOpen(false)} title="...">` |
| 탭형 `<div class="flex gap-2">` 버튼 묶음 | `<Tabs>`, `<TabsList>`, `<TabsTrigger>`, `<TabsContent>` | `<Tabs defaultValue="tab1"><TabsList><TabsTrigger value="tab1">탭1</TabsTrigger></TabsList></Tabs>` |
| 상단/사이드 네비게이션 날림 마크업 | `<Navbar>`, `<Sidebar>` | `<Navbar><NavbarBrand>Logo</NavbarBrand>...</Navbar>` |

> [!CAUTION]
> **Component-First 원칙**: 필요한 UI 컴포넌트가 `@/components/ui`에 존재하지 않을 경우, 절대로 화면 페이지 내에 인라인으로 날림 태그를 구현하지 마십시오. 먼저 `components/ui/`에 원자 컴포넌트를 신설하고 `components/ui/index.ts`에 export한 뒤 페이지에서 import하여 사용하십시오.

### 🤖 AI 컴포넌트 표준 제출 & 스튜디오 자동 반영 프로토콜 (SSOT Registry)
통합 토큰·컴포넌트 문서(`tokens/tokens.json`)가 프로젝트 전체 컴포넌트·토큰의 단일 기준(SSOT)입니다. 새로운 컴포넌트를 요청받으면 아래 표준 양식과 CLI/API를 통해 스튜디오 및 프로젝트 전체에 자동 반영하십시오:
1. **양식 확인**: `npx atomsystem schema` (표준 JSON 스펙) 또는 `npx atomsystem schema --prompt` 실행
2. **제출 및 자동 생성**:
   - CLI 제출: `npx atomsystem submit <component>.atom.json`
   - 또는 로컬 스튜디오 API 제출: `npx atomsystem studio` 실행 후 `POST http://localhost:4000/api/studio/components` (혹은 스튜디오 좌측 상단 `+ AI 제출` 모달 사용)
   - 자동으로 `components/ui/<PascalName>.tsx`, `components/ui/index.ts`, `tokens/tokens.json`, `css/atom-ui.css`가 일괄 갱신되어 로컬 스튜디오와 `/components/<id>` 문서에 즉시 동기화됩니다.
3. **기존/수동 컴포넌트 동기화**: `npx atomsystem sync` (또는 `npx atomsystem studio` 실행)로 `components/ui/` 디렉토리를 스캔하여 레지스트리와 CSS를 최신화합니다.

---

## 🎨 3. 표준 시맨틱 CSS 변수 규격

| 용도 | 라이트 모드 | 다크 모드 | CSS 변수 표기 |
|---|---|---|---|
| 기본 배경 | `#ffffff` | `#0a0a0a` | `var(--bg-primary)` 또는 `bg-(--bg-primary)` |
| 보조 표면 | `#f9f9fb` | `#141414` | `var(--bg-secondary)` 또는 `bg-(--bg-secondary)` |
| 본문 텍스트 | `#111111` | `#ededed` | `var(--text-primary)` 또는 `text-(--text-primary)` |
| 보조 텍스트 | `#666666` | `#a0a0a0` | `var(--text-secondary)` 또는 `text-(--text-secondary)` |
| 옅은 보더 | `#eaeaea` | `#222222` | `var(--border-subtle)` 또는 `border-(--border-subtle)` |
| 강조 보더 | `#d4d4d8` | `#333333` | `var(--border-strong)` 또는 `border-(--border-strong)` |
| 브랜드/액션 | `#1b64da` | `#1b64da` | `var(--accent-primary)` 또는 `text-(--accent-primary)` |
| 성공 상태 | `#047857` | `#047857` | `var(--atom-color-success)` 또는 `text-(--atom-color-success)` |
| 경고 상태 | `#b45309` | `#b45309` | `var(--atom-color-warning)` 또는 `text-(--atom-color-warning)` |
| 위험/삭제 | `#e11d48` | `#e11d48` | `var(--atom-color-destructive)` 또는 `text-(--atom-color-destructive)` |
| 기본 곡률 | `6px` | `6px` | `var(--radius)` 또는 `rounded-(--radius)` |
| 작은 곡률 | `4px` | `4px` | `var(--radius-sm)` 또는 `rounded-(--radius-sm)` |

---

## 🛠️ 4. 하드코딩 자동 탐지 및 컴포넌트 검증 명령어
사용자가 `"refactor"`, `"하드코딩 정리해줘"`, 또는 코드 품질 점검을 요청하면 AI는 즉시 아래 검증 파이프라인을 실행합니다:
1. **컴포넌트 준수 검증**: `npm run lint:components` 실행 (원시 `<button>`, `<input>`, `<table>` 등 유입 시 즉시 빌드 실패)
2. **토큰 하드코딩 치환**:
   - HEX/RGB 컬러 (`#3182f6`, `#ffffff`) ➔ `var(--accent-primary)`, `var(--bg-primary)` 치환
   - Tailwind 임의 컬러 (`text-blue-500`, `bg-gray-100`) ➔ `text-(--text-primary)`, `bg-(--bg-secondary)` 치환
   - 임의 인라인 픽셀 간격 (`p-[13px]`, `gap-[15px]`) ➔ `p-(--space-3)`, `gap-(--space-4)` 치환
3. **타입스크립트 검증**: `npx tsc --noEmit` 실행하여 타입 무결성 확인

---

## 💡 5. AI 작업 시 필수 체크리스트
- [ ] `<button>`, `<input>`, `<select>`, `<textarea>`, `<table>` 등 원시 태그를 쓰지 않고 `@/components/ui`의 컴포넌트만을 사용했는가?
- [ ] 필요한 새 컴포넌트가 있을 때 `components/ui/`에 먼저 신설(Component-First)하고 import했는가?
- [ ] Tailwind 임의의 컬러(`blue-500`, `gray-100`)나 HEX를 하드코딩하지 않고 시맨틱 토큰 변수를 사용했는가?
- [ ] 복잡한 화면을 만들 때 `atom.blocks.md` 및 `atom.uxPattern.md`의 검증된 패턴을 따랐는가?
- [ ] 작업 완료 후 `npm run lint:components`와 `npx tsc --noEmit`를 실행하여 0 에러를 확인했는가?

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
