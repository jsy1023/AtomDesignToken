# 목적 기반 시작 레시피

컴포넌트 이름을 몰라도 만들 화면의 목적으로 시작합니다. 각 레시피는
검증된 템플릿 하나와 연결되어 있고, 필요한 컴포넌트 목록은
`atom.manifest.json`의 템플릿 참조에서 가져오므로 등록되지 않은
컴포넌트가 섞이지 않습니다.

## 사용법

```bash
npx atomsystem recipe                 # 레시피 목록
npx atomsystem recipe login           # 상세: 목적, 컴포넌트, 템플릿, 다음 명령
npx atomsystem recipe 로그인           # 목적 단어로도 조회 가능
npx atomsystem recipe login --json    # AI·스크립트용 JSON
npx atomsystem recipe login --apply   # 컴포넌트 설치 + 템플릿 복사
```

적용은 기존 파일을 덮어쓰지 않습니다. 패키지 버전으로 교체하려면
`--force`를 붙입니다. 적용 후에는 템플릿으로 코드를 생성하고 검증합니다.

```bash
npx atomsystem plan --code templates/login.template.json
npx atomsystem plan --check templates/login.template.json
npx atomsystem check
```

## 레시피

| id | 목적 | 템플릿 |
|---|---|---|
| `login` | 로그인 화면 | `templates/login.template.json` |
| `admin-list` | 관리자 목록·상세 | `templates/list-detail.template.json` |
| `settings` | 설정 화면 | `templates/settings.template.json` |
| `dashboard` | 대시보드 | `templates/dashboard.template.json` |
| `mobile-list` | 모바일 목록 | `templates/mobile-list.template.json` |
| `mobile-detail` | 모바일 상세·폼 | `templates/mobile-detail-form.template.json` |
