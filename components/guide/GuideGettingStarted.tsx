'use client';

import React, { useState } from 'react';
import { Link } from '@/i18n/routing';
import { useI18n } from '@/lib/i18n';
import {
  Badge,
  Button,
  TabsList,
  TabsTrigger,
  TabsContent,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui';
import { CodeHighlight } from '@/components/common/CodeHighlight';
import { SEARCH_COMPONENTS } from '@/lib/data/siteSearchIndex';
import {
  Terminal,
  Copy,
  Check,
  Package,
  FolderCode,
  ArrowRight,
  Sparkles,
} from 'lucide-react';

const CLI_COMMANDS = [
  {
    cmd: 'npx atomsystem init [--preset=minimal|mobile|dashboard] [--components=button,input]',
    desc: {
      ko: '프로젝트에 AI 지침(AGENTS.md, CLAUDE.md, .cursorrules), W3C 토큰(tokens/tokens.json), CSS(css/atom-ui.css)를 일괄 생성합니다.',
      en: 'Provisions AI rules (AGENTS.md, CLAUDE.md, .cursorrules), W3C tokens (tokens/tokens.json), and CSS (css/atom-ui.css).',
      ja: 'AI規約（AGENTS.md、CLAUDE.md、.cursorrules）、W3Cトークン（tokens/tokens.json）、CSS（css/atom-ui.css）を一括生成します。',
    },
  },
  {
    cmd: 'npx atomsystem add <name>',
    desc: {
      ko: 'button, modal, realtime-chart 등 원하는 컴포넌트나 블록 소스를 내 프로젝트(components/ui, blocks)로 복사합니다.',
      en: 'Copies component or block source code (e.g. button, modal, realtime-chart) directly into your project.',
      ja: 'button、modal、realtime-chartなどのコンポーネントやブロックのソースをプロジェクトに直接コピーします。',
    },
  },
  {
    cmd: 'npx atomsystem list',
    desc: {
      ko: `add 명령어로 추가 가능한 전체 UI 컴포넌트(${SEARCH_COMPONENTS.length}종)와 디자인 블록(7종) 목록을 출력합니다.`,
      en: `Lists all ${SEARCH_COMPONENTS.length} UI components and 7 design blocks available via \`add\`.`,
      ja: `addコマンドで追加可能な全UIコンポーネント（${SEARCH_COMPONENTS.length}種）とデザインブロック（7種）を一覧表示します。`,
    },
  },
  {
    cmd: 'npx atomsystem studio',
    desc: {
      ko: '로컬 웹 GUI 스튜디오(http://localhost:4000)를 열어 색상·곡률·컴포넌트 변형을 시각적으로 편집하고 즉시 저장합니다.',
      en: 'Launches the local web GUI Studio (http://localhost:4000) to visually edit colors, radius, and component variants.',
      ja: 'ローカルWeb GUI Studio（http://localhost:4000）を起動し、色・角丸・コンポーネント変数を視覚的に編集・保存します。',
    },
  },
  {
    cmd: 'npx atomsystem theme [id]',
    desc: {
      ko: '프리셋 테마 목록(--list)을 확인하거나 프로젝트 전체 테마를 즉시 전환(--set=<id>)합니다.',
      en: 'Lists preset themes (--list) or switches the active project theme (--set=<id>).',
      ja: 'プリセットテーマ一覧（--list）を確認したり、プロジェクト全体のテーマを即時切り替え（--set=<id>）ます。',
    },
  },
  {
    cmd: 'npx atomsystem refactor [--fix]',
    desc: {
      // atom-ignore-next-line
      ko: '기존 코드의 #HEX, text-blue-500, p-[13px] 하드코딩을 스캔하고 --fix 옵션으로 시맨틱 토큰으로 자동 치환합니다.',
      en: 'Scans hardcoded #HEX, Tailwind colors, and arbitrary px values; auto-replaces with semantic tokens using `--fix`.',
      ja: '既存コードの#HEXやTailwindカラー、任意のpxハードコードをスキャンし、`--fix`でセマンティックトークンへ自動置換します。',
    },
  },
  {
    cmd: 'npx atomsystem analyze [--import]',
    desc: {
      ko: '기존 프로젝트 코드를 분석해 브랜드 컬러와 컴포넌트 후보를 추출하고 스튜디오 SSOT에 반영합니다.',
      en: 'Analyzes an existing codebase to extract brand colors and component candidates into Studio SSOT.',
      ja: '既存プロジェクトを解析してブランドカラーとコンポーネント候補を抽出し、Studio SSOTへ取り込みます。',
    },
  },
  {
    cmd: 'npx atomsystem build:tokens',
    desc: {
      ko: 'tokens/tokens.json을 0KB 제로 런타임 CSS(css/atom-ui.css)로 재컴파일합니다.',
      en: 'Compiles tokens/tokens.json into zero-runtime css/atom-ui.css.',
      ja: 'tokens/tokens.jsonをゼロランタイムCSS（css/atom-ui.css）へ再コンパイルします。',
    },
  },
  {
    cmd: 'npx atomsystem sync',
    desc: {
      ko: 'components/ui/*.tsx 파일을 스캔해 토큰 레지스트리와 CSS를 최신 상태로 동기화합니다.',
      en: 'Scans components/ui/*.tsx and synchronizes the token registry and CSS.',
      ja: 'components/ui/*.tsxをスキャンし、トークンレジストリとCSSを最新状態に同期します。',
    },
  },
  {
    cmd: 'npx atomsystem skill install',
    desc: {
      ko: 'Cursor, Claude Code, Antigravity용 AI Agent Skill 및 규칙 파일만 최신 버전으로 설치합니다.',
      en: 'Installs or updates AI Agent Skills and rule files for Cursor, Claude Code, and Antigravity.',
      ja: 'Cursor、Claude Code、Antigravity向けのAI Agent Skillと規約ファイルのみを最新版でインストールします。',
    },
  },
  {
    cmd: 'npx atomsystem check manifest',
    desc: {
      ko: '토큰·컴포넌트·템플릿 계약(atom.manifest.json)을 생성하거나 drift를 검사합니다.',
      en: 'Generates or checks the token/component/template contract (atom.manifest.json) for drift.',
      ja: 'トークン・コンポーネント・テンプレート契約（atom.manifest.json）を生成・drift検査します。',
    },
  },
  {
    cmd: 'npx atomsystem plan --check <file>',
    desc: {
      ko: 'AI가 만든 composition plan을 등록 컴포넌트·토큰 규칙으로 검증합니다. --fix 자동수정, --code React 생성, --figma 조립 dry-run 지원.',
      en: 'Validates an AI composition plan against registered components/tokens. Supports --fix, --code (React), --figma dry-run.',
      ja: 'AIのcomposition planを登録コンポーネント・トークン規則で検証します。--fix、--code、--figma対応。',
    },
  },
  {
    cmd: 'npx atomsystem check',
    desc: {
      ko: '핵심 검증 게이트: manifest drift와 AI 지시문 동기화를 한 번에 검사합니다. 고급 검사는 check tokens|bundle|release, 전체 목록은 help --all.',
      en: 'Core verification gate: manifest drift + AI instructions sync in one run. Advanced: check tokens|bundle|release; full list: help --all.',
      ja: '核心検証ゲート：manifest driftとAI指示同期を一括検査。高度な検査は check tokens|bundle|release、全一覧は help --all。',
    },
  },
  {
    cmd: 'npx atomsystem check tokens --audit',
    desc: {
      ko: '토큰 사용 감사, WCAG 대비 검사(--contrast), rename 영향 분석, Figma 변수 export를 제공합니다.',
      en: 'Token usage audit, WCAG contrast check (--contrast), rename impact, and Figma variables export.',
      ja: 'トークン使用監査、WCAGコントラスト検査、rename影響分析、Figma変数exportを提供します。',
    },
  },
  {
    cmd: 'npx atomsystem check instructions',
    desc: {
      ko: 'manifest에서 AI 지시문 블록을 생성해 AGENTS.md·CLAUDE.md 등에 동기화합니다.',
      en: 'Generates AI instruction blocks from the manifest into AGENTS.md, CLAUDE.md, and friends.',
      ja: 'manifestからAI指示ブロックを生成しAGENTS.md・CLAUDE.mdへ同期します。',
    },
  },
  {
    cmd: 'npx atomsystem check bundle / check release --check',
    desc: {
      ko: '컴포넌트 번들 크기 예산과 릴리스 준비 게이트를 검사합니다.',
      en: 'Checks component bundle size budget and release-readiness gates.',
      ja: 'コンポーネントのバンドルサイズ予算とリリース準備ゲートを検査します。',
    },
  },
];

export function GuideGettingStarted() {
  const { locale } = useI18n();
  const [usageMode, setUsageMode] = useState<'cli' | 'npm'>('cli');
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCmd(text);
    setTimeout(() => setCopiedCmd(null), 1800);
  };

  const cliModeSnippet = `# 1. Initialize project (Tokens + CSS + AI rules)
npx atomsystem init

# 2. Copy components or blocks into your project
npx atomsystem add button
npx atomsystem add realtime-chart

# 3. Import and customize freely
import { Button } from '@/components/ui';`;

  const npmModeSnippet = `# 1. Install npm package
npm install atomsystem

# 2. Import global CSS once (app/layout.tsx or main.tsx)
import 'atomsystem/css/atom-ui.css';

# 3. Import components directly
import { Button, Card, Badge } from 'atomsystem';`;

  return (
    <div className="space-y-14 py-8 border-b border-(--border-subtle)">
      <section id="getting-started" className="scroll-mt-24 space-y-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Badge variant="primary">Quick Start</Badge>
            <span className="text-xs font-mono text-(--text-muted)">
              {locale === 'en' ? '3-Min Setup Guide' : locale === 'ja' ? '3分セットアップガイド' : '3분 도입 가이드'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-(--text-primary)">
            {locale === 'en'
              ? 'Getting Started with AtomSystem'
              : locale === 'ja'
              ? 'AtomSystem を始める'
              : 'AtomSystem 시작하기'}
          </h1>
          <p className="text-sm text-(--text-secondary) leading-relaxed max-w-2xl">
            {locale === 'en'
              ? 'Choose between two workflows: use CLI Copy Mode (`add`) to own and customize component source code, or NPM Package Mode to import primitives immediately.'
              : locale === 'ja'
              ? 'プロジェクトの状況に合わせて2つの方法から選べます。ソースを直接編集したい場合は CLIコピー方式、すぐ使いたい場合は NPMパッケージ方式をご利用ください。'
              : 'AtomSystem은 두 가지 방식 중 프로젝트 상황에 맞게 골라 쓸 수 있습니다. 코드를 직접 소유해 커스텀하려면 CLI 복사 방식을, 빠르게 가져다 쓰려면 NPM 패키지 방식을 선택하세요.'}
          </p>
        </div>

        {/* 3-Step Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-4 rounded-(--radius) border border-(--border-subtle) bg-(--bg-secondary)/30 space-y-1.5">
            <div className="text-xs font-mono font-bold text-(--accent-primary)">STEP 1</div>
            <div className="text-sm font-semibold text-(--text-primary)">
              {locale === 'en' ? 'Initialize Tokens & AI Rules' : locale === 'ja' ? 'トークン＆AI規約の初期化' : '토큰 & AI 규칙 설치'}
            </div>
            <p className="text-xs text-(--text-secondary) leading-relaxed">
              <code className="font-mono">npx atomsystem init</code>
            </p>
          </div>
          <div className="p-4 rounded-(--radius) border border-(--border-subtle) bg-(--bg-secondary)/30 space-y-1.5">
            <div className="text-xs font-mono font-bold text-(--accent-primary)">STEP 2</div>
            <div className="text-sm font-semibold text-(--text-primary)">
              {locale === 'en' ? 'Add or Import UI' : locale === 'ja' ? 'UIの追加・利用' : '컴포넌트 & 블록 사용'}
            </div>
            <p className="text-xs text-(--text-secondary) leading-relaxed">
              <code className="font-mono">npx atomsystem add button</code>
            </p>
          </div>
          <div className="p-4 rounded-(--radius) border border-(--border-subtle) bg-(--bg-secondary)/30 space-y-1.5">
            <div className="text-xs font-mono font-bold text-(--accent-primary)">STEP 3</div>
            <div className="text-sm font-semibold text-(--text-primary)">
              {locale === 'en' ? 'Edit in Studio & Refactor' : locale === 'ja' ? 'Studio編集＆リファクタ' : '스튜디오 편집 & 리팩토링'}
            </div>
            <p className="text-xs text-(--text-secondary) leading-relaxed">
              <code className="font-mono">npx atomsystem studio</code>
            </p>
          </div>
        </div>

        {/* Mode Switcher Tabs */}
        <div className="space-y-3">
          <TabsList>
            <TabsTrigger active={usageMode === 'cli'} onClick={() => setUsageMode('cli')}>
              <span className="inline-flex items-center gap-1.5">
                <FolderCode className="w-3.5 h-3.5" />
                <span>
                  {locale === 'en'
                    ? 'Option A: CLI Source Copy (Recommended)'
                    : locale === 'ja'
                    ? '方法A: CLIソースコピー（推奨）'
                    : '방식 A: CLI 소스 복사 (권장)'}
                </span>
              </span>
            </TabsTrigger>
            <TabsTrigger active={usageMode === 'npm'} onClick={() => setUsageMode('npm')}>
              <span className="inline-flex items-center gap-1.5">
                <Package className="w-3.5 h-3.5" />
                <span>
                  {locale === 'en'
                    ? 'Option B: NPM Package Import'
                    : locale === 'ja'
                    ? '方法B: NPMパッケージ Import'
                    : '방식 B: NPM 패키지 Import'}
                </span>
              </span>
            </TabsTrigger>
          </TabsList>

          <TabsContent active={usageMode === 'cli'} className="p-0 overflow-hidden">
            <div className="px-4 py-2.5 border-b border-(--border-subtle) bg-(--bg-secondary)/40 flex items-center justify-between text-xs">
              <span className="text-(--text-secondary)">
                {locale === 'en'
                  ? 'Copies source into components/ui/ so you can customize freely.'
                  : locale === 'ja'
                  ? 'components/ui/ にソースをコピーして自由にカスタマイズできます。'
                  : '컴포넌트 소스를 components/ui/에 복사해 자유롭게 커스텀합니다.'}
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleCopy(cliModeSnippet)}
                className="h-auto py-1 px-2 text-xs gap-1"
              >
                {copiedCmd === cliModeSnippet ? (
                  <Check className="w-3.5 h-3.5 text-(--atom-color-success)" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedCmd === cliModeSnippet ? (locale === 'en' ? 'Copied' : locale === 'ja' ? 'コピー済' : '복사됨') : (locale === 'en' ? 'Copy' : locale === 'ja' ? 'コピー' : '복사')}</span>
              </Button>
            </div>
            <CodeHighlight code={cliModeSnippet} language="bash" className="p-4 text-xs" />
          </TabsContent>

          <TabsContent active={usageMode === 'npm'} className="p-0 overflow-hidden">
            <div className="px-4 py-2.5 border-b border-(--border-subtle) bg-(--bg-secondary)/40 flex items-center justify-between text-xs">
              <span className="text-(--text-secondary)">
                {locale === 'en'
                  ? 'Import directly from atomsystem for rapid prototyping.'
                  : locale === 'ja'
                  ? 'ソースコピーなしでパッケージから直接インポートできます。'
                  : '별도 소스 복사 없이 패키지에서 컴포넌트를 바로 불러와 빠르게 프로토타이핑합니다.'}
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleCopy(npmModeSnippet)}
                className="h-auto py-1 px-2 text-xs gap-1"
              >
                {copiedCmd === npmModeSnippet ? (
                  <Check className="w-3.5 h-3.5 text-(--atom-color-success)" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedCmd === npmModeSnippet ? (locale === 'en' ? 'Copied' : locale === 'ja' ? 'コピー済' : '복사됨') : (locale === 'en' ? 'Copy' : locale === 'ja' ? 'コピー' : '복사')}</span>
              </Button>
            </div>
            <CodeHighlight code={npmModeSnippet} language="tsx" className="p-4 text-xs" />
          </TabsContent>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Link
            href="/components/button"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-(--radius-sm) bg-(--accent-primary) text-white text-xs font-semibold hover:opacity-90 transition"
          >
            <span>{locale === 'en' ? 'Browse Components' : locale === 'ja' ? 'コンポーネント一覧' : '컴포넌트 카탈로그 보기'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <Link
            href="/blocks"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-(--radius-sm) border border-(--border-strong) bg-(--bg-primary) text-(--text-primary) text-xs font-semibold hover:bg-(--bg-secondary) transition"
          >
            <Sparkles className="w-3.5 h-3.5 text-(--accent-primary)" />
            <span>{locale === 'en' ? 'Explore Blocks' : locale === 'ja' ? 'デザインブロックを見る' : '완성형 블록 둘러보기'}</span>
          </Link>
        </div>
      </section>

      {/* 2. CLI Reference */}
      <section id="cli-reference" className="scroll-mt-24 space-y-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-mono text-(--accent-primary)">
            <Terminal className="w-4 h-4" />
            <span>CLI Reference</span>
          </div>
          <h2 className="text-xl font-bold tracking-tight text-(--text-primary)">
            {locale === 'en' ? 'All CLI Commands' : locale === 'ja' ? 'CLI コマンド一覧' : '전체 CLI 명령어 사전'}
          </h2>
          <p className="text-xs sm:text-sm text-(--text-secondary)">
            {locale === 'en'
              ? 'Click any command to copy it to your clipboard.'
              : locale === 'ja'
              ? 'コマンドをクリックするとクリップボードにコピーされます。'
              : 'atomsystem 패키지가 제공하는 모든 터미널 명령어입니다. 클릭하면 바로 복사됩니다.'}
          </p>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-1/3">Command</TableHead>
              <TableHead>Description</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {CLI_COMMANDS.map((item) => (
              <TableRow key={item.cmd}>
                <TableCell>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleCopy(item.cmd)}
                    className="font-mono text-xs h-auto py-1 px-2 text-(--accent-primary) inline-flex items-center gap-1.5"
                    title="Copy command"
                  >
                    {copiedCmd === item.cmd ? (
                      <Check className="w-3 h-3 text-(--atom-color-success) shrink-0" />
                    ) : (
                      <Copy className="w-3 h-3 text-(--text-muted) shrink-0" />
                    )}
                    <span>{item.cmd}</span>
                  </Button>
                </TableCell>
                <TableCell className="text-xs sm:text-sm text-(--text-secondary) leading-relaxed">
                  {item.desc[locale]}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </section>

      {/* 3. Plan & Figma workflow */}
      <section id="plan-figma" className="scroll-mt-24 space-y-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-mono text-(--accent-primary)">
            <Sparkles className="w-4 h-4" />
            <span>Plan &amp; Figma</span>
          </div>
          <h2 className="text-xl font-bold tracking-tight text-(--text-primary)">
            {locale === 'en' ? 'Conversational design: plan → validate → Figma' : locale === 'ja' ? '対話型デザイン: plan → 検証 → Figma' : '대화형 디자인: plan → 검증 → Figma'}
          </h2>
          <p className="text-xs sm:text-sm text-(--text-secondary) leading-relaxed">
            {locale === 'en'
              ? 'AI emits a composition plan using only registered components and tokens. Validate it, auto-fix safe mistakes, generate React code, then assemble the same plan in Figma from synced component sets. Drift between code and Figma is reported, never silently overwritten.'
              : locale === 'ja'
              ? 'AIは登録コンポーネントとトークンのみでcomposition planを作成します。検証・自動修正・React生成の後、Figmaで同期済みコンポーネントセットから同じplanを組み立てます。コードとFigmaのdriftは報告のみで、勝手に上書きしません。'
              : 'AI는 등록된 컴포넌트와 토큰만으로 composition plan을 만듭니다. 검증하고, 안전한 실수는 자동수정하고, React 코드를 생성한 뒤, Figma에서 동기화된 컴포넌트 세트로 같은 plan을 조립합니다. 코드와 Figma 사이 drift는 보고만 하고 임의로 덮어쓰지 않습니다.'}
          </p>
        </div>
        <CodeHighlight code={`npx atomsystem plan --check plan.json   # 규칙 검증
npx atomsystem plan --fix plan.json     # 안전한 자동수정
npx atomsystem plan --code plan.json    # React 코드 생성
npx atomsystem plan --figma plan.json   # Figma 조립 dry-run`} language="bash" />
      </section>
    </div>
  );
}
