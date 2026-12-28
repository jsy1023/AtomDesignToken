# Component Token Usage (컴포넌트별 토큰 사용)

<!-- Generated from atom.manifest.json tokenBindings + tokens/tokens.json resolved values by lib/services/componentTokenUsage.ts. Do not edit by hand. -->

Each row is one token bound by the component: its name, its resolved
SSOT value, and where it is used (`variant · property` binding sites
from the manifest). The same data is served by the local studio at
`GET /api/studio/component-tokens` and shown in the component detail.

Registered components: **52** · bindings: **558**

## `accordion` Accordion (아코디언 접기)

Source: `components/ui/Accordion.tsx` · tokens: **18** · bindings: **3**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-bg-secondary` | `#f8fafc` | — (tokenRefs only, no binding site) |
| `--atom-border-subtle` | `#e2e8f0` | — (tokenRefs only, no binding site) |
| `--atom-color-primary` | `#1b64da` | — (tokenRefs only, no binding site) |
| `--atom-duration-fast` | `150ms` | — (tokenRefs only, no binding site) |
| `--atom-ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-semibold` | `600` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-200` | `#e2e8f0` | `default · borderColor` |
| `--atom-palette-gray-600` | `#475569` | `default · contentColor` |
| `--atom-palette-gray-900` | `#0f172a` | `default · textColor` |
| `--atom-radius-lg` | `12px` | — (tokenRefs only, no binding site) |
| `--atom-space-2` | `8px` | — (tokenRefs only, no binding site) |
| `--atom-space-3` | `12px` | — (tokenRefs only, no binding site) |
| `--atom-space-4` | `16px` | — (tokenRefs only, no binding site) |
| `--atom-text-muted` | `#64748b` | — (tokenRefs only, no binding site) |
| `--atom-text-primary` | `#0f172a` | — (tokenRefs only, no binding site) |
| `--atom-text-secondary` | `#334155` | — (tokenRefs only, no binding site) |
| `--atom-typography-sm` | `14px` | — (tokenRefs only, no binding site) |
| `--atom-typography-xs` | `12px` | — (tokenRefs only, no binding site) |

## `alert` Alert (알림 콜아웃)

Source: `components/ui/Alert.tsx` · tokens: **43** · bindings: **30**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-bg-primary` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-bg-secondary` | `#f8fafc` | — (tokenRefs only, no binding site) |
| `--atom-border-subtle` | `#e2e8f0` | — (tokenRefs only, no binding site) |
| `--atom-color-danger` | `#e11d48` | `destructive · iconColor` |
| `--atom-color-danger-subtle` | `#fff1f2` | — (tokenRefs only, no binding site) |
| `--atom-color-info` | `#1b64da` | — (tokenRefs only, no binding site) |
| `--atom-color-info-subtle` | `#eff6ff` | — (tokenRefs only, no binding site) |
| `--atom-color-primary` | `#1b64da` | `info · iconColor` |
| `--atom-color-success` | `#047857` | `success · iconColor` |
| `--atom-color-success-subtle` | `#ecfdf5` | — (tokenRefs only, no binding site) |
| `--atom-color-warning` | `#b45309` | `warning · iconColor` |
| `--atom-color-warning-subtle` | `#fffbeb` | — (tokenRefs only, no binding site) |
| `--atom-duration-fast` | `150ms` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-bold` | `700` | — (tokenRefs only, no binding site) |
| `--atom-palette-amber-200` | `#fde68a` | `warning · borderColor` |
| `--atom-palette-amber-50` | `#fffbeb` | `warning · background` |
| `--atom-palette-blue-200` | `#bfdbfe` | `info · borderColor` |
| `--atom-palette-blue-50` | `#eff6ff` | `info · background` |
| `--atom-palette-emerald-200` | `#a7f3d0` | `success · borderColor` |
| `--atom-palette-emerald-50` | `#ecfdf5` | `success · background` |
| `--atom-palette-gray-200` | `#e2e8f0` | `neutral · borderColor` |
| `--atom-palette-gray-50` | `#f8fafc` | `neutral · background` |
| `--atom-palette-gray-900` | `#0f172a` | `destructive · textColor`, `info · textColor`, `neutral · textColor`, `success · textColor`, `warning · textColor` |
| `--atom-palette-rose-200` | `#fecdd3` | `destructive · borderColor` |
| `--atom-palette-rose-50` | `#fff1f2` | `destructive · background` |
| `--atom-radius-md` | `8px` | `destructive · borderRadius`, `info · borderRadius`, `neutral · borderRadius`, `success · borderRadius`, `warning · borderRadius` |
| `--atom-space-1` | `4px` | — (tokenRefs only, no binding site) |
| `--atom-space-1-5` | `6px` | — (tokenRefs only, no binding site) |
| `--atom-space-2-5` | `10px` | — (tokenRefs only, no binding site) |
| `--atom-space-3` | `12px` | — (tokenRefs only, no binding site) |
| `--atom-space-4` | `16px` | `destructive · padding`, `info · padding`, `neutral · padding`, `success · padding`, `warning · padding` |
| `--atom-text-danger-accent` | `#e11d48` | — (tokenRefs only, no binding site) |
| `--atom-text-info-accent` | `#1b64da` | — (tokenRefs only, no binding site) |
| `--atom-text-on-danger` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-text-on-info` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-text-on-success` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-text-on-warning` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-text-primary` | `#0f172a` | — (tokenRefs only, no binding site) |
| `--atom-text-secondary` | `#334155` | `neutral · iconColor` |
| `--atom-text-success-accent` | `#047857` | — (tokenRefs only, no binding site) |
| `--atom-text-warning-accent` | `#b45309` | — (tokenRefs only, no binding site) |
| `--atom-typography-sm` | `14px` | — (tokenRefs only, no binding site) |
| `--atom-typography-xs` | `12px` | — (tokenRefs only, no binding site) |

## `avatar` Avatar (프로필 아바타)

Source: `components/ui/Avatar.tsx` · tokens: **17** · bindings: **6**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-bg-secondary` | `#f8fafc` | — (tokenRefs only, no binding site) |
| `--atom-bg-surface` | `#f8fafc` | — (tokenRefs only, no binding site) |
| `--atom-color-danger` | `#e11d48` | — (tokenRefs only, no binding site) |
| `--atom-color-primary` | `#1b64da` | — (tokenRefs only, no binding site) |
| `--atom-color-success` | `#047857` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-bold` | `700` | — (tokenRefs only, no binding site) |
| `--atom-palette-blue-50` | `#eff6ff` | `circle · background` |
| `--atom-palette-blue-600` | `#1b64da` | `circle · textColor` |
| `--atom-palette-purple-50` | `#faf5ff` | `rounded-square · background` |
| `--atom-palette-purple-500` | `#8b5cf6` | `rounded-square · textColor` |
| `--atom-radius-full` | `9999px` | `circle · borderRadius` |
| `--atom-radius-lg` | `12px` | `rounded-square · borderRadius` |
| `--atom-text-muted` | `#64748b` | — (tokenRefs only, no binding site) |
| `--atom-text-primary` | `#0f172a` | — (tokenRefs only, no binding site) |
| `--atom-typography-sm` | `14px` | — (tokenRefs only, no binding site) |
| `--atom-typography-xl` | `20px` | — (tokenRefs only, no binding site) |
| `--atom-typography-xs` | `12px` | — (tokenRefs only, no binding site) |

## `badge` Badge (배지)

Source: `components/ui/Badge.tsx` · tokens: **30** · bindings: **42**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-bg-primary` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-bg-secondary` | `#f8fafc` | — (tokenRefs only, no binding site) |
| `--atom-border-subtle` | `#e2e8f0` | — (tokenRefs only, no binding site) |
| `--atom-color-danger` | `#e11d48` | `destructive · borderColor`, `destructive · textColor` |
| `--atom-color-danger-subtle` | `#fff1f2` | `destructive · background` |
| `--atom-color-primary` | `#1b64da` | `active · textColor`, `primary · textColor` |
| `--atom-color-primary-subtle` | `#eff6ff` | `active · borderColor`, `primary · background`, `primary · borderColor` |
| `--atom-color-secondary` | `#e2e8f0` | `active · background` |
| `--atom-color-success` | `#047857` | `success · borderColor`, `success · textColor` |
| `--atom-color-success-subtle` | `#ecfdf5` | `success · background` |
| `--atom-color-warning` | `#b45309` | `warning · borderColor`, `warning · textColor` |
| `--atom-color-warning-subtle` | `#fffbeb` | `warning · background` |
| `--atom-font-weight-semibold` | `600` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-100` | `#f1f5f9` | `neutral · background`, `sharp-neutral · background` |
| `--atom-palette-gray-200` | `#e2e8f0` | `neutral · borderColor`, `sharp-neutral · borderColor` |
| `--atom-palette-gray-700` | `#334155` | `neutral · textColor`, `sharp-neutral · textColor` |
| `--atom-radius-full` | `9999px` | `active · borderRadius`, `destructive · borderRadius`, `neutral · borderRadius`, `primary · borderRadius`, `success · borderRadius`, `warning · borderRadius` |
| `--atom-radius-sm` | `4px` | `sharp-neutral · borderRadius` |
| `--atom-space-1` | `4px` | `active · paddingY`, `destructive · paddingY`, `neutral · paddingY`, `primary · paddingY`, `sharp-neutral · paddingY`, `success · paddingY`, `warning · paddingY` |
| `--atom-space-2` | `8px` | `active · paddingX`, `destructive · paddingX`, `neutral · paddingX`, `primary · paddingX`, `sharp-neutral · paddingX`, `success · paddingX`, `warning · paddingX` |
| `--atom-text-danger-accent` | `#e11d48` | — (tokenRefs only, no binding site) |
| `--atom-text-on-danger` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-text-on-primary` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-text-on-success` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-text-on-warning` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-text-primary` | `#0f172a` | — (tokenRefs only, no binding site) |
| `--atom-text-primary-accent` | `#1b64da` | — (tokenRefs only, no binding site) |
| `--atom-text-secondary` | `#334155` | — (tokenRefs only, no binding site) |
| `--atom-text-success-accent` | `#047857` | — (tokenRefs only, no binding site) |
| `--atom-text-warning-accent` | `#b45309` | — (tokenRefs only, no binding site) |

## `bottom-nav` BottomNav (모바일 하단 내비게이션)

Source: `components/ui/BottomNav.tsx` · tokens: **24** · bindings: **24**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-bg-primary` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-border-subtle` | `#e2e8f0` | — (tokenRefs only, no binding site) |
| `--atom-color-danger` | `#e11d48` | — (tokenRefs only, no binding site) |
| `--atom-color-primary` | `#1b64da` | `pills · activeBackground`, `segmented · activeBackground`, `tabs · activeText` |
| `--atom-container-md` | `768px` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-regular` | `400` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-semibold` | `600` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-200` | `#e2e8f0` | `default · activeBackground` |
| `--atom-palette-gray-600` | `#475569` | `default · textColor`, `pills · textColor`, `segmented · textColor`, `tabs · textColor` |
| `--atom-palette-gray-900` | `#0f172a` | `default · activeText` |
| `--atom-palette-white` | `#ffffff` | `pills · activeText`, `segmented · activeText`, `tabs · activeBackground` |
| `--atom-radius-full` | `9999px` | `pills · borderRadius` |
| `--atom-radius-none` | `0px` | `tabs · borderRadius` |
| `--atom-radius-sm` | `4px` | `default · borderRadius`, `segmented · borderRadius` |
| `--atom-space-1` | `4px` | `default · paddingY`, `pills · paddingY`, `segmented · paddingY` |
| `--atom-space-16` | `64px` | — (tokenRefs only, no binding site) |
| `--atom-space-2` | `8px` | `tabs · paddingY` |
| `--atom-space-3` | `12px` | `default · paddingX`, `pills · paddingX`, `segmented · paddingX` |
| `--atom-space-4` | `16px` | `tabs · paddingX` |
| `--atom-text-on-danger` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-text-primary` | `#0f172a` | — (tokenRefs only, no binding site) |
| `--atom-text-secondary` | `#334155` | — (tokenRefs only, no binding site) |
| `--atom-typography-sm` | `14px` | — (tokenRefs only, no binding site) |
| `--atom-typography-xs` | `12px` | — (tokenRefs only, no binding site) |

## `breadcrumb` Breadcrumb (경로 탐색)

Source: `components/ui/Breadcrumb.tsx` · tokens: **11** · bindings: **3**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-color-primary` | `#1b64da` | — (tokenRefs only, no binding site) |
| `--atom-duration-fast` | `150ms` | — (tokenRefs only, no binding site) |
| `--atom-ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-semibold` | `600` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-400` | `#94a3b8` | `default · separatorColor` |
| `--atom-palette-gray-500` | `#64748b` | `default · textColor` |
| `--atom-palette-gray-900` | `#0f172a` | `default · activeColor` |
| `--atom-space-2` | `8px` | — (tokenRefs only, no binding site) |
| `--atom-text-muted` | `#64748b` | — (tokenRefs only, no binding site) |
| `--atom-text-primary` | `#0f172a` | — (tokenRefs only, no binding site) |
| `--atom-text-secondary` | `#334155` | — (tokenRefs only, no binding site) |

