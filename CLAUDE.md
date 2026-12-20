# 🏛️ AtomSystem Universal AI Coding Guidelines

> 이 프로젝트는 **AtomSystem (Universal Design Token & Agentic UI System)**을 공식 디자인 시스템으로 채택하고 있습니다.  
> 모든 AI 어시스턴트(Cursor, Claude, Copilot, Antigravity, Windsurf 등)는 새로운 UI를 구현하거나 기존 코드를 리팩토링할 때 아래 원칙을 **절대적으로 준수**해야 합니다.

---

## 🚀 1. 핵심 아키텍처: 4단계 레고 조립 파이프라인

```
[1. W3C DTCG Tokens] ──> [2. UI Components] ──> [3. Content Blocks] ──> [4. UX Patterns / Templates]
 (CSS 변수: 색상/간격)     (Button, Card, Badge)   (RealtimeChart, Chat)     (Dashboard, Checkout)
```

1. **Tokens (`atom.design.md`, `tokens/token.json`)**:
   - 모든 색상, 간격, 보더, 폰트 크기는 반드시 CSS 변수(`var(--text-primary)`, `var(--bg-primary)`, `var(--border-subtle)` 등)를 사용합니다.
   - **하드코딩 절대 금지**: `text-blue-500`, `bg-[#123456]`, `p-[13px]`, `border-gray-200` 등 임의의 인라인 값 사용을 엄격히 금지합니다.
2. **Components (`atom.components.md`, `components/ui/`)**:
   - 화면을 구성하는 공식 원자입니다 (`Button`, `Card`, `Badge`, `Input`, `NativeSelect`, `Table`, `Tabs`, `Switch`, `Modal`, `Checkbox`, `Navbar`, `Sidebar` 등).
   - **원시 태그 사용 전면 금지**: 날림 원시 태그(`<button>`, `<input>`, `<select>`, `<textarea>`, `<table>`, `<div class="rounded-lg ...">`)를 작성하지 않고, 검증된 `components/ui/` 컴포넌트를 import하여 조립합니다.
3. **Blocks (`atom.blocks.md`, `components/blocks/`)**:
   - 컴포넌트들을 조립하여 완성한 독립 기능형 콘텐츠 블록입니다 (`realtime-chart`, `interactive-chat`, `pricing-table`, `card-list`, `file-explorer` 등).
   - 블록에 필요한 새 컴포넌트가 없다면, 컴포넌트를 먼저 `components/ui/`에 신설하고 블록을 조립합니다 (**Component-First 원칙**).
4. **UX Patterns & Templates (`atom.uxPattern.md`)**:
   - 완성된 블록과 레이아웃을 조립하여 완성형 사용자 경험(대시보드, 폼 유효성, 결제 플로우 등)을 구축합니다.

---

## 🔒 2. 정의된 컴포넌트 강제 규칙 (Zero Raw HTML Elements Guarantee)

| 금지되는 원시 태그 | 공식 대체 컴포넌트 (`@/components/ui`) |
|---|---|
| `<button>`, `<button type="...">` | `<Button variant="..." size="...">` |
| `<input type="text/password/search">` | `<Input ... />` |
| `<select>`, `<option>` | `<NativeSelect>` 또는 `<Select options={...}>` |
| `<textarea>` | `<Textarea ... />` |
| `<table>`, `<thead>`, `<tbody>`, `<tr>`, `<th>`, `<td>` | `<Table>`, `<TableHeader>`, `<TableBody>`, `<TableRow>`, `<TableHead>`, `<TableCell>` |
| `<input type="checkbox">` | `<Checkbox label="..." />` |
| 토글형 div | `<Switch checked={...} onCheckedChange={...} />` |
| 배지형 span | `<Badge variant="...">` |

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
| 기본 곡률 | `6px` | `6px` | `var(--radius)` 또는 `rounded-(--radius)` |
| 작은 곡률 | `4px` | `4px` | `var(--radius-sm)` 또는 `rounded-(--radius-sm)` |

---

## 💡 4. AI 작업 시 필수 체크리스트
- [ ] Tailwind 임의의 컬러(`blue-500`, `gray-100`)나 HEX를 하드코딩하지 않고 시맨틱 토큰 변수를 사용했는가?
- [ ] 버튼, 인풋, 테이블, 셀렉트 등 UI를 날림 원시 태그 대신 `components/ui/`에서 import하여 조립했는가?
- [ ] `npm run lint:components` 실행 결과 0건의 위반으로 통과했는가?
- [ ] 복잡한 화면을 만들 때 `atom.blocks.md` 및 `atom.uxPattern.md`의 검증된 패턴을 따랐는가?

<!-- BEGIN atomsystem:generated (do not edit; run: npx atomsystem instructions --write) -->

## AtomSystem registry (generated from atom.manifest.json)

- Manifest contentHash: `7aeef9b3ad6b29115c7f4e1834441b2003c41b93baafe904960eaf9416af1b76` · schema v1 · studio port 4000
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
