# 판정 피드백 루프 (Judgment Feedback)

검증(plan --check)은 통과/실패에서 끝나고 배우지 않는다. 사람이 생성된
디자인을 승인·반려한 **이유**가 규칙 개선으로 돌아오는 구조가 이 루프다.

## 판정 기록 형식

```json
[
  {
    "subject": "mobile-list v1",
    "decision": "reject",
    "reasons": ["spacing-too-tight"],
    "components": ["card"],
    "tokens": ["--atom-space-2"],
    "note": "카드 간격이 답답함"
  },
  { "subject": "login v1", "decision": "approve", "components": ["card", "button"] }
]
```

- `subject` (필수): 판정 대상 이름
- `decision` (필수): `approve` | `reject`
- `reasons`: 반려 사유 태그 (자유 문자열, 일관되게 쓸수록 집계가 정확해짐)
- `components` / `tokens`: 디자인에 관여한 등록 id
- `errorCodes`: 판정 시점에 있던 검증 오류 코드
- `note`: 자유 메모

## MCP로 기록·조회

판정은 프로젝트 로컬 로그 `.atomsystem/judgments.json`에 누적된다.
MCP 툴 두 종이 이 로그를 쓴다(쓰기는 프로젝트 루트 안으로 제한,
심링크 이탈 거부, 깨진 로그는 덮어쓰지 않음):

- `record_judgment` — `subject`, `decision(approve|reject)`,
  `reasons[]`, `components[]`, `tokens[]`, `errorCodes[]`, `note`를
  기록하고 집계 리포트를 함께 반환한다. 기록 시각(`recordedAt`)이
  자동으로 붙는다.
- `get_feedback_report` — 누적 로그를 집계해 승인율·반려 사유·규칙
  개선 제안을 반환한다(`threshold` 옵션, 기본 2).

## 로컬 스튜디오 API로 기록·조회

로컬 스튜디오(`npx atomsystem studio`, localhost 전용)도 같은 로그를
쓴다:

- `GET /api/studio/feedback?threshold=2` — 누적 판정 목록과 집계
  리포트(`report`, `lines`)를 반환한다. 로그가 없으면 만들지 않고
  `exists: false`로 정직하게 보고한다. `threshold`가 1 이상의 정수가
  아니면 기본값으로 조용히 바꾸지 않고 400으로 거부한다.
- `POST /api/studio/feedback` — `record_judgment`와 같은 필드
  (`subject`, `decision`, `reasons[]`, `components[]`, `tokens[]`,
  `errorCodes[]`, `note`)를 받아 한 건을 추가하고 갱신된 리포트를
  반환한다. 파일 쓰기 엔드포인트라 localhost Origin이 필요하고,
  유효하지 않은 판정이나 깨진 기존 로그는 400으로 거부하며
  덮어쓰지 않는다.

스튜디오 화면에서도 바로 판정할 수 있다:

- Gateway Hub의 **판정 피드백** 패널 — 대상·사유 태그(쉼표 구분)·메모를
  입력하고 승인/반려를 누르면 기록되고, 누적 승인율·반려 사유·규칙 개선
  제안이 아래에 표시된다.
- 내장 fallback UI의 **템플릿 & Composition Plan** 탭 — 템플릿을 plan으로
  불러오면 판정 대상이 자동으로 채워지고, 마지막 검증의 오류 코드와 plan
  안의 컴포넌트 id가 판정에 함께 실린다.

## 리포트

```bash
npx atomsystem feedback --report judgments.json
npx atomsystem feedback --report judgments.json --threshold=3 --json
cat judgments.json | npx atomsystem feedback --report - --json
```

`--report=<file>` 등호형도 되고, `-`는 stdin에서 판정 JSON을 읽는다
(`plan --check -`와 같은 관례). 컴포넌트 스펙 제출도 마찬가지다:
`cat rating-chip.atom.json | npx atomsystem submit -`.

반복 신호(기본 임계값 2회)만 규칙 개선 제안으로 올라온다:

- 같은 반려 사유 반복 → AI 지시문/템플릿 규칙에 명시 제안
- 특정 컴포넌트 반려 > 승인 → 기본 variant/토큰 바인딩 재검토
- 특정 토큰이 반려 디자인에 반복 등장 → 값/용도 재검토
- 검증 오류가 있어도 반복 승인 → 규칙 완화/자동 수정 후보
- 검증 오류와 함께 반복 반려 → 지시문에 예방 규칙 추가

제안은 보고만 하고 자동 적용하지 않는다. 규칙 변경은 사람이 검토한 뒤
지시문·템플릿·컴포넌트 기본값에 반영한다.