## `button` Button (버튼)

Source: `components/ui/Button.tsx` · tokens: **47** · bindings: **42**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-bg-primary` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-bg-secondary` | `#f8fafc` | — (tokenRefs only, no binding site) |
| `--atom-bg-surface` | `#f8fafc` | — (tokenRefs only, no binding site) |
| `--atom-border-strong` | `#cbd5e1` | — (tokenRefs only, no binding site) |
| `--atom-border-subtle` | `#e2e8f0` | — (tokenRefs only, no binding site) |
| `--atom-color-danger` | `#e11d48` | `destructive · background`, `destructive · borderColor` |
| `--atom-color-danger-hover` | `#be123c` | `destructive · hoverBackground` |
| `--atom-color-info` | `#1b64da` | — (tokenRefs only, no binding site) |
| `--atom-color-info-hover` | `#1d4ed8` | — (tokenRefs only, no binding site) |
| `--atom-color-primary` | `#1b64da` | `primary · background`, `primary · borderColor` |
| `--atom-color-primary-hover` | `#1d4ed8` | `primary · hoverBackground` |
| `--atom-color-secondary` | `#e2e8f0` | `secondary · background`, `secondary · borderColor` |
| `--atom-color-secondary-hover` | `#cbd5e1` | `secondary · hoverBackground` |
| `--atom-color-success` | `#047857` | `success · background`, `success · borderColor` |
| `--atom-color-success-hover` | `#065f46` | `success · hoverBackground` |
| `--atom-color-warning` | `#b45309` | `warning · background`, `warning · borderColor` |
| `--atom-color-warning-hover` | `#92400e` | `warning · hoverBackground` |
| `--atom-ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-medium` | `500` | — (tokenRefs only, no binding site) |
| `--atom-palette-blue-600` | `#1b64da` | `info · background`, `info · borderColor`, `info · hoverBackground` |
| `--atom-palette-gray-900` | `#0f172a` | `secondary · textColor` |
| `--atom-palette-white` | `#ffffff` | `destructive · textColor`, `info · textColor`, `primary · textColor`, `success · textColor`, `warning · textColor` |
| `--atom-radius-full` | `9999px` | — (tokenRefs only, no binding site) |
| `--atom-radius-lg` | `12px` | — (tokenRefs only, no binding site) |
| `--atom-radius-md` | `8px` | `destructive · borderRadius`, `info · borderRadius`, `secondary · borderRadius`, `success · borderRadius`, `warning · borderRadius` |
| `--atom-radius-sm` | `4px` | `primary · borderRadius` |
| `--atom-space-1` | `4px` | — (tokenRefs only, no binding site) |
| `--atom-space-2` | `8px` | `destructive · paddingY`, `info · paddingY`, `primary · paddingY`, `secondary · paddingY`, `success · paddingY`, `warning · paddingY` |
| `--atom-space-3` | `12px` | — (tokenRefs only, no binding site) |
| `--atom-space-4` | `16px` | `destructive · paddingX`, `info · paddingX`, `primary · paddingX`, `secondary · paddingX`, `success · paddingX`, `warning · paddingX` |
| `--atom-space-5` | `20px` | — (tokenRefs only, no binding site) |
| `--atom-text-danger-accent` | `#e11d48` | — (tokenRefs only, no binding site) |
| `--atom-text-info-accent` | `#1b64da` | — (tokenRefs only, no binding site) |
| `--atom-text-on-danger` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-text-on-info` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-text-on-primary` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-text-on-success` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-text-on-warning` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-text-primary` | `#0f172a` | — (tokenRefs only, no binding site) |
| `--atom-text-primary-accent` | `#1b64da` | — (tokenRefs only, no binding site) |
| `--atom-text-secondary` | `#334155` | — (tokenRefs only, no binding site) |
| `--atom-text-success-accent` | `#047857` | — (tokenRefs only, no binding site) |
| `--atom-text-warning-accent` | `#b45309` | — (tokenRefs only, no binding site) |
| `--atom-typography-base` | `16px` | — (tokenRefs only, no binding site) |
| `--atom-typography-lg` | `18px` | — (tokenRefs only, no binding site) |
| `--atom-typography-sm` | `14px` | — (tokenRefs only, no binding site) |
| `--atom-typography-xs` | `12px` | — (tokenRefs only, no binding site) |

## `calendar` Calendar (달력)

Source: `components/ui/Calendar.tsx` · tokens: **27** · bindings: **5**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-bg-primary` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-bg-secondary` | `#f8fafc` | — (tokenRefs only, no binding site) |
| `--atom-bg-surface` | `#f8fafc` | — (tokenRefs only, no binding site) |
| `--atom-border-strong` | `#cbd5e1` | — (tokenRefs only, no binding site) |
| `--atom-border-subtle` | `#e2e8f0` | — (tokenRefs only, no binding site) |
| `--atom-color-danger` | `#e11d48` | — (tokenRefs only, no binding site) |
| `--atom-color-primary` | `#1b64da` | `default · selectedBackground` |
| `--atom-duration-fast` | `150ms` | — (tokenRefs only, no binding site) |
| `--atom-ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-bold` | `700` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-medium` | `500` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-semibold` | `600` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-800` | `#1e293b` | `default · textColor` |
| `--atom-palette-white` | `#ffffff` | `default · background`, `default · selectedText` |
| `--atom-radius-lg` | `12px` | — (tokenRefs only, no binding site) |
| `--atom-radius-md` | `8px` | `default · borderRadius` |
| `--atom-radius-sm` | `4px` | — (tokenRefs only, no binding site) |
| `--atom-space-1` | `4px` | — (tokenRefs only, no binding site) |
| `--atom-space-3` | `12px` | — (tokenRefs only, no binding site) |
| `--atom-space-4` | `16px` | — (tokenRefs only, no binding site) |
| `--atom-text-danger-accent` | `#e11d48` | — (tokenRefs only, no binding site) |
| `--atom-text-muted` | `#64748b` | — (tokenRefs only, no binding site) |
| `--atom-text-on-primary` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-text-primary` | `#0f172a` | — (tokenRefs only, no binding site) |
| `--atom-text-secondary` | `#334155` | — (tokenRefs only, no binding site) |
| `--atom-typography-sm` | `14px` | — (tokenRefs only, no binding site) |
| `--atom-typography-xs` | `12px` | — (tokenRefs only, no binding site) |

## `card` Card (카드)

Source: `components/ui/Card.tsx` · tokens: **23** · bindings: **12**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-bg-secondary` | `#f8fafc` | — (tokenRefs only, no binding site) |
| `--atom-bg-surface` | `#f8fafc` | — (tokenRefs only, no binding site) |
| `--atom-border-strong` | `#cbd5e1` | — (tokenRefs only, no binding site) |
| `--atom-border-subtle` | `#e2e8f0` | — (tokenRefs only, no binding site) |
| `--atom-color-primary` | `#1b64da` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-semibold` | `600` | — (tokenRefs only, no binding site) |
| `--atom-palette-blue-50` | `#eff6ff` | `accent-brand · background` |
| `--atom-palette-blue-500` | `#3182f6` | `accent-brand · borderColor` |
| `--atom-palette-gray-100` | `#f1f5f9` | `surface-muted · borderColor` |
| `--atom-palette-gray-200` | `#e2e8f0` | `elevated · borderColor` |
| `--atom-palette-gray-50` | `#f8fafc` | `surface-muted · background` |
| `--atom-palette-white` | `#ffffff` | `elevated · background` |
| `--atom-radius-lg` | `12px` | `accent-brand · borderRadius`, `elevated · borderRadius` |
| `--atom-radius-xl` | `16px` | `surface-muted · borderRadius` |
| `--atom-space-1` | `4px` | — (tokenRefs only, no binding site) |
| `--atom-space-1-5` | `6px` | — (tokenRefs only, no binding site) |
| `--atom-space-2` | `8px` | — (tokenRefs only, no binding site) |
| `--atom-space-4` | `16px` | `elevated · padding` |
| `--atom-space-5` | `20px` | — (tokenRefs only, no binding site) |
| `--atom-space-6` | `24px` | `accent-brand · padding`, `surface-muted · padding` |
| `--atom-text-primary` | `#0f172a` | — (tokenRefs only, no binding site) |
| `--atom-text-secondary` | `#334155` | — (tokenRefs only, no binding site) |
| `--atom-typography-sm` | `14px` | — (tokenRefs only, no binding site) |

## `chart` Chart (차트)

Source: `components/ui/Chart.tsx` · tokens: **32** · bindings: **42**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-bg-primary` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-border-subtle` | `#e2e8f0` | — (tokenRefs only, no binding site) |
| `--atom-color-danger` | `#e11d48` | `danger · strokeColor` |
| `--atom-color-danger-hover` | `#be123c` | `danger · hoverColor` |
| `--atom-color-primary` | `#1b64da` | `area-volume · strokeColor`, `bar-metric · fillColor`, `bar-metric · strokeColor`, `primary · fillColor`, `primary · strokeColor` |
| `--atom-color-primary-hover` | `#1d4ed8` | `area-volume · hoverColor`, `bar-metric · hoverColor`, `primary · hoverColor` |
| `--atom-color-success` | `#047857` | `success · strokeColor` |
| `--atom-color-success-hover` | `#065f46` | `success · hoverColor` |
| `--atom-color-warning` | `#b45309` | `warning · strokeColor` |
| `--atom-color-warning-hover` | `#92400e` | `warning · hoverColor` |
| `--atom-container-full` | `100%` | — (tokenRefs only, no binding site) |
| `--atom-container-lg` | `1024px` | — (tokenRefs only, no binding site) |
| `--atom-duration-fast` | `150ms` | — (tokenRefs only, no binding site) |
| `--atom-ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | — (tokenRefs only, no binding site) |
| `--atom-font-mono` | `'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-bold` | `700` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-semibold` | `600` | — (tokenRefs only, no binding site) |
| `--atom-palette-amber-700` | `#b45309` | `warning · fillColor` |
| `--atom-palette-blue-500` | `#3182f6` | `area-volume · fillColor` |
| `--atom-palette-emerald-700` | `#047857` | `success · fillColor` |
| `--atom-palette-gray-200` | `#e2e8f0` | `area-volume · gridColor`, `bar-metric · gridColor`, `danger · gridColor`, `primary · gridColor`, `secondary · gridColor`, `success · gridColor`, `warning · gridColor` |
| `--atom-palette-rose-600` | `#e11d48` | `danger · fillColor` |
| `--atom-radius-full` | `9999px` | — (tokenRefs only, no binding site) |
| `--atom-radius-md` | `8px` | `area-volume · borderRadius`, `bar-metric · borderRadius`, `danger · borderRadius`, `primary · borderRadius`, `secondary · borderRadius`, `success · borderRadius`, `warning · borderRadius` |
| `--atom-space-1-5` | `6px` | — (tokenRefs only, no binding site) |
| `--atom-space-2` | `8px` | — (tokenRefs only, no binding site) |
| `--atom-space-2-5` | `10px` | — (tokenRefs only, no binding site) |
| `--atom-space-4` | `16px` | `area-volume · padding`, `bar-metric · padding`, `danger · padding`, `primary · padding`, `secondary · padding`, `success · padding`, `warning · padding` |
| `--atom-space-6` | `24px` | — (tokenRefs only, no binding site) |
| `--atom-text-primary` | `#0f172a` | `secondary · hoverColor` |
| `--atom-text-secondary` | `#334155` | `secondary · fillColor`, `secondary · strokeColor` |
| `--atom-typography-xs` | `12px` | — (tokenRefs only, no binding site) |

## `checkbox` Checkbox (체크박스)

Source: `components/ui/Checkbox.tsx` · tokens: **18** · bindings: **8**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-bg-primary` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-border-strong` | `#cbd5e1` | — (tokenRefs only, no binding site) |
| `--atom-color-danger` | `#e11d48` | — (tokenRefs only, no binding site) |
| `--atom-color-primary` | `#1b64da` | `default · checkedBackground`, `rounded · checkedBackground` |
| `--atom-duration-fast` | `150ms` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-medium` | `500` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-300` | `#cbd5e1` | `default · borderColor`, `rounded · borderColor` |
| `--atom-palette-gray-800` | `#1e293b` | `default · textColor`, `rounded · textColor` |
| `--atom-radius-full` | `9999px` | `rounded · borderRadius` |
| `--atom-radius-sm` | `4px` | `default · borderRadius` |
| `--atom-space-1` | `4px` | — (tokenRefs only, no binding site) |
| `--atom-space-2-5` | `10px` | — (tokenRefs only, no binding site) |
| `--atom-text-danger-accent` | `#e11d48` | — (tokenRefs only, no binding site) |
| `--atom-text-muted` | `#64748b` | — (tokenRefs only, no binding site) |
| `--atom-text-on-primary` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-text-primary` | `#0f172a` | — (tokenRefs only, no binding site) |
| `--atom-text-secondary` | `#334155` | — (tokenRefs only, no binding site) |
| `--atom-typography-xs` | `12px` | — (tokenRefs only, no binding site) |

## `combobox` Combobox (콤보박스)

