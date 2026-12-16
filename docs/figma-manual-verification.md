# Figma 수동 검증 가이드

자동 테스트는 manifest 검증, 동기화 계획, composition plan 검증, drift 판정을
검증하지만 실제 Figma 문서 안에서 노드 정체성·인스턴스·Variable 바인딩이
유지되는지는 검증하지 못한다. 이 가이드는 그 마지막 구간을 사람이 한 번씩
확인하기 위한 체크리스트다. **운영 파일이 아닌 복제본/테스트 파일에서 실행한다.**

## 준비

1. 저장소 루트에서 의존성과 플러그인을 빌드한다.

   ```bash
   npm install
   npm --prefix packages/figma-plugin install
   npm --prefix packages/figma-plugin run build
   npm --prefix packages/figma-plugin run typecheck
   ```

2. 로컬 스튜디오를 실행하고 브라우저에서 열리는지 확인한다.

   ```bash
   npx atomsystem studio
   # 기본 주소: http://localhost:4000
   ```

3. Figma 데스크톱 앱에서 테스트 파일을 열고
   **Plugins → Development → Import plugin from manifest…**로
   `packages/figma-plugin/manifest.json`을 선택한다.
4. 플러그인을 실행한 뒤 **Sync** 탭에서
   **⬇ Local Studio에서 불러오기 (Pull)**를 누른다.
   - 기대 결과: 연결 배지가 바뀌고 로그에 manifest의 컴포넌트·토큰 개수가
     표시된다.
   - Plan/Drift 탭 배지가 `manifest 없음`이 아니어야 한다.
   - manifest drift 경고가 나오면 먼저 코드 쪽에서
     `npx atomsystem manifest --check`를 통과시킨 뒤 다시 Pull한다.

각 시나리오마다 아래 기록 양식을 복사해 남긴다. 실패하면 플러그인 하단 로그,
해당 노드 이름, 재현 순서를 함께 기록한다.

```text
날짜/검증자:
저장소 커밋:
Figma 파일/페이지:
시나리오:
기대 결과와 실제 결과:
스크린샷 또는 로그:
판정: 통과 / 실패 / 보류
```

## 1. Variables 최초 동기화와 재동기화

1. **Tokens** 탭에서 **Variables 동기화**를 누른다.
2. Figma Variables 패널에서 AtomSystem 토큰이 생성됐는지 확인한다.
3. 같은 버튼을 한 번 더 누른다.

기대 결과:

- 두 번째 실행에서 같은 이름의 Variable이 중복 생성되지 않는다.
- semantic 토큰이 palette 토큰을 alias로 참조한다.
- 테마 모드를 등록한 경우 모드별 값이 서로 섞이지 않는다.

## 2. Button 최초 동기화, 인스턴스, 토큰 값 변경

1. **Components** 탭에서 Button을 선택하고
   **📦 이 컴포넌트의 전체 Variant 세트 생성**을 누른다.
2. `AtomSystem / Button` 세트가 하나만 생겼는지 확인하고, primary variant의
   인스턴스를 캔버스에 배치한다. 인스턴스를 detach하지 않는다.
3. 세트와 variant의 이름/위치를 기록한다.
4. 스튜디오에서 `palette.color.blue.500` 값을 눈에 띄게 바꾸고 저장한다.
   검증이 끝나면 원래 값으로 되돌릴 수 있게 기존 값을 기록해 둔다.
5. 플러그인에서 Pull한 뒤 Button 전체 Variant 세트 생성을 다시 실행한다.

기대 결과:

- 로그가 Button을 새로 만든 것이 아니라 갱신/변경으로 보고한다.
- `AtomSystem / Button` 세트가 중복되지 않고 기존 세트·variant가 유지된다.
- 배치해 둔 인스턴스가 detach 없이 새 primary 색상을 표시한다.
- 토큰 값을 원래대로 되돌리고 재동기화하면 인스턴스도 원래 색상으로 돌아온다.

자세한 자동 검증 범위는 `docs/button-vertical-slice.md`를 참고한다.

## 3. 컨테이너 slot host 생성

1. **Components** 탭에서 Card 또는 Container 전체 Variant 세트를 생성한다.
2. 각 variant 내부를 열어 `slot:default`라는 이름의 빈 auto-layout 프레임이
   있는지 확인한다.
3. 같은 동기화를 한 번 더 실행한다.

기대 결과:

- variant마다 `slot:default`가 하나씩만 있다.
- 재동기화해도 slot host가 중복 생성되지 않는다.
- Button/Badge 같은 leaf 컴포넌트에는 불필요한 slot host가 생기지 않는다.

## 4. Composition Plan 검증과 조립

1. Plan에 필요한 컴포넌트(container, card, badge, input, button 등)를 먼저
   동기화한다.
