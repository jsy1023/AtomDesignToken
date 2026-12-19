# 미사용 토큰 정리 리포트

`atomsystem tokens --cleanup`으로 생성. manifest 바인딩만이 아니라
소스(css/base, components, app, lib, src)의 `var(--atom-*)` 참조까지
교차 확인한 결과다. 자동 삭제는 하지 않는다.

- 전체: 156개
- 바인딩 사용: 95개
- 소스 참조 (바인딩 없음): 16개
- 팔레트 기반 단계 (테마 파생용 유지): 31개
- 진짜 미사용 (검토 대상): 14개

## 진짜 미사용 토큰

### breakpoint (2)

- `--atom-breakpoint-2xl`
- `--atom-breakpoint-xl`

### container (1)

- `--atom-container-full`

### duration (2)

- `--atom-duration-moderate`
- `--atom-duration-slow`

### ease (4)

- `--atom-ease-bounce`
- `--atom-ease-enter`
- `--atom-ease-exit`
- `--atom-ease-standard`

### font (5)

- `--atom-font-body-2`
- `--atom-font-display`
- `--atom-font-title-1`
- `--atom-font-title-2`
- `--atom-font-title-3`

삭제하려면: SSOT(tokens/tokens.json)에서 제거 후 manifest 재생성,
`tokens --rename` 영향 분석으로 참조 0을 먼저 확인할 것.

## 소스에서만 참조되는 토큰 (바인딩 추가 후보)

- `--atom-breakpoint-lg` — css/base/surfaces.css
- `--atom-breakpoint-md` — css/base/layout.css, css/base/surfaces.css
- `--atom-breakpoint-sm` — css/base/surfaces.css
- `--atom-color-secondary-subtle` — lib/services/studioEngine.ts, lib/services/themeEngine.ts
- `--atom-font-body-1` — lib/data/components.ts, lib/i18n/componentTranslations.ts, src/tokenCompiler.ts
- `--atom-font-weight-regular` — css/base/surfaces.css
- `--atom-layout-gap` — lib/data/componentTokens.ts
- `--atom-palette-amber-700` — lib/data/studioData.ts
- `--atom-shadow-lg` — css/base/surfaces.css, lib/data/componentTokens.ts
- `--atom-shadow-md` — lib/data/componentTokens.ts
- `--atom-shadow-xl` — css/base/surfaces.css, lib/data/componentTokens.ts
- `--atom-space-10` — css/base/surfaces.css
- `--atom-typography-2xl` — css/base/surfaces.css, lib/data/componentTokens.ts
- `--atom-typography-3xl` — css/base/surfaces.css
- `--atom-typography-4xl` — lib/data/componentTokens.ts
- `--atom-typography-xl` — css/base/surfaces.css, lib/data/componentTokens.ts