Source: `components/ui/Combobox.tsx` · tokens: **20** · bindings: **1**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-bg-muted` | `#f1f5f9` | — (tokenRefs only, no binding site) |
| `--atom-bg-primary` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-bg-secondary` | `#f8fafc` | — (tokenRefs only, no binding site) |
| `--atom-bg-surface` | `#f8fafc` | — (tokenRefs only, no binding site) |
| `--atom-border-subtle` | `#e2e8f0` | — (tokenRefs only, no binding site) |
| `--atom-color-danger` | `#e11d48` | — (tokenRefs only, no binding site) |
| `--atom-color-primary` | `#1b64da` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-medium` | `500` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-200` | `#e2e8f0` | `default · color` |
| `--atom-radius-md` | `8px` | — (tokenRefs only, no binding site) |
| `--atom-radius-sm` | `4px` | — (tokenRefs only, no binding site) |
| `--atom-space-1` | `4px` | — (tokenRefs only, no binding site) |
| `--atom-space-2` | `8px` | — (tokenRefs only, no binding site) |
| `--atom-space-3` | `12px` | — (tokenRefs only, no binding site) |
| `--atom-text-danger-accent` | `#e11d48` | — (tokenRefs only, no binding site) |
| `--atom-text-muted` | `#64748b` | — (tokenRefs only, no binding site) |
| `--atom-text-primary` | `#0f172a` | — (tokenRefs only, no binding site) |
| `--atom-text-secondary` | `#334155` | — (tokenRefs only, no binding site) |
| `--atom-typography-sm` | `14px` | — (tokenRefs only, no binding site) |
| `--atom-typography-xs` | `12px` | — (tokenRefs only, no binding site) |

## `command-palette` CommandPalette (명령 팔레트)

Source: `components/ui/CommandPalette.tsx` · tokens: **20** · bindings: **1**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-bg-primary` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-bg-surface` | `#f8fafc` | — (tokenRefs only, no binding site) |
| `--atom-border-subtle` | `#e2e8f0` | — (tokenRefs only, no binding site) |
| `--atom-color-primary` | `#1b64da` | — (tokenRefs only, no binding site) |
| `--atom-color-primary-subtle` | `#eff6ff` | — (tokenRefs only, no binding site) |
| `--atom-container-md` | `768px` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-200` | `#e2e8f0` | `default · color` |
| `--atom-radius-lg` | `12px` | — (tokenRefs only, no binding site) |
| `--atom-radius-sm` | `4px` | — (tokenRefs only, no binding site) |
| `--atom-space-1` | `4px` | — (tokenRefs only, no binding site) |
| `--atom-space-2` | `8px` | — (tokenRefs only, no binding site) |
| `--atom-space-3` | `12px` | — (tokenRefs only, no binding site) |
| `--atom-space-4` | `16px` | — (tokenRefs only, no binding site) |
| `--atom-space-6` | `24px` | — (tokenRefs only, no binding site) |
| `--atom-text-muted` | `#64748b` | — (tokenRefs only, no binding site) |
| `--atom-text-primary` | `#0f172a` | — (tokenRefs only, no binding site) |
| `--atom-text-secondary` | `#334155` | — (tokenRefs only, no binding site) |
| `--atom-typography-base` | `16px` | — (tokenRefs only, no binding site) |
| `--atom-typography-sm` | `14px` | — (tokenRefs only, no binding site) |
| `--atom-typography-xs` | `12px` | — (tokenRefs only, no binding site) |

## `container` Container (컨테이너)

Source: `components/ui/Container.tsx` · tokens: **25** · bindings: **18**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-bg-primary` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-bg-secondary` | `#f8fafc` | — (tokenRefs only, no binding site) |
| `--atom-border-strong` | `#cbd5e1` | — (tokenRefs only, no binding site) |
| `--atom-border-subtle` | `#e2e8f0` | — (tokenRefs only, no binding site) |
| `--atom-container-2xl` | `1536px` | — (tokenRefs only, no binding site) |
| `--atom-container-full` | `100%` | — (tokenRefs only, no binding site) |
| `--atom-container-lg` | `1024px` | — (tokenRefs only, no binding site) |
| `--atom-container-md` | `768px` | — (tokenRefs only, no binding site) |
| `--atom-container-sm` | `640px` | — (tokenRefs only, no binding site) |
| `--atom-container-xl` | `1280px` | — (tokenRefs only, no binding site) |
| `--atom-layout-gutter` | `16px` | — (tokenRefs only, no binding site) |
| `--atom-layout-gutter-lg` | `24px` | — (tokenRefs only, no binding site) |
| `--atom-palette-blue-200` | `#bfdbfe` | `compact · borderColor` |
| `--atom-palette-gray-200` | `#e2e8f0` | `standard · borderColor` |
| `--atom-palette-gray-300` | `#cbd5e1` | `surface · borderColor` |
| `--atom-palette-gray-50` | `#f8fafc` | `surface · background` |
| `--atom-palette-gray-900` | `#0f172a` | `compact · textColor`, `standard · textColor`, `surface · textColor` |
| `--atom-palette-white` | `#ffffff` | `compact · background`, `standard · background` |
| `--atom-radius-lg` | `12px` | `standard · borderRadius` |
| `--atom-radius-md` | `8px` | `compact · borderRadius` |
| `--atom-radius-xl` | `16px` | `surface · borderRadius` |
| `--atom-space-4` | `16px` | `compact · paddingX`, `compact · paddingY`, `standard · paddingY` |
| `--atom-space-6` | `24px` | `standard · paddingX`, `surface · paddingY` |
| `--atom-space-8` | `32px` | `surface · paddingX` |
| `--atom-text-primary` | `#0f172a` | — (tokenRefs only, no binding site) |

## `date-picker` DatePicker (날짜 선택)

Source: `components/ui/DatePicker.tsx` · tokens: **18** · bindings: **1**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-bg-muted` | `#f1f5f9` | — (tokenRefs only, no binding site) |
| `--atom-bg-primary` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-border-subtle` | `#e2e8f0` | — (tokenRefs only, no binding site) |
| `--atom-color-danger` | `#e11d48` | — (tokenRefs only, no binding site) |
| `--atom-color-primary` | `#1b64da` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-semibold` | `600` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-200` | `#e2e8f0` | `default · color` |
| `--atom-radius-md` | `8px` | — (tokenRefs only, no binding site) |
| `--atom-radius-sm` | `4px` | — (tokenRefs only, no binding site) |
| `--atom-space-1` | `4px` | — (tokenRefs only, no binding site) |
| `--atom-space-2` | `8px` | — (tokenRefs only, no binding site) |
| `--atom-space-3` | `12px` | — (tokenRefs only, no binding site) |
| `--atom-text-danger-accent` | `#e11d48` | — (tokenRefs only, no binding site) |
| `--atom-text-muted` | `#64748b` | — (tokenRefs only, no binding site) |
| `--atom-text-primary` | `#0f172a` | — (tokenRefs only, no binding site) |
| `--atom-text-secondary` | `#334155` | — (tokenRefs only, no binding site) |
| `--atom-typography-sm` | `14px` | — (tokenRefs only, no binding site) |
| `--atom-typography-xs` | `12px` | — (tokenRefs only, no binding site) |

## `dropdown-menu` DropdownMenu (드롭다운 메뉴)

Source: `components/ui/DropdownMenu.tsx` · tokens: **16** · bindings: **1**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-bg-primary` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-bg-secondary` | `#f8fafc` | — (tokenRefs only, no binding site) |
| `--atom-bg-surface` | `#f8fafc` | — (tokenRefs only, no binding site) |
| `--atom-border-subtle` | `#e2e8f0` | — (tokenRefs only, no binding site) |
| `--atom-color-danger` | `#e11d48` | — (tokenRefs only, no binding site) |
| `--atom-color-primary` | `#1b64da` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-200` | `#e2e8f0` | `default · color` |
| `--atom-radius-md` | `8px` | — (tokenRefs only, no binding site) |
| `--atom-radius-sm` | `4px` | — (tokenRefs only, no binding site) |
| `--atom-space-1` | `4px` | — (tokenRefs only, no binding site) |
| `--atom-space-2` | `8px` | — (tokenRefs only, no binding site) |
| `--atom-space-3` | `12px` | — (tokenRefs only, no binding site) |
| `--atom-text-danger-accent` | `#e11d48` | — (tokenRefs only, no binding site) |
| `--atom-text-muted` | `#64748b` | — (tokenRefs only, no binding site) |
| `--atom-text-primary` | `#0f172a` | — (tokenRefs only, no binding site) |
| `--atom-typography-sm` | `14px` | — (tokenRefs only, no binding site) |

## `eyebrow` Eyebrow (아이브로우 라벨)

Source: `components/ui/Typography.tsx` · tokens: **19** · bindings: **1**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-font-weight-bold` | `700` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-semibold` | `600` | — (tokenRefs only, no binding site) |
| `--atom-measure-base` | `65ch` | — (tokenRefs only, no binding site) |
| `--atom-measure-narrow` | `45ch` | — (tokenRefs only, no binding site) |
| `--atom-measure-wide` | `75ch` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-700` | `#334155` | `default · textColor` |
| `--atom-palette-gray-900` | `#0f172a` | — (tokenRefs only, no binding site) |
| `--atom-text-inverse` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-text-muted` | `#64748b` | — (tokenRefs only, no binding site) |
| `--atom-text-primary` | `#0f172a` | — (tokenRefs only, no binding site) |
| `--atom-text-secondary` | `#334155` | — (tokenRefs only, no binding site) |
| `--atom-typography-base` | `16px` | — (tokenRefs only, no binding site) |
| `--atom-typography-display-lg` | `clamp(3rem, 2rem + 5vw, 4.5rem)` | — (tokenRefs only, no binding site) |
| `--atom-typography-display-md` | `clamp(2.5rem, 1.75rem + 3.75vw, 3.75rem)` | — (tokenRefs only, no binding site) |
| `--atom-typography-display-sm` | `clamp(2rem, 1.5rem + 2.5vw, 2.75rem)` | — (tokenRefs only, no binding site) |
| `--atom-typography-lg` | `18px` | — (tokenRefs only, no binding site) |
| `--atom-typography-sm` | `14px` | — (tokenRefs only, no binding site) |
| `--atom-typography-xl` | `20px` | — (tokenRefs only, no binding site) |
| `--atom-typography-xs` | `12px` | — (tokenRefs only, no binding site) |

## `footer` Footer (사이트 푸터)

Source: `components/ui/Footer.tsx` · tokens: **17** · bindings: **2**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-bg-primary` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-border-subtle` | `#e2e8f0` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-bold` | `700` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-semibold` | `600` | — (tokenRefs only, no binding site) |
| `--atom-measure-narrow` | `45ch` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-200` | `#e2e8f0` | `default · borderColor` |
| `--atom-palette-gray-900` | `#0f172a` | `default · textColor` |
| `--atom-space-16` | `64px` | — (tokenRefs only, no binding site) |
| `--atom-space-2` | `8px` | — (tokenRefs only, no binding site) |
| `--atom-space-3` | `12px` | — (tokenRefs only, no binding site) |
| `--atom-space-6` | `24px` | — (tokenRefs only, no binding site) |
| `--atom-space-8` | `32px` | — (tokenRefs only, no binding site) |
| `--atom-space-section-sm` | `48px` | — (tokenRefs only, no binding site) |
| `--atom-text-primary` | `#0f172a` | — (tokenRefs only, no binding site) |
| `--atom-text-secondary` | `#334155` | — (tokenRefs only, no binding site) |
| `--atom-typography-lg` | `18px` | — (tokenRefs only, no binding site) |
| `--atom-typography-sm` | `14px` | — (tokenRefs only, no binding site) |

## `grid` Grid (반응형 그리드)

Source: `components/ui/Layout.tsx` · tokens: **31** · bindings: **1**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-bg-muted` | `#f1f5f9` | — (tokenRefs only, no binding site) |
| `--atom-bg-primary` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-bg-secondary` | `#f8fafc` | — (tokenRefs only, no binding site) |
| `--atom-border-strong` | `#cbd5e1` | — (tokenRefs only, no binding site) |
| `--atom-border-subtle` | `#e2e8f0` | — (tokenRefs only, no binding site) |
| `--atom-duration-fast` | `150ms` | — (tokenRefs only, no binding site) |
| `--atom-font-sans` | `'Spoqa Han Sans Neo', -apple-system, BlinkMacSystemFont, system-ui, Roboto, sans-serif` | — (tokenRefs only, no binding site) |
| `--atom-layout-gap` | `32px` | — (tokenRefs only, no binding site) |
| `--atom-palette-blue-200` | `#bfdbfe` | — (tokenRefs only, no binding site) |
| `--atom-palette-blue-50` | `#eff6ff` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-200` | `#e2e8f0` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-300` | `#cbd5e1` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-50` | `#f8fafc` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-800` | `#1e293b` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-900` | `#0f172a` | — (tokenRefs only, no binding site) |
| `--atom-radius-lg` | `12px` | — (tokenRefs only, no binding site) |
| `--atom-radius-md` | `8px` | — (tokenRefs only, no binding site) |
| `--atom-radius-sm` | `4px` | — (tokenRefs only, no binding site) |
| `--atom-space-1` | `4px` | — (tokenRefs only, no binding site) |
| `--atom-space-12` | `48px` | — (tokenRefs only, no binding site) |
| `--atom-space-16` | `64px` | — (tokenRefs only, no binding site) |
| `--atom-space-2` | `8px` | — (tokenRefs only, no binding site) |
| `--atom-space-3` | `12px` | — (tokenRefs only, no binding site) |
| `--atom-space-4` | `16px` | `default · gap` |
| `--atom-space-6` | `24px` | — (tokenRefs only, no binding site) |
| `--atom-space-8` | `32px` | — (tokenRefs only, no binding site) |
| `--atom-space-section-lg` | `112px` | — (tokenRefs only, no binding site) |
| `--atom-space-section-md` | `80px` | — (tokenRefs only, no binding site) |
| `--atom-space-section-sm` | `48px` | — (tokenRefs only, no binding site) |
| `--atom-text-inverse` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-text-primary` | `#0f172a` | — (tokenRefs only, no binding site) |

