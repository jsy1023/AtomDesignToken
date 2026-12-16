export type RoleLocale = 'ko' | 'en' | 'ja';

export interface RoleGuide {
  id: string;
  title: Record<RoleLocale, string>;
  summary: Record<RoleLocale, string>;
  steps: Record<RoleLocale, string[]>;
}

export const ROLE_GUIDES: RoleGuide[] = [
  {
    id: 'designer',
    title: { ko: '디자이너로 시작하기', en: 'Start as a designer', ja: 'デザイナーとして始める' },
    summary: {
      ko: 'Figma에서 등록된 컴포넌트 규칙대로 디자인합니다. 토큰을 바꾸면 코드와 Figma가 함께 따라갑니다.',
      en: 'Design in Figma with registered component rules. Change a token and code and Figma follow together.',
      ja: 'Figmaで登録済みコンポーネントの規則どおりにデザインします。トークンを変えればコードとFigmaが一緒に追随します。',
    },
    steps: {
      ko: [
        'Figma 플러그인에서 manifest를 Pull해 컴포넌트와 변수를 동기화하세요.',
        'Plan 탭에서 템플릿(login, settings, list-detail 등)을 불러와 화면을 조립하세요.',
        '색상·간격은 토큰 변수만 사용하세요. 임의 값은 drift 검사에서 걸립니다.',
        'Drift 탭으로 코드와 어긋난 부분을 확인하고, 어느 쪽을 기준으로 할지 정하세요.',
      ],
      en: [
        'Pull the manifest in the Figma plugin to sync components and variables.',
        'Load a template (login, settings, list-detail) in the Plan tab and assemble the screen.',
        'Use token variables only for color and spacing; raw values are caught by drift checks.',
        'Use the Drift tab to see where Figma and code diverge, then choose the source of truth.',
      ],
      ja: [
        'FigmaプラグインでmanifestをPullし、コンポーネントと変数を同期してください。',
        'Planタブでテンプレート（login、settings、list-detail）を読み込み、画面を組み立ててください。',
        '色と間隔はトークン変数のみ使用してください。任意の値はdrift検査で検出されます。',
        'Driftタブでコードとのずれを確認し、どちらを基準にするか決めてください。',
      ],
    },
  },
  {
    id: 'developer',
    title: { ko: '개발자로 시작하기', en: 'Start as a developer', ja: '開発者として始める' },
    summary: {
      ko: 'CLI로 토큰·컴포넌트·템플릿을 설치하고, AI 지시문이 규칙을 강제합니다.',
      en: 'Install tokens, components, and templates with the CLI; generated AI instructions enforce the rules.',
      ja: 'CLIでトークン・コンポーネント・テンプレートを入れ、生成されたAI指示が規則を守らせます。',
    },
    steps: {
      ko: [
        'npx atomsystem init --tailwind 또는 --no-tailwind로 스타일 방식을 고르세요.',
        'npx atomsystem add button card처럼 필요한 컴포넌트만 복사하세요.',
        'templates/*.template.json을 시작점으로 plan --check로 검증하세요.',
        'plan --code로 React 코드를 생성하고, manifest --check를 CI에 넣으세요.',
      ],
      en: [
        'Choose styling with npx atomsystem init --tailwind or --no-tailwind.',
        'Copy only what you need, e.g. npx atomsystem add button card.',
        'Start from templates/*.template.json and validate with plan --check.',
        'Generate React with plan --code and put manifest --check in CI.',
      ],
      ja: [
        'npx atomsystem init --tailwind または --no-tailwind で方式を選んでください。',
        'npx atomsystem add button card のように必要な分だけコピーしてください。',
        'templates/*.template.json を起点に plan --check で検証してください。',
        'plan --code でReactを生成し、manifest --check をCIに入れてください。',
      ],
    },
  },
  {
    id: 'non-designer',
    title: { ko: '비디자이너로 시작하기', en: 'Start without design experience', ja: 'デザイン未経験で始める' },
    summary: {
      ko: '대화로 화면을 만들면 시스템이 등록된 컴포넌트와 토큰만으로 조립합니다. 규칙 밖 디자인은 자동으로 걸러집니다.',
      en: 'Describe a screen in conversation; the system assembles it from registered components and tokens only. Off-system design is rejected automatically.',
      ja: '会話で画面を伝えれば、登録済みコンポーネントとトークンだけで組み立てます。規則外のデザインは自動で弾かれます。',
    },
    steps: {
      ko: [
        '원하는 화면을 말하세요. 예: "로그인 화면 만들어줘".',
        'AI가 login 템플릿을 기반으로 plan을 만들고 검증합니다.',
        '오류가 나오면 제안(did-you-mean)을 보고 고르거나 다시 말하세요.',
        '통과한 plan은 Figma 조립이나 React 코드로 바로 이어집니다.',
      ],
      en: [
        'Say the screen you want, e.g. "make a login screen".',
        'The AI builds a plan from the login template and validates it.',
        'If errors appear, pick from the suggestions or rephrase.',
        'A passing plan goes straight to Figma assembly or React code.',
      ],
      ja: [
        '欲しい画面を伝えてください。例:「ログイン画面を作って」。',
        'AIがloginテンプレートを基にplanを作り検証します。',
        'エラーが出たら提案から選ぶか、言い直してください。',
        '通ったplanはFigma組み立てやReactコードへ直結します。',
      ],
    },
  },
];

