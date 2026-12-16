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

## 리포트

```bash
npx atomsystem feedback --report judgments.json
npx atomsystem feedback --report judgments.json --threshold=3 --json
```

반복 신호(기본 임계값 2회)만 규칙 개선 제안으로 올라온다:

- 같은 반려 사유 반복 → AI 지시문/템플릿 규칙에 명시 제안
- 특정 컴포넌트 반려 > 승인 → 기본 variant/토큰 바인딩 재검토
- 특정 토큰이 반려 디자인에 반복 등장 → 값/용도 재검토
- 검증 오류가 있어도 반복 승인 → 규칙 완화/자동 수정 후보
- 검증 오류와 함께 반복 반려 → 지시문에 예방 규칙 추가

제안은 보고만 하고 자동 적용하지 않는다. 규칙 변경은 사람이 검토한 뒤
지시문·템플릿·컴포넌트 기본값에 반영한다.