## `heading` Heading (헤딩)

Source: `components/ui/Typography.tsx` · tokens: **19** · bindings: **1**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-font-weight-bold` | `700` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-semibold` | `600` | — (tokenRefs only, no binding site) |
| `--atom-measure-base` | `65ch` | — (tokenRefs only, no binding site) |
| `--atom-measure-narrow` | `45ch` | — (tokenRefs only, no binding site) |
| `--atom-measure-wide` | `75ch` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-700` | `#334155` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-900` | `#0f172a` | `default · textColor` |
| `--atom-text-inverse` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-text-muted` | `#64748b` | — (tokenRefs only, no binding site) |
| `--atom-text-primary` | `#0f172a` | — (tokenRefs only, no binding site) |
| `--atom-text-secondary` | `#334155` | — (tokenRefs only, no binding site) |
| `--atom-typography-base` | `16px` | — (tokenRefs only, no binding site) |
| `--atom-typography-display-lg` | `clamp(3rem, 2rem + 5vw, 4.5rem)` | — (tokenRefs only, no binding site) |
| `--atom-typography-display-md` | `clamp(2.5rem, 1.75rem + 3.75vw, 3.75rem)` | — (tokenRefs only, no binding site) |
| `--atom-typography-display-sm` | `clamp(2rem, 1.5rem + 2.5vw, 2.75rem)` | — (tokenRefs only, no binding site) |
| `--atom-typography-lg` | `18px` | — (tokenRefs only, no binding site) |
| `--atom-typography-sm` | `14px` | — (tokenRefs only, no binding site) |
| `--atom-typography-xl` | `20px` | — (tokenRefs only, no binding site) |
| `--atom-typography-xs` | `12px` | — (tokenRefs only, no binding site) |

## `input` Input (입력 필드)

Source: `components/ui/Input.tsx` · tokens: **30** · bindings: **14**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-bg-muted` | `#f1f5f9` | — (tokenRefs only, no binding site) |
| `--atom-bg-primary` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-bg-secondary` | `#f8fafc` | — (tokenRefs only, no binding site) |
| `--atom-bg-surface` | `#f8fafc` | — (tokenRefs only, no binding site) |
| `--atom-border-strong` | `#cbd5e1` | — (tokenRefs only, no binding site) |
| `--atom-border-subtle` | `#e2e8f0` | — (tokenRefs only, no binding site) |
| `--atom-color-danger` | `#e11d48` | — (tokenRefs only, no binding site) |
| `--atom-color-primary` | `#1b64da` | — (tokenRefs only, no binding site) |
| `--atom-ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-medium` | `500` | — (tokenRefs only, no binding site) |
| `--atom-palette-blue-600` | `#1b64da` | `pill-search · focusBorderColor`, `standard · focusBorderColor` |
| `--atom-palette-gray-100` | `#f1f5f9` | `pill-search · background` |
| `--atom-palette-gray-200` | `#e2e8f0` | `pill-search · borderColor` |
| `--atom-palette-gray-300` | `#cbd5e1` | `standard · borderColor` |
| `--atom-palette-gray-900` | `#0f172a` | `pill-search · textColor`, `standard · textColor` |
| `--atom-palette-white` | `#ffffff` | `standard · background` |
| `--atom-radius-full` | `9999px` | `pill-search · borderRadius` |
| `--atom-radius-md` | `8px` | `standard · borderRadius` |
| `--atom-radius-sm` | `4px` | — (tokenRefs only, no binding site) |
| `--atom-space-1` | `4px` | — (tokenRefs only, no binding site) |
| `--atom-space-2` | `8px` | `pill-search · paddingY`, `standard · paddingY` |
| `--atom-space-3` | `12px` | `standard · paddingX` |
| `--atom-space-3-5` | `14px` | — (tokenRefs only, no binding site) |
| `--atom-space-4` | `16px` | `pill-search · paddingX` |
| `--atom-text-danger-accent` | `#e11d48` | — (tokenRefs only, no binding site) |
| `--atom-text-muted` | `#64748b` | — (tokenRefs only, no binding site) |
| `--atom-text-primary` | `#0f172a` | — (tokenRefs only, no binding site) |
| `--atom-text-secondary` | `#334155` | — (tokenRefs only, no binding site) |
| `--atom-typography-sm` | `14px` | — (tokenRefs only, no binding site) |
| `--atom-typography-xs` | `12px` | — (tokenRefs only, no binding site) |

## `layout` Layout & Stack (레이아웃 & 스택)

Source: `components/ui/Layout.tsx` · tokens: **32** · bindings: **18**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-bg-muted` | `#f1f5f9` | — (tokenRefs only, no binding site) |
| `--atom-bg-primary` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-bg-secondary` | `#f8fafc` | — (tokenRefs only, no binding site) |
| `--atom-border-strong` | `#cbd5e1` | — (tokenRefs only, no binding site) |
| `--atom-border-subtle` | `#e2e8f0` | — (tokenRefs only, no binding site) |
| `--atom-duration-fast` | `150ms` | — (tokenRefs only, no binding site) |
| `--atom-font-sans` | `'Spoqa Han Sans Neo', -apple-system, BlinkMacSystemFont, system-ui, Roboto, sans-serif` | — (tokenRefs only, no binding site) |
| `--atom-layout-gap` | `32px` | — (tokenRefs only, no binding site) |
| `--atom-palette-blue-200` | `#bfdbfe` | `spacious · borderColor` |
| `--atom-palette-blue-50` | `#eff6ff` | `spacious · background` |
| `--atom-palette-gray-200` | `#e2e8f0` | `balanced · borderColor` |
| `--atom-palette-gray-300` | `#cbd5e1` | `dense · borderColor` |
| `--atom-palette-gray-50` | `#f8fafc` | `balanced · background` |
| `--atom-palette-gray-800` | `#1e293b` | `balanced · textColor` |
| `--atom-palette-gray-900` | `#0f172a` | `dense · textColor`, `spacious · textColor` |
| `--atom-palette-white` | `#ffffff` | `dense · background` |
| `--atom-radius-lg` | `12px` | `spacious · borderRadius` |
| `--atom-radius-md` | `8px` | `balanced · borderRadius` |
| `--atom-radius-sm` | `4px` | `dense · borderRadius` |
| `--atom-space-1` | `4px` | — (tokenRefs only, no binding site) |
| `--atom-space-12` | `48px` | — (tokenRefs only, no binding site) |
| `--atom-space-16` | `64px` | — (tokenRefs only, no binding site) |
| `--atom-space-2` | `8px` | `dense · gap` |
| `--atom-space-3` | `12px` | `dense · padding` |
| `--atom-space-4` | `16px` | `balanced · gap`, `balanced · padding` |
| `--atom-space-6` | `24px` | `spacious · gap`, `spacious · padding` |
| `--atom-space-8` | `32px` | — (tokenRefs only, no binding site) |
| `--atom-space-section-lg` | `112px` | — (tokenRefs only, no binding site) |
| `--atom-space-section-md` | `80px` | — (tokenRefs only, no binding site) |
| `--atom-space-section-sm` | `48px` | — (tokenRefs only, no binding site) |
| `--atom-text-inverse` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-text-primary` | `#0f172a` | — (tokenRefs only, no binding site) |

## `media` Media (미디어 프레임)

Source: `components/ui/Media.tsx` · tokens: **8** · bindings: **2**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-bg-secondary` | `#f8fafc` | — (tokenRefs only, no binding site) |
| `--atom-border-subtle` | `#e2e8f0` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-100` | `#f1f5f9` | `default · background` |
| `--atom-palette-gray-200` | `#e2e8f0` | `default · borderColor` |
| `--atom-radius-lg` | `12px` | — (tokenRefs only, no binding site) |
| `--atom-space-3` | `12px` | — (tokenRefs only, no binding site) |
| `--atom-text-secondary` | `#334155` | — (tokenRefs only, no binding site) |
| `--atom-typography-sm` | `14px` | — (tokenRefs only, no binding site) |

## `modal` Modal (모달 다이얼로그)

Source: `components/ui/Modal.tsx` · tokens: **17** · bindings: **4**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-bg-surface` | `#f8fafc` | — (tokenRefs only, no binding site) |
| `--atom-border-subtle` | `#e2e8f0` | — (tokenRefs only, no binding site) |
| `--atom-color-primary` | `#1b64da` | — (tokenRefs only, no binding site) |
| `--atom-duration-fast` | `150ms` | — (tokenRefs only, no binding site) |
| `--atom-ease-enter` | `cubic-bezier(0, 0, 0.2, 1)` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-bold` | `700` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-200` | `#e2e8f0` | `standard · borderColor` |
| `--atom-palette-white` | `#ffffff` | `standard · background` |
| `--atom-radius-lg` | `12px` | — (tokenRefs only, no binding site) |
| `--atom-radius-xl` | `16px` | `standard · borderRadius` |
| `--atom-space-4` | `16px` | — (tokenRefs only, no binding site) |
| `--atom-space-5` | `20px` | — (tokenRefs only, no binding site) |
| `--atom-space-6` | `24px` | `standard · padding` |
| `--atom-text-primary` | `#0f172a` | — (tokenRefs only, no binding site) |
| `--atom-text-secondary` | `#334155` | — (tokenRefs only, no binding site) |
| `--atom-typography-base` | `16px` | — (tokenRefs only, no binding site) |
| `--atom-typography-lg` | `18px` | — (tokenRefs only, no binding site) |

## `nav` Nav & NavItem (유니버설 탐색)

Source: `components/ui/Nav.tsx` · tokens: **30** · bindings: **24**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-bg-primary` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-border-subtle` | `#e2e8f0` | — (tokenRefs only, no binding site) |
| `--atom-color-primary` | `#1b64da` | `pills · activeBackground`, `segmented · activeBackground`, `tabs · activeText` |
| `--atom-container-full` | `100%` | — (tokenRefs only, no binding site) |
| `--atom-container-lg` | `1024px` | — (tokenRefs only, no binding site) |
| `--atom-duration-fast` | `150ms` | — (tokenRefs only, no binding site) |
| `--atom-ease-enter` | `cubic-bezier(0, 0, 0.2, 1)` | — (tokenRefs only, no binding site) |
| `--atom-ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-bold` | `700` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-medium` | `500` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-semibold` | `600` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-200` | `#e2e8f0` | `default · activeBackground` |
| `--atom-palette-gray-600` | `#475569` | `default · textColor`, `pills · textColor`, `segmented · textColor`, `tabs · textColor` |
| `--atom-palette-gray-900` | `#0f172a` | `default · activeText` |
| `--atom-palette-white` | `#ffffff` | `pills · activeText`, `segmented · activeText`, `tabs · activeBackground` |
| `--atom-radius-full` | `9999px` | `pills · borderRadius` |
| `--atom-radius-none` | `0px` | `tabs · borderRadius` |
| `--atom-radius-sm` | `4px` | `default · borderRadius`, `segmented · borderRadius` |
| `--atom-space-1` | `4px` | `default · paddingY`, `pills · paddingY`, `segmented · paddingY` |
| `--atom-space-1-5` | `6px` | — (tokenRefs only, no binding site) |
| `--atom-space-2` | `8px` | `tabs · paddingY` |
| `--atom-space-2-5` | `10px` | — (tokenRefs only, no binding site) |
| `--atom-space-3` | `12px` | `default · paddingX`, `pills · paddingX`, `segmented · paddingX` |
| `--atom-space-4` | `16px` | `tabs · paddingX` |
| `--atom-space-6` | `24px` | — (tokenRefs only, no binding site) |
| `--atom-text-primary` | `#0f172a` | — (tokenRefs only, no binding site) |
| `--atom-text-secondary` | `#334155` | — (tokenRefs only, no binding site) |
| `--atom-typography-base` | `16px` | — (tokenRefs only, no binding site) |
| `--atom-typography-sm` | `14px` | — (tokenRefs only, no binding site) |
| `--atom-typography-xs` | `12px` | — (tokenRefs only, no binding site) |

## `navbar` Navbar (글로벌 네비게이션)

