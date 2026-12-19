# 토큰 명명·티어·스케일 감사 (2026-12-16)

전체 147개. 티어는 palette(원시) → theme.semantic → components 변수로
3계층이 유지되고, semantic은 전부 `{palette.…}` 참조라 값 중복은 없다.
아래 명명 항목은 **결정 필요**이며, 이 문서에서 이름을 바꾸지 않았다.
대비 항목은 2026-12-16 오너 승인으로 적용 완료됐다
(`docs/primary-contrast-options.md` 참고).

## 대비 (흰 글자 `--atom-text-on-primary` on 채움 색상)

`tokens --contrast`가 이제 primary만이 아니라 채움 색상 4종을 모두 감사한다.

| 배경 | 이전 | 현재 (적용 완료) | 대비 |
|---|---|---|---|
| primary | blue.500 #3182f6, 3.71:1 미달 | blue.600 #1b64da | 5.41:1 AA |
| success | emerald.500 #10b981, 2.54:1 미달 | emerald.700 #047857 | 5.48:1 AA |
| danger | rose.500 #ef4444, 3.76:1 미달 | rose.600 #e11d48 | 4.70:1 AA |
| warning | amber.500 #f59e0b, 2.15:1 미달 | amber.700 #b45309 | 5.02:1 AA |

선택지 (a) semantic 승격(hover는 한 단계 더)을 오너가 승인해 적용했다.

본문 텍스트 쌍은 전부 AA 통과 (muted on primary 4.76:1이 가장 낮음).

## 명명 불일치 (rename은 breaking이라 결정 필요)

- semantic 접두사 혼재: `--atom-color-primary` vs `--atom-bg-*` /
  `--atom-text-*` / `--atom-border-*`. 하나로 통일하면 소비자 CSS가 깨진다.
- 타이포: 크기만 `--atom-typography-*`, 패밀리·무게·스케일은 `--atom-font-*`.
- 간격: 그룹은 `spacing`인데 변수는 `--atom-space-*`.
- `danger`(토큰) vs `destructive`(CSS 클래스 별칭) 이중 명칭.
- `text.onPrimary`와 `text.inverse`가 둘 다 neutral.white로 중복.
- `container.*`와 `breakpoint.*`가 같은 값(640/768/1024/1280/1536) 중복 보유.

## 스케일

- 간격: 4pt 기반(4·6·8·10·12·14·16·20·24·32·40·48·64). 6 이후 반 단계가
  없고 7·9·11이 비어 있어 큰 간격은 점프가 크다. 생성기가 반 단계(1-5 등)를 뒤로 정렬해 파일 순서가 수치순과 다름.
- 타이포 크기: 12·14·16·18·20·24·30·36 (대략 1.2배). 단
  `font.title-1`은 스케일에 없는 28px 원시값, `font.display` 무게는
  토큰에 없는 800 원시값이라 참조로 못 바꾼다. `size.2xl`(24) 추가 또는
  title-1을 24/30으로 맞추는 결정 필요.
- `font.body-1`이 base(16)가 아닌 sm(14)이라 이름과 기준이 어긋난다.
- radius: 0·2·4·8·12·16·24·9999, xl→2xl 점프만 큼.
- 팔레트 단계: gray만 950 보유, 나머지는 50–900. neutral은 white/black만.

## 미사용 18개 (`docs/token-cleanup.md`, 재생성함)

- breakpoint 5개는 미디어쿼리에 `var()`를 못 써서 참조 0으로 잡히지만
  반응형 기준값 문서화용이라 삭제 대상이 아니다.
- typography xl–4xl, font title 1–3, weight-regular, space 1-5/3-5/10,
  bg-muted, container-full: 스케일 완성도용이라 유지가 기본값.
  지우면 공개 API 축소라 오너 결정 후에만.

## 기타

- `tokens.json` version은 package 버전과 동기화됨 (bump-version이 함께 갱신, tests/tokensVersionSync.test.ts 가드).
- shadow 토큰 설명은 flat 정책에 맞게 오버레이 전용으로 수정함 (값 불변).
