# 미사용 토큰 정리 리포트

`atomsystem tokens --cleanup`으로 생성. manifest 바인딩만이 아니라
소스(css/base, components, app, lib, src)의 `var(--atom-*)` 참조까지
교차 확인한 결과다. 자동 삭제는 하지 않는다.

- 전체: 147개
- 바인딩 사용: 59개
- 소스 참조 (바인딩 없음): 39개
- 팔레트 기반 단계 (테마 파생용 유지): 31개
- 진짜 미사용 (검토 대상): 18개

## 진짜 미사용 토큰

### bg (1)

- `--atom-bg-muted`

### breakpoint (5)

- `--atom-breakpoint-2xl`
- `--atom-breakpoint-lg`
- `--atom-breakpoint-md`
- `--atom-breakpoint-sm`
- `--atom-breakpoint-xl`

### container (1)

- `--atom-container-full`

### font (4)

- `--atom-font-title-1`
- `--atom-font-title-2`
- `--atom-font-title-3`
- `--atom-font-weight-regular`

### space (3)

- `--atom-space-1-5`
- `--atom-space-10`
- `--atom-space-3-5`

### typography (4)

- `--atom-typography-2xl`
- `--atom-typography-3xl`
- `--atom-typography-4xl`
- `--atom-typography-xl`

삭제하려면: SSOT(tokens/tokens.json)에서 제거 후 manifest 재생성,
`tokens --rename` 영향 분석으로 참조 0을 먼저 확인할 것.

## 소스에서만 참조되는 토큰 (바인딩 추가 후보)

- `--atom-bg-primary` — components/docs/ComponentInteractiveStage.tsx, components/ui/BottomNav.tsx, css/base/buttons.css 외 5곳
- `--atom-bg-surface` — css/base/buttons.css, css/base/forms.css, css/base/surfaces.css 외 2곳
- `--atom-border-strong` — css/base/buttons.css, css/base/forms.css, css/base/surfaces.css 외 2곳
- `--atom-border-subtle` — app/[locale]/page.tsx, components/ui/BottomNav.tsx, css/base/buttons.css 외 4곳
- `--atom-color-secondary-subtle` — lib/services/studioEngine.ts, lib/services/themeEngine.ts
- `--atom-container-2xl` — css/base/layout.css
- `--atom-container-lg` — css/base/layout.css
- `--atom-container-md` — components/ui/BottomNav.tsx, css/base/layout.css, css/base/surfaces.css 외 1곳
- `--atom-container-sm` — css/base/layout.css, lib/data/componentTokens.ts
- `--atom-container-xl` — css/base/layout.css, lib/data/componentTokens.ts
- `--atom-font-body-1` — lib/data/componentTokens.ts, lib/data/components.ts, lib/i18n/componentTranslations.ts
- `--atom-font-body-2` — lib/data/componentTokens.ts
- `--atom-font-display` — lib/data/componentTokens.ts
- `--atom-font-mono` — css/base/surfaces.css, lib/services/studioEngine.ts, src/tokenCompiler.ts
- `--atom-font-sans` — components/studio/workspace/PaletteManagerWorkspace.tsx, css/base/surfaces.css, lib/services/studioEngine.ts 외 1곳
- `--atom-font-weight-bold` — css/base/surfaces.css
- `--atom-font-weight-medium` — css/base/forms.css, css/base/surfaces.css
- `--atom-font-weight-semibold` — css/base/forms.css, css/base/surfaces.css
- `--atom-layout-gap` — lib/data/componentTokens.ts
- `--atom-layout-gutter` — components/ui/Container.tsx, css/base/layout.css, lib/data/componentTokens.ts
- `--atom-layout-gutter-lg` — components/ui/Container.tsx, css/base/layout.css, lib/data/componentTokens.ts
- `--atom-palette-amber-500` — lib/data/studioData.ts
- `--atom-radius-2xl` — css/base/surfaces.css
- `--atom-radius-xs` — css/base/surfaces.css
- `--atom-shadow-lg` — css/base/surfaces.css, lib/data/componentTokens.ts
- `--atom-shadow-md` — lib/data/componentTokens.ts
- `--atom-shadow-sm` — css/base/forms.css, css/base/surfaces.css, lib/data/componentTokens.ts
- `--atom-shadow-xl` — css/base/surfaces.css, lib/data/componentTokens.ts
- `--atom-space-12` — css/base/surfaces.css
- `--atom-space-16` — css/base/surfaces.css
- `--atom-text-inverse` — css/base/forms.css, css/base/surfaces.css
- `--atom-text-muted` — css/base/forms.css, css/base/surfaces.css, lib/data/components.ts 외 1곳
- `--atom-text-on-primary` — css/base/buttons.css, css/base/forms.css, css/base/surfaces.css 외 1곳
- `--atom-text-primary` — app/[locale]/page.tsx, components/ui/BottomNav.tsx, css/base/buttons.css 외 6곳
- `--atom-text-secondary` — app/[locale]/page.tsx, components/ui/BottomNav.tsx, css/base/buttons.css 외 6곳
- `--atom-typography-base` — css/base/surfaces.css
- `--atom-typography-lg` — css/base/surfaces.css
- `--atom-typography-sm` — css/base/surfaces.css
- `--atom-typography-xs` — css/base/forms.css, css/base/surfaces.css