Source: `components/ui/Navbar.tsx` · tokens: **27** · bindings: **10**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-bg-primary` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-border-strong` | `#cbd5e1` | — (tokenRefs only, no binding site) |
| `--atom-border-subtle` | `#e2e8f0` | — (tokenRefs only, no binding site) |
| `--atom-color-primary` | `#1b64da` | `default · activeText`, `floating · activeText` |
| `--atom-container-full` | `100%` | — (tokenRefs only, no binding site) |
| `--atom-container-lg` | `1024px` | — (tokenRefs only, no binding site) |
| `--atom-ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-bold` | `700` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-medium` | `500` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-semibold` | `600` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-200` | `#e2e8f0` | `default · borderColor` |
| `--atom-palette-gray-300` | `#cbd5e1` | `floating · borderColor` |
| `--atom-palette-gray-700` | `#334155` | `default · textColor`, `floating · textColor` |
| `--atom-palette-white` | `#ffffff` | `default · background`, `floating · background` |
| `--atom-radius-full` | `9999px` | `floating · borderRadius` |
| `--atom-radius-none` | `0px` | `default · borderRadius` |
| `--atom-space-1` | `4px` | — (tokenRefs only, no binding site) |
| `--atom-space-1-5` | `6px` | — (tokenRefs only, no binding site) |
| `--atom-space-16` | `64px` | — (tokenRefs only, no binding site) |
| `--atom-space-2` | `8px` | — (tokenRefs only, no binding site) |
| `--atom-space-2-5` | `10px` | — (tokenRefs only, no binding site) |
| `--atom-space-3` | `12px` | — (tokenRefs only, no binding site) |
| `--atom-space-4` | `16px` | — (tokenRefs only, no binding site) |
| `--atom-space-6` | `24px` | — (tokenRefs only, no binding site) |
| `--atom-text-secondary` | `#334155` | — (tokenRefs only, no binding site) |
| `--atom-typography-base` | `16px` | — (tokenRefs only, no binding site) |
| `--atom-typography-sm` | `14px` | — (tokenRefs only, no binding site) |

## `offcanvas` Offcanvas (오프캔버스 / 서랍)

Source: `components/ui/Offcanvas.tsx` · tokens: **31** · bindings: **32**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-bg-primary` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-border-subtle` | `#e2e8f0` | — (tokenRefs only, no binding site) |
| `--atom-container-full` | `100%` | — (tokenRefs only, no binding site) |
| `--atom-container-lg` | `1024px` | — (tokenRefs only, no binding site) |
| `--atom-duration-fast` | `150ms` | — (tokenRefs only, no binding site) |
| `--atom-duration-normal` | `250ms` | — (tokenRefs only, no binding site) |
| `--atom-ease-enter` | `cubic-bezier(0, 0, 0.2, 1)` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-bold` | `700` | — (tokenRefs only, no binding site) |
| `--atom-palette-blue-100` | `#dbeafe` | `bottom-sheet · activeBackground`, `right-drawer · activeBackground`, `settings-panel · activeBackground` |
| `--atom-palette-blue-50` | `#eff6ff` | `bottom-sheet · hoverBackground`, `right-drawer · hoverBackground`, `settings-panel · hoverBackground` |
| `--atom-palette-gray-100` | `#f1f5f9` | `left-nav · textColor` |
| `--atom-palette-gray-200` | `#e2e8f0` | `bottom-sheet · borderColor`, `right-drawer · borderColor`, `settings-panel · borderColor` |
| `--atom-palette-gray-50` | `#f8fafc` | `bottom-sheet · headerBackground`, `right-drawer · headerBackground`, `settings-panel · headerBackground` |
| `--atom-palette-gray-700` | `#334155` | `left-nav · activeBackground` |
| `--atom-palette-gray-800` | `#1e293b` | `bottom-sheet · textColor`, `left-nav · borderColor`, `left-nav · hoverBackground`, `right-drawer · textColor`, `settings-panel · textColor` |
| `--atom-palette-gray-900` | `#0f172a` | `left-nav · background` |
| `--atom-palette-gray-950` | `#020617` | `left-nav · headerBackground` |
| `--atom-palette-white` | `#ffffff` | `bottom-sheet · background`, `right-drawer · background`, `settings-panel · background` |
| `--atom-radius-lg` | `12px` | `left-nav · borderRadius`, `right-drawer · borderRadius`, `settings-panel · borderRadius` |
| `--atom-radius-xl` | `16px` | `bottom-sheet · borderRadius` |
| `--atom-space-1` | `4px` | — (tokenRefs only, no binding site) |
| `--atom-space-1-5` | `6px` | — (tokenRefs only, no binding site) |
| `--atom-space-2` | `8px` | — (tokenRefs only, no binding site) |
| `--atom-space-3` | `12px` | — (tokenRefs only, no binding site) |
| `--atom-space-3-5` | `14px` | — (tokenRefs only, no binding site) |
| `--atom-space-4` | `16px` | `bottom-sheet · padding`, `left-nav · padding`, `right-drawer · padding`, `settings-panel · padding` |
| `--atom-space-5` | `20px` | — (tokenRefs only, no binding site) |
| `--atom-text-primary` | `#0f172a` | — (tokenRefs only, no binding site) |
| `--atom-typography-base` | `16px` | — (tokenRefs only, no binding site) |
| `--atom-typography-sm` | `14px` | — (tokenRefs only, no binding site) |
| `--atom-typography-xs` | `12px` | — (tokenRefs only, no binding site) |

## `pagination` Pagination (페이지네이션)

Source: `components/ui/Pagination.tsx` · tokens: **18** · bindings: **8**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-bg-secondary` | `#f8fafc` | — (tokenRefs only, no binding site) |
| `--atom-bg-surface` | `#f8fafc` | — (tokenRefs only, no binding site) |
| `--atom-border-subtle` | `#e2e8f0` | — (tokenRefs only, no binding site) |
| `--atom-color-primary` | `#1b64da` | `default · activeBackground`, `rounded · activeBackground` |
| `--atom-duration-fast` | `150ms` | — (tokenRefs only, no binding site) |
| `--atom-ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-semibold` | `600` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-700` | `#334155` | `default · textColor`, `rounded · textColor` |
| `--atom-palette-white` | `#ffffff` | `default · activeText`, `rounded · activeText` |
| `--atom-radius-full` | `9999px` | `rounded · borderRadius` |
| `--atom-radius-md` | `8px` | — (tokenRefs only, no binding site) |
| `--atom-radius-sm` | `4px` | `default · borderRadius` |
| `--atom-space-1` | `4px` | — (tokenRefs only, no binding site) |
| `--atom-space-2` | `8px` | — (tokenRefs only, no binding site) |
| `--atom-text-on-primary` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-text-primary` | `#0f172a` | — (tokenRefs only, no binding site) |
| `--atom-text-secondary` | `#334155` | — (tokenRefs only, no binding site) |
| `--atom-typography-xs` | `12px` | — (tokenRefs only, no binding site) |

## `progress` Progress (진행 상태 바)

Source: `components/ui/Progress.tsx` · tokens: **13** · bindings: **12**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-bg-secondary` | `#f8fafc` | — (tokenRefs only, no binding site) |
| `--atom-border-subtle` | `#e2e8f0` | — (tokenRefs only, no binding site) |
| `--atom-color-primary` | `#1b64da` | `default · fillColor`, `primary · fillColor` |
| `--atom-color-success` | `#047857` | — (tokenRefs only, no binding site) |
| `--atom-color-warning` | `#b45309` | — (tokenRefs only, no binding site) |
| `--atom-ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | — (tokenRefs only, no binding site) |
| `--atom-palette-amber-700` | `#b45309` | `warning · fillColor` |
| `--atom-palette-emerald-700` | `#047857` | `success · fillColor` |
| `--atom-palette-gray-200` | `#e2e8f0` | `default · background`, `primary · background`, `success · background`, `warning · background` |
| `--atom-radius-full` | `9999px` | `default · borderRadius`, `primary · borderRadius`, `success · borderRadius`, `warning · borderRadius` |
| `--atom-space-2` | `8px` | — (tokenRefs only, no binding site) |
| `--atom-text-secondary` | `#334155` | — (tokenRefs only, no binding site) |
| `--atom-typography-sm` | `14px` | — (tokenRefs only, no binding site) |

## `radio` Radio (라디오 버튼)

Source: `components/ui/Radio.tsx` · tokens: **17** · bindings: **3**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-bg-surface` | `#f8fafc` | — (tokenRefs only, no binding site) |
| `--atom-border-strong` | `#cbd5e1` | — (tokenRefs only, no binding site) |
| `--atom-color-danger` | `#e11d48` | — (tokenRefs only, no binding site) |
| `--atom-color-primary` | `#1b64da` | `default · activeColor` |
| `--atom-duration-fast` | `150ms` | — (tokenRefs only, no binding site) |
| `--atom-ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-semibold` | `600` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-300` | `#cbd5e1` | `default · borderColor` |
| `--atom-palette-gray-800` | `#1e293b` | `default · textColor` |
| `--atom-space-1` | `4px` | — (tokenRefs only, no binding site) |
| `--atom-space-2` | `8px` | — (tokenRefs only, no binding site) |
| `--atom-text-danger-accent` | `#e11d48` | — (tokenRefs only, no binding site) |
| `--atom-text-muted` | `#64748b` | — (tokenRefs only, no binding site) |
| `--atom-text-primary` | `#0f172a` | — (tokenRefs only, no binding site) |
| `--atom-text-secondary` | `#334155` | — (tokenRefs only, no binding site) |
| `--atom-typography-sm` | `14px` | — (tokenRefs only, no binding site) |
| `--atom-typography-xs` | `12px` | — (tokenRefs only, no binding site) |

## `rating` Rating (별점)

Source: `components/ui/Rating.tsx` · tokens: **17** · bindings: **1**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-border-strong` | `#cbd5e1` | — (tokenRefs only, no binding site) |
| `--atom-color-danger` | `#e11d48` | — (tokenRefs only, no binding site) |
| `--atom-color-primary` | `#1b64da` | — (tokenRefs only, no binding site) |
| `--atom-color-warning` | `#b45309` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-200` | `#e2e8f0` | `default · color` |
| `--atom-radius-sm` | `4px` | — (tokenRefs only, no binding site) |
| `--atom-space-1` | `4px` | — (tokenRefs only, no binding site) |
| `--atom-space-2` | `8px` | — (tokenRefs only, no binding site) |
| `--atom-text-danger-accent` | `#e11d48` | — (tokenRefs only, no binding site) |
| `--atom-text-muted` | `#64748b` | — (tokenRefs only, no binding site) |
| `--atom-text-primary` | `#0f172a` | — (tokenRefs only, no binding site) |
| `--atom-text-secondary` | `#334155` | — (tokenRefs only, no binding site) |
| `--atom-text-warning-accent` | `#b45309` | — (tokenRefs only, no binding site) |
| `--atom-typography-base` | `16px` | — (tokenRefs only, no binding site) |
| `--atom-typography-sm` | `14px` | — (tokenRefs only, no binding site) |
| `--atom-typography-xl` | `20px` | — (tokenRefs only, no binding site) |
| `--atom-typography-xs` | `12px` | — (tokenRefs only, no binding site) |

## `section` Section (홈페이지 섹션)

Source: `components/ui/Layout.tsx` · tokens: **31** · bindings: **2**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-bg-muted` | `#f1f5f9` | — (tokenRefs only, no binding site) |
| `--atom-bg-primary` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-bg-secondary` | `#f8fafc` | — (tokenRefs only, no binding site) |
| `--atom-border-strong` | `#cbd5e1` | — (tokenRefs only, no binding site) |
| `--atom-border-subtle` | `#e2e8f0` | — (tokenRefs only, no binding site) |
| `--atom-duration-fast` | `150ms` | — (tokenRefs only, no binding site) |
| `--atom-font-sans` | `'Spoqa Han Sans Neo', -apple-system, BlinkMacSystemFont, system-ui, Roboto, sans-serif` | — (tokenRefs only, no binding site) |
| `--atom-layout-gap` | `32px` | — (tokenRefs only, no binding site) |
| `--atom-palette-blue-200` | `#bfdbfe` | — (tokenRefs only, no binding site) |
| `--atom-palette-blue-50` | `#eff6ff` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-200` | `#e2e8f0` | `default · borderColor` |
| `--atom-palette-gray-300` | `#cbd5e1` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-50` | `#f8fafc` | `default · background` |
| `--atom-palette-gray-800` | `#1e293b` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-900` | `#0f172a` | — (tokenRefs only, no binding site) |
| `--atom-radius-lg` | `12px` | — (tokenRefs only, no binding site) |
| `--atom-radius-md` | `8px` | — (tokenRefs only, no binding site) |
| `--atom-radius-sm` | `4px` | — (tokenRefs only, no binding site) |
| `--atom-space-1` | `4px` | — (tokenRefs only, no binding site) |
| `--atom-space-12` | `48px` | — (tokenRefs only, no binding site) |
| `--atom-space-16` | `64px` | — (tokenRefs only, no binding site) |
| `--atom-space-2` | `8px` | — (tokenRefs only, no binding site) |
| `--atom-space-3` | `12px` | — (tokenRefs only, no binding site) |
| `--atom-space-4` | `16px` | — (tokenRefs only, no binding site) |
| `--atom-space-6` | `24px` | — (tokenRefs only, no binding site) |
| `--atom-space-8` | `32px` | — (tokenRefs only, no binding site) |
| `--atom-space-section-lg` | `112px` | — (tokenRefs only, no binding site) |
| `--atom-space-section-md` | `80px` | — (tokenRefs only, no binding site) |
| `--atom-space-section-sm` | `48px` | — (tokenRefs only, no binding site) |
| `--atom-text-inverse` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-text-primary` | `#0f172a` | — (tokenRefs only, no binding site) |

