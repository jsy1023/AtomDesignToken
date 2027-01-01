# 미사용 토큰 정리 리포트

`atomsystem tokens --cleanup`으로 생성. manifest 바인딩만이 아니라
소스(css/base, components, app, pages, styles, lib, src)와 배포 번들 css/atom-ui.css의 `var(--atom-*)` 참조까지
교차 확인한 결과다. 자동 삭제는 하지 않는다.

- 전체: 180개
- 바인딩 사용: 126개
- 소스 참조 (바인딩 없음): 28개
- 팔레트·스케일 기반 단계 (테마 파생·소비자 직접 사용용 유지): 26개
- 진짜 미사용 (검토 대상): 0개

## 진짜 미사용 토큰

없음.

## 소스에서만 참조되는 토큰 (바인딩 추가 후보)

- `--atom-breakpoint-lg` — css/base/surfaces.css
- `--atom-breakpoint-md` — css/base/layout.css, css/base/surfaces.css
- `--atom-breakpoint-sm` — css/base/surfaces.css
- `--atom-color-secondary-subtle` — css/atom-ui.css, lib/services/studioEngine.ts, lib/services/themeEngine.ts
- `--atom-font-body-1` — components/docs/ComponentInteractiveStage.tsx, lib/data/components.ts, lib/i18n/componentTranslations.ts 외 1곳
- `--atom-font-body-2` — components/docs/ComponentInteractiveStage.tsx, lib/data/components.ts
- `--atom-font-display` — components/docs/ComponentInteractiveStage.tsx, lib/data/components.ts
- `--atom-font-title-1` — components/docs/ComponentInteractiveStage.tsx, lib/data/components.ts
- `--atom-font-title-2` — components/docs/ComponentInteractiveStage.tsx, lib/data/components.ts
- `--atom-font-title-3` — components/docs/ComponentInteractiveStage.tsx, lib/data/components.ts
- `--atom-palette-amber-400` — css/atom-ui.css
- `--atom-palette-amber-800` — css/atom-ui.css
- `--atom-palette-black` — css/atom-ui.css, css/base/surfaces.css
- `--atom-palette-blue-700` — css/atom-ui.css
- `--atom-palette-blue-900` — css/atom-ui.css
- `--atom-palette-emerald-400` — css/atom-ui.css
- `--atom-palette-emerald-800` — css/atom-ui.css
- `--atom-palette-purple-600` — css/atom-ui.css
- `--atom-palette-purple-700` — css/atom-ui.css
- `--atom-palette-rose-400` — css/atom-ui.css
- `--atom-palette-rose-700` — css/atom-ui.css
- `--atom-shadow-lg` — css/atom-ui.css, css/base/surfaces.css, lib/data/componentTokens.ts
- `--atom-shadow-md` — lib/data/componentTokens.ts
- `--atom-shadow-xl` — css/atom-ui.css, css/base/surfaces.css, lib/data/componentTokens.ts
- `--atom-space-10` — css/atom-ui.css, css/base/surfaces.css, src/tokenCompiler.ts
- `--atom-typography-2xl` — css/atom-ui.css, css/base/surfaces.css, lib/data/componentTokens.ts
- `--atom-typography-3xl` — css/atom-ui.css, css/base/surfaces.css
- `--atom-typography-4xl` — css/atom-ui.css, lib/data/componentTokens.ts
