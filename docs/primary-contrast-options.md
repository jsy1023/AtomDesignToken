# 채움 색상 대비 (2026-12-16 적용 완료)

흰 글자(`--atom-text-on-primary`)를 얹는 채움 색상 4종이 모두 WCAG AA(4.5:1)에
미달이라, 오너 승인으로 semantic 토큰을 같은 팔레트의 진한 단계로 승격했어요.
hover는 한 단계 더 진하게 이동했어요.

| 역할 | 이전 | 현재 | 대비 (흰 글자) | hover |
|---|---|---|---|---|
| primary | blue.500 #3182f6 (3.71:1) | **blue.600 #1b64da** | **5.41:1 AA** | blue.700 #1d4ed8 |
| success | emerald.500 #10b981 (2.54:1) | **emerald.700 #047857** | **5.48:1 AA** | emerald.800 #065f46 |
| danger | rose.500 #ef4444 (3.76:1) | **rose.600 #e11d48** | **4.70:1 AA** | rose.700 #be123c |
| warning | amber.500 #f59e0b (2.15:1) | **amber.700 #b45309** | **5.02:1 AA** | amber.800 #92400e |

- `npx atomsystem tokens --contrast`로 언제든 다시 감사할 수 있어요 (10쌍 전부 AA).
- `npx atomsystem tokens --contrast-options`는 primary 단계별 대비를 보여줘요.
- 코어 테마 프리셋(ocean-blue 등)의 상태 색상과, primary가 위 색상인 프리셋
  (warm-orange·emerald-eco·sunset-rose)도 같은 단계로 맞췄어요. 타사 브랜드
  프리셋(awesome design-md 유래)은 원본 스펙이라 바꾸지 않았어요.
- 링크·활성 탭처럼 primary를 글자색으로 쓰는 곳도 같이 진해졌어요 (흰 배경
  기준 5.41:1로 오히려 AA를 통과해요).