## `select` Select (선택 상자)

Source: `components/ui/Select.tsx` · tokens: **26** · bindings: **5**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-bg-muted` | `#f1f5f9` | — (tokenRefs only, no binding site) |
| `--atom-bg-primary` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-bg-secondary` | `#f8fafc` | — (tokenRefs only, no binding site) |
| `--atom-bg-surface` | `#f8fafc` | — (tokenRefs only, no binding site) |
| `--atom-border-strong` | `#cbd5e1` | — (tokenRefs only, no binding site) |
| `--atom-border-subtle` | `#e2e8f0` | — (tokenRefs only, no binding site) |
| `--atom-color-danger` | `#e11d48` | — (tokenRefs only, no binding site) |
| `--atom-color-primary` | `#1b64da` | — (tokenRefs only, no binding site) |
| `--atom-duration-fast` | `150ms` | — (tokenRefs only, no binding site) |
| `--atom-duration-instant` | `100ms` | — (tokenRefs only, no binding site) |
| `--atom-ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-medium` | `500` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-300` | `#cbd5e1` | `default · borderColor` |
| `--atom-palette-gray-800` | `#1e293b` | `default · textColor` |
| `--atom-palette-white` | `#ffffff` | `default · background` |
| `--atom-radius-md` | `8px` | — (tokenRefs only, no binding site) |
| `--atom-radius-sm` | `4px` | `default · borderRadius` |
| `--atom-space-1` | `4px` | — (tokenRefs only, no binding site) |
| `--atom-space-2` | `8px` | `default · padding` |
| `--atom-space-3` | `12px` | — (tokenRefs only, no binding site) |
| `--atom-text-danger-accent` | `#e11d48` | — (tokenRefs only, no binding site) |
| `--atom-text-muted` | `#64748b` | — (tokenRefs only, no binding site) |
| `--atom-text-primary` | `#0f172a` | — (tokenRefs only, no binding site) |
| `--atom-text-secondary` | `#334155` | — (tokenRefs only, no binding site) |
| `--atom-typography-sm` | `14px` | — (tokenRefs only, no binding site) |
| `--atom-typography-xs` | `12px` | — (tokenRefs only, no binding site) |

## `separator` Separator (구분선)

Source: `components/ui/Separator.tsx` · tokens: **7** · bindings: **1**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-border-subtle` | `#e2e8f0` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-200` | `#e2e8f0` | `horizontal · color` |
| `--atom-space-2` | `8px` | — (tokenRefs only, no binding site) |
| `--atom-space-3` | `12px` | — (tokenRefs only, no binding site) |
| `--atom-space-4` | `16px` | — (tokenRefs only, no binding site) |
| `--atom-text-muted` | `#64748b` | — (tokenRefs only, no binding site) |
| `--atom-typography-xs` | `12px` | — (tokenRefs only, no binding site) |

## `sheet` Sheet (바텀시트 & 드로어)

Source: `components/ui/Sheet.tsx` · tokens: **23** · bindings: **12**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-bg-primary` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-bg-surface` | `#f8fafc` | — (tokenRefs only, no binding site) |
| `--atom-border-strong` | `#cbd5e1` | — (tokenRefs only, no binding site) |
| `--atom-border-subtle` | `#e2e8f0` | — (tokenRefs only, no binding site) |
| `--atom-duration-moderate` | `350ms` | — (tokenRefs only, no binding site) |
| `--atom-ease-enter` | `cubic-bezier(0, 0, 0.2, 1)` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-bold` | `700` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-200` | `#e2e8f0` | `bottom-action · borderColor` |
| `--atom-palette-gray-300` | `#cbd5e1` | `side-detail · borderColor` |
| `--atom-palette-gray-50` | `#f8fafc` | `bottom-action · headerBackground`, `side-detail · headerBackground` |
| `--atom-palette-gray-900` | `#0f172a` | `bottom-action · textColor`, `side-detail · textColor` |
| `--atom-palette-white` | `#ffffff` | `bottom-action · background`, `side-detail · background` |
| `--atom-radius-2xl` | `24px` | — (tokenRefs only, no binding site) |
| `--atom-radius-full` | `9999px` | — (tokenRefs only, no binding site) |
| `--atom-radius-lg` | `12px` | `side-detail · borderRadius` |
| `--atom-radius-xl` | `16px` | `bottom-action · borderRadius` |
| `--atom-space-1` | `4px` | — (tokenRefs only, no binding site) |
| `--atom-space-3` | `12px` | — (tokenRefs only, no binding site) |
| `--atom-space-4` | `16px` | `bottom-action · padding` |
| `--atom-space-5` | `20px` | `side-detail · padding` |
| `--atom-space-6` | `24px` | — (tokenRefs only, no binding site) |
| `--atom-text-primary` | `#0f172a` | — (tokenRefs only, no binding site) |
| `--atom-typography-lg` | `18px` | — (tokenRefs only, no binding site) |

## `sidebar` Sidebar & SideMenu (사이드바 / 사이드메뉴)

Source: `components/ui/Sidebar.tsx` · tokens: **38** · bindings: **24**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-bg-primary` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-bg-secondary` | `#f8fafc` | — (tokenRefs only, no binding site) |
| `--atom-border-strong` | `#cbd5e1` | — (tokenRefs only, no binding site) |
| `--atom-border-subtle` | `#e2e8f0` | — (tokenRefs only, no binding site) |
| `--atom-color-primary` | `#1b64da` | `bordered · activeText`, `default · activeBackground`, `floating · activeBackground`, `pills · activeBackground` |
| `--atom-color-primary-hover` | `#1d4ed8` | — (tokenRefs only, no binding site) |
| `--atom-color-white` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-container-full` | `100%` | — (tokenRefs only, no binding site) |
| `--atom-container-lg` | `1024px` | — (tokenRefs only, no binding site) |
| `--atom-ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | — (tokenRefs only, no binding site) |
| `--atom-font-mono` | `'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-bold` | `700` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-medium` | `500` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-semibold` | `600` | — (tokenRefs only, no binding site) |
| `--atom-palette-blue-50` | `#eff6ff` | `bordered · activeBackground` |
| `--atom-palette-blue-600` | `#1b64da` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-200` | `#e2e8f0` | `bordered · borderColor`, `default · borderColor`, `pills · borderColor` |
| `--atom-palette-gray-300` | `#cbd5e1` | `floating · borderColor` |
| `--atom-palette-gray-50` | `#f8fafc` | `bordered · background`, `default · background` |
| `--atom-palette-gray-700` | `#334155` | `bordered · textColor`, `default · textColor`, `floating · textColor`, `pills · textColor` |
| `--atom-palette-gray-800` | `#1e293b` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-900` | `#0f172a` | — (tokenRefs only, no binding site) |
| `--atom-palette-white` | `#ffffff` | `default · activeText`, `floating · activeText`, `floating · background`, `pills · activeText`, `pills · background` |
| `--atom-radius-full` | `9999px` | `pills · borderRadius` |
| `--atom-radius-lg` | `12px` | `floating · borderRadius` |
| `--atom-radius-sm` | `4px` | `bordered · borderRadius`, `default · borderRadius` |
| `--atom-space-1` | `4px` | — (tokenRefs only, no binding site) |
| `--atom-space-1-5` | `6px` | — (tokenRefs only, no binding site) |
| `--atom-space-2` | `8px` | — (tokenRefs only, no binding site) |
| `--atom-space-2-5` | `10px` | — (tokenRefs only, no binding site) |
| `--atom-space-3` | `12px` | — (tokenRefs only, no binding site) |
| `--atom-space-4` | `16px` | — (tokenRefs only, no binding site) |
| `--atom-space-6` | `24px` | — (tokenRefs only, no binding site) |
| `--atom-text-on-primary` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-text-primary` | `#0f172a` | — (tokenRefs only, no binding site) |
| `--atom-text-secondary` | `#334155` | — (tokenRefs only, no binding site) |
| `--atom-typography-sm` | `14px` | — (tokenRefs only, no binding site) |
| `--atom-typography-xs` | `12px` | — (tokenRefs only, no binding site) |

## `skeleton` Skeleton (스켈레톤 로더)

Source: `components/ui/Skeleton.tsx` · tokens: **6** · bindings: **4**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-bg-secondary` | `#f8fafc` | — (tokenRefs only, no binding site) |
| `--atom-border-subtle` | `#e2e8f0` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-200` | `#e2e8f0` | `circle · background`, `default · background` |
| `--atom-radius-full` | `9999px` | `circle · borderRadius` |
| `--atom-radius-md` | `8px` | — (tokenRefs only, no binding site) |
| `--atom-radius-sm` | `4px` | `default · borderRadius` |

## `slider` Slider (범위 슬라이더)

Source: `components/ui/Slider.tsx` · tokens: **12** · bindings: **4**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-color-danger` | `#e11d48` | — (tokenRefs only, no binding site) |
| `--atom-color-primary` | `#1b64da` | `default · activeTrack`, `default · thumbBorder` |
| `--atom-font-weight-medium` | `500` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-200` | `#e2e8f0` | `default · trackBackground` |
| `--atom-palette-white` | `#ffffff` | `default · thumbBackground` |
| `--atom-space-1` | `4px` | — (tokenRefs only, no binding site) |
| `--atom-space-2` | `8px` | — (tokenRefs only, no binding site) |
| `--atom-text-danger-accent` | `#e11d48` | — (tokenRefs only, no binding site) |
| `--atom-text-primary` | `#0f172a` | — (tokenRefs only, no binding site) |
| `--atom-text-secondary` | `#334155` | — (tokenRefs only, no binding site) |
| `--atom-typography-sm` | `14px` | — (tokenRefs only, no binding site) |
| `--atom-typography-xs` | `12px` | — (tokenRefs only, no binding site) |

## `split` Split (비대칭 분할)

Source: `components/ui/Layout.tsx` · tokens: **31** · bindings: **1**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-bg-muted` | `#f1f5f9` | — (tokenRefs only, no binding site) |
| `--atom-bg-primary` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-bg-secondary` | `#f8fafc` | — (tokenRefs only, no binding site) |
| `--atom-border-strong` | `#cbd5e1` | — (tokenRefs only, no binding site) |
| `--atom-border-subtle` | `#e2e8f0` | — (tokenRefs only, no binding site) |
| `--atom-duration-fast` | `150ms` | — (tokenRefs only, no binding site) |
| `--atom-font-sans` | `'Spoqa Han Sans Neo', -apple-system, BlinkMacSystemFont, system-ui, Roboto, sans-serif` | — (tokenRefs only, no binding site) |
| `--atom-layout-gap` | `32px` | — (tokenRefs only, no binding site) |
| `--atom-palette-blue-200` | `#bfdbfe` | — (tokenRefs only, no binding site) |
| `--atom-palette-blue-50` | `#eff6ff` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-200` | `#e2e8f0` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-300` | `#cbd5e1` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-50` | `#f8fafc` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-800` | `#1e293b` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-900` | `#0f172a` | — (tokenRefs only, no binding site) |
| `--atom-radius-lg` | `12px` | — (tokenRefs only, no binding site) |
| `--atom-radius-md` | `8px` | — (tokenRefs only, no binding site) |
| `--atom-radius-sm` | `4px` | — (tokenRefs only, no binding site) |
| `--atom-space-1` | `4px` | — (tokenRefs only, no binding site) |
| `--atom-space-12` | `48px` | — (tokenRefs only, no binding site) |
| `--atom-space-16` | `64px` | — (tokenRefs only, no binding site) |
| `--atom-space-2` | `8px` | — (tokenRefs only, no binding site) |
| `--atom-space-3` | `12px` | — (tokenRefs only, no binding site) |
| `--atom-space-4` | `16px` | `default · gap` |
| `--atom-space-6` | `24px` | — (tokenRefs only, no binding site) |
| `--atom-space-8` | `32px` | — (tokenRefs only, no binding site) |
| `--atom-space-section-lg` | `112px` | — (tokenRefs only, no binding site) |
| `--atom-space-section-md` | `80px` | — (tokenRefs only, no binding site) |
| `--atom-space-section-sm` | `48px` | — (tokenRefs only, no binding site) |
| `--atom-text-inverse` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-text-primary` | `#0f172a` | — (tokenRefs only, no binding site) |

## `stack` Stack (스택 레이아웃)

