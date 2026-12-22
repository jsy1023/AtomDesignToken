'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import { Header } from '@/components/Header';
import {
  Button,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  Badge,
  Card,
} from '@/components/ui';
import { useThemeEditor } from '@/components/editor/ThemeEditorProvider';
import { useI18n } from '@/lib/i18n';
import {
  DEPENDENCY_ITEMS,
  COMPATIBILITY_MATRIX,
  AGENT_SKILLS,
} from '@/lib/data/dependencies';
import {
  CheckCircle2,
  ExternalLink,
  Code2,
  Workflow,
  Cpu,
  Bot,
  Terminal,
  Sparkles,
} from 'lucide-react';

export default function DependenciesPage() {
  const locale = useLocale();
  const { theme } = useThemeEditor();
  const { t } = useI18n();
  const brandColor = theme?.color?.primary || 'var(--accent-primary)';

  const [selectedFilter, setSelectedFilter] = useState<string>('all');

  const filterTabs = [
    { id: 'all', label: t('dependencies.filterAll', '전체 의존성') },
    { id: 'runtime', label: t('dependencies.filterRuntime', '런타임 (Runtime: 0KB)') },
    { id: 'build', label: t('dependencies.filterBuild', '빌드 도구 (Build)') },
    { id: 'type', label: t('dependencies.filterTypes', '타입 안정성 (Types)') },
    { id: 'dev', label: t('dependencies.filterQA', '테스팅 및 품질 (QA)') },
  ];

  const filteredItems = selectedFilter === 'all'
    ? DEPENDENCY_ITEMS
    : DEPENDENCY_ITEMS.filter((item) => item.category === selectedFilter);

  return (
    <div className="min-h-screen bg-(--bg-primary) text-(--text-primary) flex flex-col justify-between transition-colors">
      <Header brandColor={brandColor} />

      <main id="main-content" tabIndex={-1} className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 flex-1 flex flex-col gap-6 sm:gap-8">
        {/* Hero Section */}
        <section className="space-y-2.5 border-b border-(--border-subtle) pb-4 sm:pb-5">
          <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono text-(--text-muted)">
            <span className="text-(--atom-color-success) font-semibold flex items-center gap-1">
              <Cpu className="w-3 h-3" />
              Zero Runtime Dependency
            </span>
            <span>•</span>
            <span>Pure CSS Custom Properties</span>
            <span>•</span>
            <span>0 KB Client Bundle</span>
          </div>

          <h1 className="docs-h1">
            {t('dependencies.title', '의존성 및 아키텍처 매트릭스 (Dependencies)')}
          </h1>

          <p className="text-xs sm:text-sm text-(--text-secondary) leading-relaxed max-w-3xl">
            {t('dependencies.description', 'AtomDesignToken은 사용자 브라우저에 불필요한 자바스크립트 런타임 라이브러리를 단 1바이트도 강제하지 않습니다. 토큰 파싱과 컴파일은 빌드 타임에 완료되며, 실행 시점에는 브라우저 네이티브 CSS 변수만을 사용합니다.')}
          </p>
        </section>

        {/* 1. Architecture Flow Pipeline */}
        <section className="space-y-4">
          <div className="border-b border-(--border-subtle) pb-2">
            <h2 className="docs-h2 flex items-center gap-2">
              <Workflow className="w-4 h-4 text-(--accent-primary)" />
              {locale === 'en'
                ? 'Zero-Runtime Token Compilation Pipeline'
                : locale === 'ja'
                ? 'ゼロランタイムトークンコンパイルパイプライン'
                : '제로 런타임 토큰 컴파일 파이프라인'}
            </h2>
            <p className="text-xs text-(--text-secondary)">
              {locale === 'en'
                ? 'Unidirectional data flow from design decisions to component injection.'
                : locale === 'ja'
                ? 'デザイン決定がコンポーネントに注入されるまでの単方向データフロー（Data Flow）です。'
                : '디자인 결정이 컴포넌트에 주입되기까지의 단방향 데이터 흐름(Data Flow)입니다.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs font-mono">
            <Card className="p-4 bg-(--bg-secondary) border border-(--border-subtle) space-y-1.5">
              <div className="text-xs text-(--accent-primary) uppercase font-bold">Step 1 · SSOT</div>
              <div className="font-bold text-sm text-(--text-primary)">Figma &amp; DTCG .md</div>
              <p className="text-xs text-(--text-secondary) font-sans">
                {locale === 'en'
                  ? 'Declare design decisions in standard W3C format in Markdown or tokens.json.'
                  : locale === 'ja'
                  ? 'Markdown または tokens.json に標準 W3C フォーマットでデザイン決定を宣言。'
                  : '마크다운 또는 tokens.json에 표준 W3C 포맷으로 디자인 결정 선언.'}
              </p>
            </Card>

            <Card className="p-4 bg-(--bg-secondary) border border-(--border-subtle) space-y-1.5">
              <div className="text-xs text-(--accent-primary) uppercase font-bold">Step 2 · Build</div>
              <div className="font-bold text-sm text-(--text-primary)">Atom Compiler</div>
              <p className="text-xs text-(--text-secondary) font-sans">
                {locale === 'en'
                  ? 'Map variables and generate types with Style Dictionary & Tailwind v4 engine.'
                  : locale === 'ja'
                  ? 'Style Dictionary & Tailwind v4 エンジンで変数マッピングと型生成。'
                  : 'Style Dictionary & Tailwind v4 엔진으로 변수 매핑 및 타입 생성.'}
              </p>
            </Card>

            <Card className="p-4 bg-(--bg-secondary) border border-(--border-subtle) space-y-1.5">
              <div className="text-xs text-(--atom-color-success) uppercase font-bold">Step 3 · Artifact</div>
              <div className="font-bold text-sm text-(--text-primary)">Pure CSS Tokens</div>
              <p className="text-xs text-(--text-secondary) font-sans">
                {locale === 'en'
                  ? 'Output as browser-native var(--atom-*) and static CSS files.'
                  : locale === 'ja'
                  ? 'ブラウザネイティブの var(--atom-*) および静的 CSS ファイルとして出力。'
                  : '브라우저 네이티브 var(--atom-*) 및 정적 CSS 파일로 출력.'}
              </p>
            </Card>

            <Card className="p-4 bg-(--bg-secondary) border border-(--border-subtle) space-y-1.5">
              <div className="text-xs text-(--atom-color-warning) uppercase font-bold">Step 4 · Runtime</div>
              <div className="font-bold text-sm text-(--text-primary)">0 KB Runtime</div>
              <p className="text-xs text-(--text-secondary) font-sans">
                {locale === 'en'
                  ? 'Apply themes instantly with 0ms delay in React, Vue, or Vanilla HTML.'
                  : locale === 'ja'
                  ? 'React、Vue、Vanilla HTML のどこでも 0ms 遅延でテーマを即時適用。'
                  : 'React, Vue, Vanilla HTML 어디서나 0ms 지연으로 테마 즉시 적용.'}
              </p>
            </Card>
          </div>
        </section>

        {/* 2. Dependencies Table */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-(--border-subtle) pb-3">
            <div>
              <h2 className="docs-h2">
                {locale === 'en'
                  ? 'System Packages & Tool Dependencies'
                  : locale === 'ja'
                  ? 'システムパッケージおよびツール依存関係'
                  : '시스템 패키지 및 도구 의존성'}
              </h2>
              <p className="text-xs text-(--text-secondary)">
                {locale === 'en'
                  ? 'Rationale and bundle impact for each technology in the project stack.'
                  : locale === 'ja'
                  ? 'プロジェクトを構成する各技術スタックの採用理由とバンドルへの影響です。'
                  : '프로젝트를 구성하는 각 기술 스택의 채택 이유와 번들 영향도입니다.'}
              </p>
            </div>

            {/* Filter Tabs */}
            <div className="flex items-center gap-1 overflow-x-auto text-xs [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {filterTabs.map((tab) => (
                <Button
                  key={tab.id}
                  variant={selectedFilter === tab.id ? 'primary' : 'ghost'}
                  size="sm"
                  onClick={() => setSelectedFilter(tab.id)}
                  className={`px-2.5 py-1 h-auto text-xs whitespace-nowrap ${
                    selectedFilter === tab.id
                      ? 'bg-(--bg-secondary) text-(--text-primary) font-bold'
                      : 'text-(--text-muted) hover:text-(--text-primary)'
                  }`}
                >
                  {tab.label}
                </Button>
              ))}
            </div>
          </div>

          <Table>
            <TableHeader>
              <TableRow className="border-b border-(--border-subtle) text-(--text-muted) font-mono text-xs">
                <TableHead className="py-2.5 px-3 font-medium">
                  {locale === 'en' ? 'Tech / Package' : locale === 'ja' ? '技術 / パッケージ名' : '기술 / 패키지명'}
                </TableHead>
                <TableHead className="py-2.5 px-3 font-medium">
                  {locale === 'en' ? 'Category' : locale === 'ja' ? '区分' : '구분'}
                </TableHead>
                <TableHead className="py-2.5 px-3 font-medium">
                  {locale === 'en' ? 'Purpose & Rationale' : locale === 'ja' ? '採用理由と役割' : '채택 이유 및 역할'}
                </TableHead>
                <TableHead className="py-2.5 px-3 font-medium">
                  {locale === 'en' ? 'Client Bundle Impact' : locale === 'ja' ? 'クライアントバンドル影響' : '클라이언트 번들 영향'}
                </TableHead>
                <TableHead className="py-2.5 px-3 font-medium text-right">
                  {locale === 'en' ? 'Docs' : locale === 'ja' ? '公式ドキュメント' : '공식 문서'}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredItems.map((item) => (
                <TableRow key={item.name} className="hover:bg-(--bg-secondary)/60 transition-colors">
                  <TableCell className="py-3 px-3">
                    <div className="font-semibold text-(--text-primary)">{item.name}</div>
                    <span className="text-xs font-mono text-(--text-muted)">{item.version}</span>
                  </TableCell>
                  <TableCell className="py-3 px-3">
                    <Badge variant={item.category === 'runtime' ? 'success' : 'neutral'}>
                      {item.category}
                    </Badge>
                  </TableCell>
                  <TableCell className="py-3 px-3 text-(--text-secondary) max-w-sm">
                    <div className="font-medium text-(--text-primary)">{item.purpose}</div>
                    <div className="text-xs text-(--text-muted) mt-0.5">{item.whyChosen}</div>
                  </TableCell>
                  <TableCell className="py-3 px-3 font-mono text-xs font-medium text-(--text-primary)">
                    {item.bundleImpact}
                  </TableCell>
                  <TableCell className="py-3 px-3 text-right">
                    <a
                      href={item.docsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-(--text-muted) hover:text-(--text-primary) transition-colors"
                    >
                      <span>Docs</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      <span className="sr-only">{t('accessibility.opensInNewTab', '(새 탭에서 열림)')}</span>
                    </a>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </section>

        {/* 3. Cross-Framework Compatibility Matrix */}
        <section className="space-y-3">
          <div className="border-b border-(--border-subtle) pb-2">
            <h2 className="text-lg font-bold text-(--text-primary) flex items-center gap-2">
              <Code2 className="w-4 h-4 text-(--atom-color-success)" />
              {locale === 'en'
                ? 'Cross-Platform Framework Compatibility Matrix'
                : locale === 'ja'
                ? 'フレームワーク間クロスプラットフォーム互換性マトリクス'
                : '프레임워크 간 크로스 플랫폼 호환성 매트릭스'}
            </h2>
            <p className="text-xs text-(--text-secondary)">
              {locale === 'en'
                ? 'Share the exact same token stylesheet across all environments with zero extra runtime dependencies.'
                : locale === 'ja'
                ? 'すべての環境で追加のランタイム依存なしに同一のトークンスタイルシートを共有します。'
                : '모든 환경에서 추가 런타임 종속성 없이 동일한 토큰 스타일시트를 공유합니다.'}
            </p>
          </div>

          <Table>
            <TableHeader>
              <TableRow className="border-b border-(--border-subtle) text-(--text-muted) font-mono text-xs">
                <TableHead className="py-2.5 px-3 font-medium">
                  {locale === 'en' ? 'Target Framework' : locale === 'ja' ? '対象フレームワーク' : '대상 프레임워크'}
                </TableHead>
                <TableHead className="py-2.5 px-3 font-medium">
                  {locale === 'en' ? 'Supported Versions' : locale === 'ja' ? '対応バージョン' : '지원 버전'}
                </TableHead>
                <TableHead className="py-2.5 px-3 font-medium">
                  {locale === 'en' ? 'Integration Method' : locale === 'ja' ? '連携方式' : '연동 방식'}
                </TableHead>
                <TableHead className="py-2.5 px-3 font-medium">
                  {locale === 'en' ? 'Runtime Cost' : locale === 'ja' ? 'ランタイムコスト' : '런타임 비용'}
                </TableHead>
                <TableHead className="py-2.5 px-3 font-medium text-right">
                  {locale === 'en' ? 'Compatibility' : locale === 'ja' ? '互換性ステータス' : '호환성 상태'}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {COMPATIBILITY_MATRIX.map((c) => (
                <TableRow key={c.framework} className="hover:bg-(--bg-secondary)/60 transition-colors">
                  <TableCell className="py-3 px-3 font-semibold text-(--text-primary)">
                    {c.framework}
                  </TableCell>
                  <TableCell className="py-3 px-3 font-mono text-xs text-(--text-muted)">
                    {c.supportedVersions}
                  </TableCell>
                  <TableCell className="py-3 px-3 text-(--text-secondary) font-mono text-xs">
                    {c.integrationMethod}
                  </TableCell>
                  <TableCell className="py-3 px-3 font-mono text-(--atom-color-success) font-bold">
                    {c.overhead}
                  </TableCell>
                  <TableCell className="py-3 px-3 text-right">
                    <Badge variant="success" className="inline-flex items-center gap-1 text-xs font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{c.status}</span>
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </section>

        {/* 4. Agent Skills Reference (/agent/skill) */}
        <section className="space-y-4">
          <div className="border-b border-(--border-subtle) pb-2 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h2 className="docs-h2 flex items-center gap-2">
                <Bot className="w-4 h-4 text-(--accent-primary)" />
                {locale === 'en'
                  ? 'AtomSystem Agent Skills (.agents/skills)'
                  : locale === 'ja'
                  ? 'AtomSystem 連携 Agent Skills (.agents/skills)'
                  : 'AtomSystem 연동 Agent Skills (.agents/skills)'}
              </h2>
              <p className="text-xs text-(--text-secondary)">
                {locale === 'en'
                  ? 'Official agent skills referenced by AtomSystem and AI assistants (Antigravity, Cursor, Windsurf, Copilot).'
                  : locale === 'ja'
                  ? 'AtomSystem と AI アシスタント（Antigravity、Cursor、Windsurf、Copilot）が参照する公式エージェントスキル一覧です。'
                  : 'AtomSystem과 AI 어시스턴트(Antigravity, Cursor, Windsurf, Copilot)가 참조하는 공식 에이전트 스킬 목록입니다.'}
              </p>
            </div>
            <Badge variant="neutral" className="font-mono text-xs self-start sm:self-auto">
              {AGENT_SKILLS.length} Active Skills
            </Badge>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {AGENT_SKILLS.map((skill) => (
              <Card
                key={skill.id}
                className="p-4 bg-(--bg-secondary)/40 border border-(--border-subtle) hover:border-(--border-strong) transition-colors flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="font-bold text-sm text-(--text-primary) flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-(--accent-primary) shrink-0" />
                        <span>{skill.name}</span>
                      </div>
                      <div className="text-xs font-mono text-(--accent-primary)">
                        {skill.path}
                      </div>
                    </div>
                    <Badge
                      variant={
                        skill.category === 'core'
                          ? 'primary'
                          : skill.category === 'quality'
                          ? 'success'
                          : 'neutral'
                      }
                      className="text-xs uppercase font-mono shrink-0"
                    >
                      {skill.category}
                    </Badge>
                  </div>

                  <p className="text-xs text-(--text-secondary) leading-relaxed">
                    {skill.description}
                  </p>
                </div>

                <div className="pt-2 border-t border-(--border-subtle)/60 flex flex-col gap-2">
                  <div className="text-xs font-medium text-(--text-primary) flex items-center gap-1">
                    <Terminal className="w-3 h-3 text-(--text-muted)" />
                    <span>
                      {locale === 'en' ? `Role: ${skill.role}` : locale === 'ja' ? `役割: ${skill.role}` : `역할: ${skill.role}`}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1 items-center">
                    <span className="text-xs text-(--text-muted) mr-1 font-mono">Triggers:</span>
                    {skill.triggers.map((trigger) => (
                      <span
                        key={trigger}
                        className="text-xs font-mono px-1.5 py-0.5 rounded bg-(--bg-primary) text-(--text-secondary) border border-(--border-subtle)"
                      >
                        {trigger}
                      </span>
                    ))}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-(--border-subtle) py-6 text-xs text-(--text-muted)">
        <div className="max-w-5xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <span>AtomDesignToken — Zero-Runtime Dependencies Matrix</span>
          <div className="flex items-center gap-4 text-(--text-secondary)">
            <Link href="/" className="hover:text-(--text-primary)">
              {locale === 'en' ? 'Home' : locale === 'ja' ? 'ホーム' : '홈으로'}
            </Link>
            <Link href="/principles" className="hover:text-(--text-primary)">
              {locale === 'en' ? 'Principles' : locale === 'ja' ? '原則' : '원칙'}
            </Link>
            <Link href="/tokens" className="hover:text-(--text-primary)">
              {locale === 'en' ? 'Tokens' : locale === 'ja' ? 'トークン' : '토큰'}
            </Link>
            <Link href="/motion" className="hover:text-(--text-primary)">
              {locale === 'en' ? 'Motion' : locale === 'ja' ? 'モーション' : '모션'}
            </Link>
            <a
              href="https://www.designtokens.org/tr/2025.10/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-(--text-primary) inline-flex items-center gap-1 transition-colors"
            >
              <span>W3C DTCG</span>
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
              <span className="sr-only">{t('accessibility.opensInNewTab', '(새 탭에서 열림)')}</span>
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
