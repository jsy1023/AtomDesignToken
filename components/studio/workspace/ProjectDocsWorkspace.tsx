'use client';

import React, { useMemo, useState } from 'react';
import { BookOpen, Check, Copy, ExternalLink, Layers, Palette, ShieldCheck, Sparkles } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui';
import { useThemeEditor } from '@/components/editor/ThemeEditorProvider';
import { useStudio } from '@/components/studio/context/StudioContext';
import { StudioLivePreview } from '@/components/studio/StudioLivePreview';
import { StudioStatusBanner } from '@/components/studio/layout/StudioShell';
import { getComponentTypes } from '@/lib/data/studioData';
import { formatLocaleText } from '@/lib/utils/localeFormat';

const UX_PATTERN_QUICK_GUIDE = [
  { id: 'saas-dashboard', labelKo: 'SaaS / 시세 대시보드', labelEn: 'SaaS / KPI Dashboard', mustHave: '기간 필터 · 증감 배지 · 스켈레톤 · Empty State' },
  { id: 'money-transfer', labelKo: '금융 주문 / 송금', labelEn: 'Trading / Transfer', mustHave: 'tabular-nums · 이중 확인 모달 · 중복 제출 방지' },
  { id: 'search-empty-recovery', labelKo: '검색 & Empty 복구', labelEn: 'Search & Empty UX', mustHave: '디바운스 · 즉시 지우기(X) · 0건 시 대안 추천' },
  { id: 'checkout-cart', labelKo: '장바구니 & 결제', labelEn: 'Checkout & Cart', mustHave: '실시간 재계산 · 쿠폰 인라인 · 하단 고정 액션' },
];