Source: `components/ui/Layout.tsx` · tokens: **31** · bindings: **1**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-bg-muted` | `#f1f5f9` | — (tokenRefs only, no binding site) |
| `--atom-bg-primary` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-bg-secondary` | `#f8fafc` | — (tokenRefs only, no binding site) |
| `--atom-border-strong` | `#cbd5e1` | — (tokenRefs only, no binding site) |
| `--atom-border-subtle` | `#e2e8f0` | — (tokenRefs only, no binding site) |
| `--atom-duration-fast` | `150ms` | — (tokenRefs only, no binding site) |
| `--atom-font-sans` | `'Spoqa Han Sans Neo', -apple-system, BlinkMacSystemFont, system-ui, Roboto, sans-serif` | — (tokenRefs only, no binding site) |
| `--atom-layout-gap` | `32px` | — (tokenRefs only, no binding site) |
| `--atom-palette-blue-200` | `#bfdbfe` | — (tokenRefs only, no binding site) |
| `--atom-palette-blue-50` | `#eff6ff` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-200` | `#e2e8f0` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-300` | `#cbd5e1` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-50` | `#f8fafc` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-800` | `#1e293b` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-900` | `#0f172a` | — (tokenRefs only, no binding site) |
| `--atom-radius-lg` | `12px` | — (tokenRefs only, no binding site) |
| `--atom-radius-md` | `8px` | — (tokenRefs only, no binding site) |
| `--atom-radius-sm` | `4px` | — (tokenRefs only, no binding site) |
| `--atom-space-1` | `4px` | — (tokenRefs only, no binding site) |
| `--atom-space-12` | `48px` | — (tokenRefs only, no binding site) |
| `--atom-space-16` | `64px` | — (tokenRefs only, no binding site) |
| `--atom-space-2` | `8px` | — (tokenRefs only, no binding site) |
| `--atom-space-3` | `12px` | — (tokenRefs only, no binding site) |
| `--atom-space-4` | `16px` | `default · gap` |
| `--atom-space-6` | `24px` | — (tokenRefs only, no binding site) |
| `--atom-space-8` | `32px` | — (tokenRefs only, no binding site) |
| `--atom-space-section-lg` | `112px` | — (tokenRefs only, no binding site) |
| `--atom-space-section-md` | `80px` | — (tokenRefs only, no binding site) |
| `--atom-space-section-sm` | `48px` | — (tokenRefs only, no binding site) |
| `--atom-text-inverse` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-text-primary` | `#0f172a` | — (tokenRefs only, no binding site) |

## `stepper` Stepper (단계 표시)

Source: `components/ui/Stepper.tsx` · tokens: **15** · bindings: **1**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-border-strong` | `#cbd5e1` | — (tokenRefs only, no binding site) |
| `--atom-color-primary` | `#1b64da` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-semibold` | `600` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-200` | `#e2e8f0` | `default · color` |
| `--atom-radius-full` | `9999px` | — (tokenRefs only, no binding site) |
| `--atom-radius-sm` | `4px` | — (tokenRefs only, no binding site) |
| `--atom-space-2` | `8px` | — (tokenRefs only, no binding site) |
| `--atom-space-4` | `16px` | — (tokenRefs only, no binding site) |
| `--atom-text-muted` | `#64748b` | — (tokenRefs only, no binding site) |
| `--atom-text-on-primary` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-text-primary` | `#0f172a` | — (tokenRefs only, no binding site) |
| `--atom-text-primary-accent` | `#1b64da` | — (tokenRefs only, no binding site) |
| `--atom-text-secondary` | `#334155` | — (tokenRefs only, no binding site) |
| `--atom-typography-sm` | `14px` | — (tokenRefs only, no binding site) |
| `--atom-typography-xs` | `12px` | — (tokenRefs only, no binding site) |

## `switch` Switch (토글 스위치)

Source: `components/ui/Switch.tsx` · tokens: **20** · bindings: **8**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-bg-secondary` | `#f8fafc` | — (tokenRefs only, no binding site) |
| `--atom-border-subtle` | `#e2e8f0` | — (tokenRefs only, no binding site) |
| `--atom-color-danger` | `#e11d48` | — (tokenRefs only, no binding site) |
| `--atom-color-primary` | `#1b64da` | — (tokenRefs only, no binding site) |
| `--atom-color-success` | `#047857` | — (tokenRefs only, no binding site) |
| `--atom-color-white` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-medium` | `500` | — (tokenRefs only, no binding site) |
| `--atom-palette-blue-600` | `#1b64da` | `brand · activeBackground` |
| `--atom-palette-emerald-700` | `#047857` | `emerald · activeBackground` |
| `--atom-palette-gray-200` | `#e2e8f0` | `brand · inactiveBackground`, `emerald · inactiveBackground` |
| `--atom-palette-white` | `#ffffff` | `brand · thumbColor`, `emerald · thumbColor` |
| `--atom-radius-full` | `9999px` | `brand · borderRadius`, `emerald · borderRadius` |
| `--atom-shadow-sm` | `0 1px 2px 0 rgb(0 0 0 / 0.05)` | — (tokenRefs only, no binding site) |
| `--atom-space-1` | `4px` | — (tokenRefs only, no binding site) |
| `--atom-space-2-5` | `10px` | — (tokenRefs only, no binding site) |
| `--atom-text-danger-accent` | `#e11d48` | — (tokenRefs only, no binding site) |
| `--atom-text-muted` | `#64748b` | — (tokenRefs only, no binding site) |
| `--atom-text-primary` | `#0f172a` | — (tokenRefs only, no binding site) |
| `--atom-text-secondary` | `#334155` | — (tokenRefs only, no binding site) |
| `--atom-typography-xs` | `12px` | — (tokenRefs only, no binding site) |

## `table` Table (데이터 테이블)

Source: `components/ui/Table.tsx` · tokens: **20** · bindings: **4**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-bg-primary` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-bg-secondary` | `#f8fafc` | — (tokenRefs only, no binding site) |
| `--atom-border-subtle` | `#e2e8f0` | — (tokenRefs only, no binding site) |
| `--atom-color-primary` | `#1b64da` | — (tokenRefs only, no binding site) |
| `--atom-duration-fast` | `150ms` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-medium` | `500` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-semibold` | `600` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-200` | `#e2e8f0` | `standard · borderColor` |
| `--atom-palette-gray-50` | `#f8fafc` | `standard · headerBackground` |
| `--atom-radius-lg` | `12px` | `standard · borderRadius` |
| `--atom-radius-md` | `8px` | — (tokenRefs only, no binding site) |
| `--atom-space-1` | `4px` | — (tokenRefs only, no binding site) |
| `--atom-space-2` | `8px` | — (tokenRefs only, no binding site) |
| `--atom-space-3` | `12px` | `standard · cellPadding` |
| `--atom-text-muted` | `#64748b` | — (tokenRefs only, no binding site) |
| `--atom-text-primary` | `#0f172a` | — (tokenRefs only, no binding site) |
| `--atom-text-primary-accent` | `#1b64da` | — (tokenRefs only, no binding site) |
| `--atom-text-secondary` | `#334155` | — (tokenRefs only, no binding site) |
| `--atom-typography-sm` | `14px` | — (tokenRefs only, no binding site) |
| `--atom-typography-xs` | `12px` | — (tokenRefs only, no binding site) |

## `tabs` Tabs (탭 네비게이션)

Source: `components/ui/Tabs.tsx` · tokens: **22** · bindings: **8**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-bg-primary` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-bg-secondary` | `#f8fafc` | — (tokenRefs only, no binding site) |
| `--atom-border-subtle` | `#e2e8f0` | — (tokenRefs only, no binding site) |
| `--atom-color-primary` | `#1b64da` | — (tokenRefs only, no binding site) |
| `--atom-duration-fast` | `150ms` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-medium` | `500` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-semibold` | `600` | — (tokenRefs only, no binding site) |
| `--atom-palette-blue-600` | `#1b64da` | `pills · activeIndicator`, `underlined · activeIndicator`, `underlined · activeText` |
| `--atom-palette-gray-700` | `#334155` | `pills · inactiveText`, `underlined · inactiveText` |
| `--atom-palette-white` | `#ffffff` | `pills · activeText` |
| `--atom-radius-full` | `9999px` | `pills · borderRadius` |
| `--atom-radius-md` | `8px` | — (tokenRefs only, no binding site) |
| `--atom-radius-none` | `0px` | `underlined · borderRadius` |
| `--atom-radius-sm` | `4px` | — (tokenRefs only, no binding site) |
| `--atom-space-1` | `4px` | — (tokenRefs only, no binding site) |
| `--atom-space-3` | `12px` | — (tokenRefs only, no binding site) |
| `--atom-space-4` | `16px` | — (tokenRefs only, no binding site) |
| `--atom-text-muted` | `#64748b` | — (tokenRefs only, no binding site) |
| `--atom-text-on-primary` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-text-primary` | `#0f172a` | — (tokenRefs only, no binding site) |
| `--atom-text-secondary` | `#334155` | — (tokenRefs only, no binding site) |
| `--atom-typography-sm` | `14px` | — (tokenRefs only, no binding site) |

## `text` Text (본문 텍스트)

Source: `components/ui/Typography.tsx` · tokens: **19** · bindings: **1**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-font-weight-bold` | `700` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-semibold` | `600` | — (tokenRefs only, no binding site) |
| `--atom-measure-base` | `65ch` | — (tokenRefs only, no binding site) |
| `--atom-measure-narrow` | `45ch` | — (tokenRefs only, no binding site) |
| `--atom-measure-wide` | `75ch` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-700` | `#334155` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-900` | `#0f172a` | `default · textColor` |
| `--atom-text-inverse` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-text-muted` | `#64748b` | — (tokenRefs only, no binding site) |
| `--atom-text-primary` | `#0f172a` | — (tokenRefs only, no binding site) |
| `--atom-text-secondary` | `#334155` | — (tokenRefs only, no binding site) |
| `--atom-typography-base` | `16px` | — (tokenRefs only, no binding site) |
| `--atom-typography-display-lg` | `clamp(3rem, 2rem + 5vw, 4.5rem)` | — (tokenRefs only, no binding site) |
| `--atom-typography-display-md` | `clamp(2.5rem, 1.75rem + 3.75vw, 3.75rem)` | — (tokenRefs only, no binding site) |
| `--atom-typography-display-sm` | `clamp(2rem, 1.5rem + 2.5vw, 2.75rem)` | — (tokenRefs only, no binding site) |
| `--atom-typography-lg` | `18px` | — (tokenRefs only, no binding site) |
| `--atom-typography-sm` | `14px` | — (tokenRefs only, no binding site) |
| `--atom-typography-xl` | `20px` | — (tokenRefs only, no binding site) |
| `--atom-typography-xs` | `12px` | — (tokenRefs only, no binding site) |

## `textarea` Textarea (다중행 입력)

Source: `components/ui/Textarea.tsx` · tokens: **21** · bindings: **4**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-bg-muted` | `#f1f5f9` | — (tokenRefs only, no binding site) |
| `--atom-bg-primary` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-bg-surface` | `#f8fafc` | — (tokenRefs only, no binding site) |
| `--atom-border-strong` | `#cbd5e1` | — (tokenRefs only, no binding site) |
| `--atom-color-danger` | `#e11d48` | — (tokenRefs only, no binding site) |
| `--atom-color-primary` | `#1b64da` | — (tokenRefs only, no binding site) |
| `--atom-duration-fast` | `150ms` | — (tokenRefs only, no binding site) |
| `--atom-ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-semibold` | `600` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-300` | `#cbd5e1` | `standard · borderColor` |
| `--atom-palette-white` | `#ffffff` | `standard · background` |
| `--atom-radius-md` | `8px` | `standard · borderRadius` |
| `--atom-radius-sm` | `4px` | — (tokenRefs only, no binding site) |
| `--atom-space-1` | `4px` | — (tokenRefs only, no binding site) |
| `--atom-space-3` | `12px` | `standard · padding` |
| `--atom-text-danger-accent` | `#e11d48` | — (tokenRefs only, no binding site) |
| `--atom-text-muted` | `#64748b` | — (tokenRefs only, no binding site) |
| `--atom-text-primary` | `#0f172a` | — (tokenRefs only, no binding site) |
| `--atom-text-secondary` | `#334155` | — (tokenRefs only, no binding site) |
| `--atom-typography-sm` | `14px` | — (tokenRefs only, no binding site) |
| `--atom-typography-xs` | `12px` | — (tokenRefs only, no binding site) |

## `theme-switcher` ThemeSwitcher (theme-switcher)