2. **Plan** 탭에서 **예시 불러오기 → 검증하기**를 누른다.
3. 검증 보고서에서 노드 수, 사용 컴포넌트·토큰, 누락 컴포넌트를 확인한다.
4. 누락이 없을 때만 **조립하기**가 활성화되는지 확인하고 실행한다.
5. 생성된 결과가 자유 레이어 모음이 아니라 동기화된 컴포넌트 인스턴스들로
   구성됐는지, 텍스트와 variant가 plan과 같은지 확인한다.
6. **slot 예시**도 같은 순서로 검증·조립한다.

기대 결과:

- 자식이 가능한 경우 인스턴스 안 `slot:default`에 배치된다.
- slot host가 없으면 경고와 함께 wrapper 프레임으로 폴백한다.
- 조립 후 plan JSON을 한 글자라도 수정하면 **조립하기**가 비활성화되고
  재검증을 요구한다.

## 5. 잘못된 Plan의 원자적 거부

아래 중 하나를 plan에 넣어 검증한다.

- 등록되지 않은 컴포넌트(예: `fancy-hero`)
- raw 색상/길이(예: `#ff0000`, `16px`)
- `style` 또는 임의 `className`
- 아직 동기화하지 않은 등록 컴포넌트

기대 결과:

- 오류마다 경로·코드·수정 제안이 표시된다.
- **조립하기**가 활성화되지 않는다.
- 캔버스에 부분 결과나 대체 자유 레이어가 생성되지 않는다.

## 6. 템플릿을 시작 Plan으로 사용

1. Pull 후 **Plan** 탭의 템플릿 선택에서 `dashboard`, `mobile-list` 등
   manifest 템플릿을 고른다.
2. **템플릿 불러오기 → 검증하기**를 실행한다.
3. 보고서의 사용 컴포넌트 중 미동기화 항목이 있으면 해당 컴포넌트만
   동기화한 뒤 다시 검증한다.
4. 통과하면 조립하고 템플릿 구조와 비교한다.

기대 결과: 템플릿이 별도 변환 없이 유효한 composition plan으로 검증되고,
필요한 컴포넌트가 모두 있을 때만 조립된다.

## 7. Drift 검사는 읽기 전용

1. 동기화된 컴포넌트 세트 하나의 이름을 Figma에서 임의로 바꾼다.
2. **Drift** 탭에서 **🧭 drift 검사하기 (읽기 전용)**를 누른다.
3. 보고서에서 해당 항목이 `figma-renamed`로 표시되는지 확인한다.
4. 이름을 원래대로 돌리고 다시 검사한다.
5. 가능하면 코드 쪽 토큰 값을 바꾼 뒤 Pull하고, 재동기화 전에 drift를
   검사해 `code-changed`가 표시되는지도 확인한다.

기대 결과:

- drift 검사를 실행해도 노드·Variable·이름이 바뀌지 않는다.
- Figma 쪽 변경이 코드 변경보다 먼저/명확히 보고된다.
- slot host가 없는 구버전 동기화 노드는 slot host 누락이 보고되고,
  재동기화 후에는 누락 보고가 사라진다.

자세한 상태 정의는 `docs/figma-drift.md`를 참고한다.

## 8. 일괄 동기화 진행률과 실패 격리

1. **Sync** 탭에서 여러 컴포넌트를 선택한다.
2. **🚀 선택한 컴포넌트 전체 DOM 캡처 & 피그마 생성**을 실행한다.
3. 진행 문구와 진행 바가 `완료/전체 (퍼센트)` 형태로 갱신되는지 본다.
4. 완료 로그에서 생성·갱신·변경없음 개수를 기록한다.
5. 같은 선택으로 한 번 더 실행한다.

기대 결과:

- 진행률이 중간에 멈춘 것처럼 보이지 않고 완료 상태까지 도달한다.
- 두 번째 실행에서 세트가 중복 생성되지 않는다.
- 특정 컴포넌트 캡처가 실패해도 나머지 항목은 계속 처리되고, 실패 항목이
  로그/요약에 남는다.

## 완료 판정

아래를 모두 만족하면 실제 Figma 구간을 통과로 기록한다.

- [ ] Variables와 컴포넌트 재동기화 시 중복이 없다.
- [ ] 토큰 값 변경이 기존 인스턴스에 detach 없이 반영된다.
- [ ] slot host가 variant마다 하나씩 생성되고 재동기화해도 중복되지 않는다.
- [ ] 유효한 plan/템플릿이 인스턴스 중심으로 조립된다.
- [ ] 잘못된 plan과 미동기화 컴포넌트는 아무것도 만들지 않고 거부된다.
- [ ] drift 검사가 변경 사항을 보고만 하고 문서를 수정하지 않는다.
- [ ] 일괄 동기화 진행률과 완료 요약이 실제 결과와 일치한다.

실패 항목은 자동 테스트가 통과했다는 이유로 통과 처리하지 않는다. 실패한
시나리오, 플러그인 로그, 노드 이름, 재현 순서를 이슈나 작업 기록에 남긴다.