export function ProjectDocsWorkspace() {
  const { brandConfig } = useThemeEditor();
  const {
    locale,
    themes,
    selectedThemeId,
    statusTokens,
    paletteVariables,
    components,
    copiedPaletteId,
    handleCopyPalette,
    handleSelectComponent,
    handleSelectTab,
  } = useStudio();

  const isKo = locale === 'ko';
  const activeTheme = themes.find((th) => th.id === selectedThemeId) || themes[0];
  const [focusedCompId, setFocusedCompId] = useState<string>(components[0]?.id || 'button');
  const [copiedSnippet, setCopiedSnippet] = useState(false);

  const focusedComp = useMemo(
    () => components.find((c) => c.id === focusedCompId) || components[0],
    [components, focusedCompId]
  );

  const focusedTypes = useMemo(
    () => (focusedComp ? getComponentTypes(focusedComp.id) : []),
    [focusedComp]
  );

  const spacingAndRadiusTokens = useMemo(
    () =>
      paletteVariables
        .filter((p) => p.category === 'size' || p.category === 'radius')
        .slice(0, 12),
    [paletteVariables]
  );

  const pascalName = (focusedComp?.id || 'Button')
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
    .join('');

  const usageSnippet = `import { ${pascalName} } from '@/components/ui';\n\nexport function Example() {\n  return <${pascalName} />; // Tokens & A11y bound via css/atom-ui.css\n}`;

  const handleCopySnippet = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(usageSnippet).catch(() => {});
      setCopiedSnippet(true);
      setTimeout(() => setCopiedSnippet(false), 1800);
    }
  };

  return (
    <main className="flex-1 h-full overflow-y-auto p-5 sm:p-8 studio-scrollbar flex flex-col gap-6">
      <StudioStatusBanner />

      <div className="w-full max-w-5xl mx-auto flex flex-col gap-8 pb-12">
        {/* 1. Project Design System Header */}
        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-(--border-subtle)">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <BookOpen className="w-5 h-5 text-(--accent-primary)" />
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-(--text-primary)">
                {brandConfig?.name || 'AtomSystem'} Design Docs
              </h1>
              <Badge variant="primary">{activeTheme?.name || selectedThemeId}</Badge>
              <Badge variant="success">0% Hardcoding SSOT</Badge>
            </div>
            <p className="text-xs sm:text-sm text-(--text-secondary)">
              {brandConfig?.slogan ||
                (isKo
                  ? 'Tokens → Components → UX Patterns 전체 계층이 동기화된 프로젝트 전용 디자인 시스템 문서입니다.'
                  : 'Single Source of Truth project documentation synchronized across Tokens, Components, and UX Patterns.')}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button variant="secondary" size="sm" onClick={() => handleSelectTab('themes')}>
              <Sparkles className="w-3.5 h-3.5 mr-1.5" />
              {isKo ? '테마 변경' : 'Change Theme'}
            </Button>
          </div>
        </section>

        {/* 2. Active Theme & Semantic Tokens */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-(--text-primary) flex items-center gap-2">
              <Palette className="w-4 h-4 text-(--accent-primary)" />
              <span>{isKo ? '1. 시맨틱 컬러 토큰 (Semantic Tokens)' : '1. Semantic Color Tokens'}</span>
            </h2>
            <span className="text-xs font-mono text-(--text-secondary)">tokens/tokens.json</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {statusTokens.map((st) => {
              const pal = paletteVariables.find((p) => p.id === st.paletteId);
              const isCopied = copiedPaletteId === st.id;
              return (
                <Card key={st.id} className="p-3 space-y-2">
                  <div
                    className="w-full h-10 rounded-(--radius-sm) border border-(--border-subtle)"
                    style={{ backgroundColor: pal?.value || 'var(--accent-primary)' }}
                  />
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-semibold text-(--text-primary) truncate">
                      {formatLocaleText(st.name, locale)}
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      isIconOnly
                      onClick={() => handleCopyPalette(st.id)}
                      aria-label={`Copy ${st.id}`}
                    >
                      {isCopied ? <Check className="w-3 h-3 text-(--atom-color-success)" /> : <Copy className="w-3 h-3" />}
                    </Button>
                  </div>
                  <div className="text-[11px] font-mono text-(--text-secondary) truncate">
                    var({st.id})
                  </div>
                </Card>
              );
            })}
          </div>

          {spacingAndRadiusTokens.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {spacingAndRadiusTokens.map((tok) => (
                <Button
                  key={tok.id}
                  variant="outline"
                  size="sm"
                  onClick={() => handleCopyPalette(tok.id)}
                  className="text-[11px] font-mono"
                >
                  {tok.id}: {tok.value}
                </Button>
              ))}
            </div>
          )}
        </section>

        {/* 3. Live Component Docs (Storybook-style) */}
        {focusedComp && (
          <section className="space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h2 className="text-sm font-bold text-(--text-primary) flex items-center gap-2">
                <Layers className="w-4 h-4 text-(--accent-primary)" />
                <span>
                  {isKo
                    ? `2. 컴포넌트 라이브 문서 (${components.length}개)`
                    : `2. Component Live Docs (${components.length})`}
                </span>
              </h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  handleSelectComponent(focusedComp.id);
                  handleSelectTab('components');
                }}
              >
                <ExternalLink className="w-3.5 h-3.5 mr-1.5" />
                {isKo ? 'Studio에서 편집' : 'Edit in Studio'}
              </Button>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 studio-scrollbar">
              {components.map((c) => (
                <Button
                  key={c.id}
                  variant={c.id === focusedComp.id ? 'primary' : 'outline'}
                  size="sm"
                  onClick={() => setFocusedCompId(c.id)}
                  className="shrink-0 text-xs"
                >
                  {typeof c.name === 'string' ? c.name.split(' ')[0] : c.id}
                </Button>
              ))}
            </div>

            <Card className="p-5 space-y-4">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-(--text-primary)">
                      {formatLocaleText(focusedComp.name, locale)}
                    </h3>
                    <Badge variant="neutral">{focusedComp.category}</Badge>
                    <Badge variant="primary">{focusedTypes.length} Types</Badge>
                  </div>
                  <p className="text-xs text-(--text-secondary) mt-1">
                    {formatLocaleText(focusedComp.description, locale)}
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-(--radius) bg-(--bg-secondary)/40 border border-(--border-subtle)">
                <StudioLivePreview
                  componentId={focusedComp.id}
                  variable={focusedComp.variables[0]}
                  type={focusedTypes[0]}
                  getPaletteValue={(id) => paletteVariables.find((p) => p.id === id)?.value || '#3182f6'}
                />
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-xs font-semibold text-(--text-secondary)">
                  {isKo ? '표준 사용 코드' : 'Usage Snippet'}
                </span>
                <Button variant="secondary" size="sm" onClick={handleCopySnippet}>
                  {copiedSnippet ? <Check className="w-3.5 h-3.5 mr-1.5" /> : <Copy className="w-3.5 h-3.5 mr-1.5" />}
                  {copiedSnippet ? (isKo ? '복사됨' : 'Copied') : isKo ? '코드 복사' : 'Copy'}
                </Button>
              </div>
              <pre className="p-3.5 rounded-(--radius-sm) bg-(--bg-secondary) border border-(--border-subtle) text-xs font-mono text-(--text-primary) overflow-x-auto">
                {usageSnippet}
              </pre>
            </Card>
          </section>
        )}

        {/* 4. UX Patterns & Governance Rules */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-(--text-primary) flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-(--accent-primary)" />
              <span>{isKo ? '3. UX 패턴 & 거버넌스 규칙 (atom.uxPattern.md)' : '3. UX Patterns & Governance'}</span>
            </h2>
            <span className="text-xs font-mono text-(--text-secondary)">AGENTS.md · SKILL.md</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {UX_PATTERN_QUICK_GUIDE.map((pat) => (
              <Card key={pat.id} className="p-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-(--text-primary)">
                    {isKo ? pat.labelKo : pat.labelEn}
                  </span>
                  <Badge variant="neutral">{pat.id}</Badge>
                </div>
                <p className="text-xs text-(--text-secondary)">{pat.mustHave}</p>
              </Card>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