Source: `components/ui/ThemeSwitcher.tsx` · tokens: **23** · bindings: **25**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-bg-primary` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-border-subtle` | `#e2e8f0` | — (tokenRefs only, no binding site) |
| `--atom-container-full` | `100%` | — (tokenRefs only, no binding site) |
| `--atom-container-lg` | `1024px` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-bold` | `700` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-medium` | `500` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-semibold` | `600` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-200` | `#e2e8f0` | `compact · borderColor`, `default · borderColor`, `dropdown · borderColor`, `floating · borderColor`, `pills · borderColor` |
| `--atom-palette-gray-900` | `#0f172a` | `compact · textColor`, `default · textColor`, `dropdown · textColor`, `floating · textColor`, `pills · textColor` |
| `--atom-palette-white` | `#ffffff` | `compact · background`, `default · background`, `dropdown · background`, `floating · background`, `pills · background` |
| `--atom-radius-full` | `9999px` | — (tokenRefs only, no binding site) |
| `--atom-radius-md` | `8px` | `compact · borderRadius`, `default · borderRadius`, `dropdown · borderRadius`, `floating · borderRadius`, `pills · borderRadius` |
| `--atom-space-1` | `4px` | — (tokenRefs only, no binding site) |
| `--atom-space-1-5` | `6px` | — (tokenRefs only, no binding site) |
| `--atom-space-2` | `8px` | — (tokenRefs only, no binding site) |
| `--atom-space-2-5` | `10px` | — (tokenRefs only, no binding site) |
| `--atom-space-3` | `12px` | — (tokenRefs only, no binding site) |
| `--atom-space-3-5` | `14px` | — (tokenRefs only, no binding site) |
| `--atom-space-4` | `16px` | `compact · padding`, `default · padding`, `dropdown · padding`, `floating · padding`, `pills · padding` |
| `--atom-space-5` | `20px` | — (tokenRefs only, no binding site) |
| `--atom-text-primary` | `#0f172a` | — (tokenRefs only, no binding site) |
| `--atom-typography-sm` | `14px` | — (tokenRefs only, no binding site) |
| `--atom-typography-xs` | `12px` | — (tokenRefs only, no binding site) |

## `toast` Toast (토스트 알림)

Source: `components/ui/Toast.tsx` · tokens: **40** · bindings: **48**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-bg-primary` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-bg-secondary` | `#f8fafc` | — (tokenRefs only, no binding site) |
| `--atom-bg-surface` | `#f8fafc` | — (tokenRefs only, no binding site) |
| `--atom-border-subtle` | `#e2e8f0` | — (tokenRefs only, no binding site) |
| `--atom-color-danger` | `#e11d48` | `danger · iconColor` |
| `--atom-color-primary` | `#1b64da` | `info · iconColor` |
| `--atom-color-success` | `#047857` | `success · iconColor` |
| `--atom-color-warning` | `#b45309` | `warning · iconColor` |
| `--atom-container-full` | `100%` | — (tokenRefs only, no binding site) |
| `--atom-container-lg` | `1024px` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-medium` | `500` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-semibold` | `600` | — (tokenRefs only, no binding site) |
| `--atom-palette-amber-100` | `#fef3c7` | `warning · activeBackground` |
| `--atom-palette-amber-200` | `#fde68a` | `warning · borderColor` |
| `--atom-palette-amber-50` | `#fffbeb` | `warning · hoverBackground` |
| `--atom-palette-blue-100` | `#dbeafe` | `info · activeBackground` |
| `--atom-palette-blue-200` | `#bfdbfe` | `info · borderColor` |
| `--atom-palette-blue-400` | `#60a5fa` | `action · iconColor`, `action-undo · iconColor` |
| `--atom-palette-blue-50` | `#eff6ff` | `info · hoverBackground` |
| `--atom-palette-emerald-100` | `#d1fae5` | `success · activeBackground` |
| `--atom-palette-emerald-200` | `#a7f3d0` | `success · borderColor` |
| `--atom-palette-emerald-50` | `#ecfdf5` | `success · hoverBackground` |
| `--atom-palette-gray-100` | `#f1f5f9` | `action · textColor`, `action-undo · textColor` |
| `--atom-palette-gray-700` | `#334155` | `action · activeBackground`, `action-undo · activeBackground` |
| `--atom-palette-gray-800` | `#1e293b` | `action · borderColor`, `action · hoverBackground`, `action-undo · borderColor`, `action-undo · hoverBackground` |
| `--atom-palette-gray-900` | `#0f172a` | `action · background`, `action-undo · background`, `danger · textColor`, `info · textColor`, `success · textColor`, `warning · textColor` |
| `--atom-palette-rose-100` | `#ffe4e6` | `danger · activeBackground` |
| `--atom-palette-rose-200` | `#fecdd3` | `danger · borderColor` |
| `--atom-palette-rose-50` | `#fff1f2` | `danger · hoverBackground` |
| `--atom-palette-white` | `#ffffff` | `danger · background`, `info · background`, `success · background`, `warning · background` |
| `--atom-radius-lg` | `12px` | — (tokenRefs only, no binding site) |
| `--atom-radius-md` | `8px` | `action · borderRadius`, `action-undo · borderRadius`, `danger · borderRadius`, `info · borderRadius`, `success · borderRadius`, `warning · borderRadius` |
| `--atom-space-1` | `4px` | — (tokenRefs only, no binding site) |
| `--atom-space-2` | `8px` | — (tokenRefs only, no binding site) |
| `--atom-space-3` | `12px` | — (tokenRefs only, no binding site) |
| `--atom-space-4` | `16px` | `action · padding`, `action-undo · padding`, `danger · padding`, `info · padding`, `success · padding`, `warning · padding` |
| `--atom-space-8` | `32px` | — (tokenRefs only, no binding site) |
| `--atom-text-primary` | `#0f172a` | — (tokenRefs only, no binding site) |
| `--atom-typography-sm` | `14px` | — (tokenRefs only, no binding site) |
| `--atom-typography-xs` | `12px` | — (tokenRefs only, no binding site) |

## `toggle-group` ToggleGroup (토글 그룹)

Source: `components/ui/ToggleGroup.tsx` · tokens: **18** · bindings: **1**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-bg-primary` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-bg-secondary` | `#f8fafc` | — (tokenRefs only, no binding site) |
| `--atom-border-subtle` | `#e2e8f0` | — (tokenRefs only, no binding site) |
| `--atom-color-danger` | `#e11d48` | — (tokenRefs only, no binding site) |
| `--atom-color-primary` | `#1b64da` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-semibold` | `600` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-200` | `#e2e8f0` | `default · color` |
| `--atom-radius-md` | `8px` | — (tokenRefs only, no binding site) |
| `--atom-radius-sm` | `4px` | — (tokenRefs only, no binding site) |
| `--atom-space-1` | `4px` | — (tokenRefs only, no binding site) |
| `--atom-space-2` | `8px` | — (tokenRefs only, no binding site) |
| `--atom-space-3` | `12px` | — (tokenRefs only, no binding site) |
| `--atom-text-danger-accent` | `#e11d48` | — (tokenRefs only, no binding site) |
| `--atom-text-muted` | `#64748b` | — (tokenRefs only, no binding site) |
| `--atom-text-primary` | `#0f172a` | — (tokenRefs only, no binding site) |
| `--atom-text-secondary` | `#334155` | — (tokenRefs only, no binding site) |
| `--atom-typography-sm` | `14px` | — (tokenRefs only, no binding site) |
| `--atom-typography-xs` | `12px` | — (tokenRefs only, no binding site) |

## `token-select` TokenSelect (토큰 검색 드롭다운)

Source: `components/ui/TokenSelect.tsx` · tokens: **39** · bindings: **12**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-bg-muted` | `#f1f5f9` | — (tokenRefs only, no binding site) |
| `--atom-bg-primary` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-bg-secondary` | `#f8fafc` | — (tokenRefs only, no binding site) |
| `--atom-border-strong` | `#cbd5e1` | — (tokenRefs only, no binding site) |
| `--atom-border-subtle` | `#e2e8f0` | — (tokenRefs only, no binding site) |
| `--atom-color-danger` | `#e11d48` | — (tokenRefs only, no binding site) |
| `--atom-color-primary` | `#1b64da` | `primary · focusBorderColor`, `subtle-surface · focusBorderColor` |
| `--atom-color-white` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-container-full` | `100%` | — (tokenRefs only, no binding site) |
| `--atom-container-lg` | `1024px` | — (tokenRefs only, no binding site) |
| `--atom-duration-fast` | `150ms` | — (tokenRefs only, no binding site) |
| `--atom-duration-instant` | `100ms` | — (tokenRefs only, no binding site) |
| `--atom-ease-enter` | `cubic-bezier(0, 0, 0.2, 1)` | — (tokenRefs only, no binding site) |
| `--atom-ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | — (tokenRefs only, no binding site) |
| `--atom-font-mono` | `'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-bold` | `700` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-medium` | `500` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-semibold` | `600` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-200` | `#e2e8f0` | `subtle-surface · borderColor` |
| `--atom-palette-gray-300` | `#cbd5e1` | `primary · borderColor` |
| `--atom-palette-gray-50` | `#f8fafc` | `subtle-surface · background` |
| `--atom-palette-gray-800` | `#1e293b` | `subtle-surface · textColor` |
| `--atom-palette-gray-900` | `#0f172a` | `primary · textColor` |
| `--atom-palette-white` | `#ffffff` | `primary · background` |
| `--atom-radius-md` | `8px` | `subtle-surface · borderRadius` |
| `--atom-radius-sm` | `4px` | `primary · borderRadius` |
| `--atom-radius-xs` | `2px` | — (tokenRefs only, no binding site) |
| `--atom-space-1` | `4px` | — (tokenRefs only, no binding site) |
| `--atom-space-1-5` | `6px` | — (tokenRefs only, no binding site) |
| `--atom-space-2` | `8px` | — (tokenRefs only, no binding site) |
| `--atom-space-2-5` | `10px` | `primary · paddingX` |
| `--atom-space-3` | `12px` | `subtle-surface · paddingX` |
| `--atom-space-4` | `16px` | — (tokenRefs only, no binding site) |
| `--atom-text-danger-accent` | `#e11d48` | — (tokenRefs only, no binding site) |
| `--atom-text-muted` | `#64748b` | — (tokenRefs only, no binding site) |
| `--atom-text-primary` | `#0f172a` | — (tokenRefs only, no binding site) |
| `--atom-text-secondary` | `#334155` | — (tokenRefs only, no binding site) |
| `--atom-typography-sm` | `14px` | — (tokenRefs only, no binding site) |
| `--atom-typography-xs` | `12px` | — (tokenRefs only, no binding site) |

## `tooltip` Tooltip (툴팁 말풍선)

Source: `components/ui/Tooltip.tsx` · tokens: **11** · bindings: **6**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-bg-primary` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-border-subtle` | `#e2e8f0` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-medium` | `500` | — (tokenRefs only, no binding site) |
| `--atom-palette-gray-800` | `#1e293b` | `light · textColor` |
| `--atom-palette-gray-900` | `#0f172a` | `default · background` |
| `--atom-palette-white` | `#ffffff` | `default · textColor`, `light · background` |
| `--atom-radius-sm` | `4px` | `default · borderRadius`, `light · borderRadius` |
| `--atom-space-8` | `32px` | — (tokenRefs only, no binding site) |
| `--atom-text-inverse` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-text-primary` | `#0f172a` | — (tokenRefs only, no binding site) |
| `--atom-typography-xs` | `12px` | — (tokenRefs only, no binding site) |

## `tree` Tree View (트리 뷰)

Source: `components/ui/Tree.tsx` · tokens: **27** · bindings: **14**

| Token | Value | Where used (variant · property) |
|---|---|---|
| `--atom-bg-primary` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-bg-secondary` | `#f8fafc` | — (tokenRefs only, no binding site) |
| `--atom-border-strong` | `#cbd5e1` | — (tokenRefs only, no binding site) |
| `--atom-border-subtle` | `#e2e8f0` | — (tokenRefs only, no binding site) |
| `--atom-color-primary` | `#1b64da` | `explorer · activeText` |
| `--atom-color-primary-hover` | `#1d4ed8` | — (tokenRefs only, no binding site) |
| `--atom-duration-fast` | `150ms` | — (tokenRefs only, no binding site) |
| `--atom-ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | — (tokenRefs only, no binding site) |
| `--atom-font-mono` | `'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace` | — (tokenRefs only, no binding site) |
| `--atom-font-weight-semibold` | `600` | — (tokenRefs only, no binding site) |
| `--atom-palette-blue-50` | `#eff6ff` | `explorer · activeBackground` |
| `--atom-palette-blue-600` | `#1b64da` | `dark-sidebar · activeBackground` |
| `--atom-palette-gray-200` | `#e2e8f0` | `dark-sidebar · textColor`, `explorer · borderColor` |
| `--atom-palette-gray-800` | `#1e293b` | `dark-sidebar · borderColor`, `explorer · textColor` |
| `--atom-palette-gray-900` | `#0f172a` | `dark-sidebar · background` |
| `--atom-palette-white` | `#ffffff` | `dark-sidebar · activeText`, `explorer · background` |
| `--atom-radius-md` | `8px` | `dark-sidebar · borderRadius`, `explorer · borderRadius` |
| `--atom-radius-sm` | `4px` | — (tokenRefs only, no binding site) |
| `--atom-space-1-5` | `6px` | — (tokenRefs only, no binding site) |
| `--atom-space-2` | `8px` | — (tokenRefs only, no binding site) |
| `--atom-space-3` | `12px` | `dark-sidebar · padding`, `explorer · padding` |
| `--atom-space-5` | `20px` | — (tokenRefs only, no binding site) |
| `--atom-text-muted` | `#64748b` | — (tokenRefs only, no binding site) |
| `--atom-text-on-primary` | `#ffffff` | — (tokenRefs only, no binding site) |
| `--atom-text-primary` | `#0f172a` | — (tokenRefs only, no binding site) |
| `--atom-typography-sm` | `14px` | — (tokenRefs only, no binding site) |
| `--atom-typography-xs` | `12px` | — (tokenRefs only, no binding site) |
