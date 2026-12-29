'use client';

import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Compass,
  FolderSearch,
  Layers,
  Loader2,
  Palette,
  Rocket,
  Sparkles,
  SunMoon,
} from 'lucide-react';
import { Badge, Button, Card, Checkbox, Input } from '@/components/ui';
import {
  INIT_CATEGORIES, INIT_PRESETS, catalogByCategory, previewSelection, searchCatalog,
  type InitComponentCategory,
} from '@/lib/services/initComponentSelection';
import { OnboardingStep, useStudio } from '@/components/studio/context/StudioContext';
import { STARTER_BRAND_PRESETS, starterPresetSwatchColor } from '@/lib/data/themeData';
import { PaletteManagerWorkspace } from '@/components/studio/workspace/PaletteManagerWorkspace';
import { ThemeManagerWorkspace } from '@/components/studio/workspace/ThemeManagerWorkspace';

interface AnalyzeSummary {
  projectRoot: string;
  scannedFiles: number;
  suggestedBrandColor: string;
  candidateCount: number;
  extractedColorCount: number;
}

const ONBOARDING_STEPS: { step: OnboardingStep; labelKo: string; labelEn: string; descKo: string; descEn: string }[] = [
  {
    step: 1,
    labelKo: '프로젝트 시작',
    labelEn: 'Project Source',
    descKo: '기존 프로젝트 분석 또는 새 프로젝트 생성',
    descEn: 'Import existing project or start fresh',
  },
  {
    step: 2,
    labelKo: '토큰 만들기',
    labelEn: 'Tokens',
    descKo: '브랜드 컬러·간격·곡률 시맨틱 토큰 구성',
    descEn: 'Configure color, spacing, and radius tokens',
  },
  {
    step: 3,
    labelKo: '컴포넌트 만들기',
    labelEn: 'Components',
    descKo: '토큰이 바인딩된 UI 컴포넌트 확인 및 생성',
    descEn: 'Review or generate token-bound components',
  },
  {
    step: 4,
    labelKo: '테마 만들기',
    labelEn: 'Themes',
    descKo: '라이트/다크 테마 확정 및 최종 저장',
    descEn: 'Finalize light/dark themes and save',
  },
];


export function StudioOnboardingWizard() {
  const {
    locale,
    onboardingStep,
    setOnboardingStep,
    onboardingMode,
    setOnboardingMode,
    completeOnboarding,
    exitOnboarding,
    themes,
    handleSelectTheme,
    setIsImportProjectOpen,
    setIsSubmitComponentOpen,
    isSaving,
    components,
    selectedComponentId,
    handleSelectComponent,
    paletteVariables,
    paletteCategoryFilter,
    setPaletteCategoryFilter,
  } = useStudio();

  const isKo = locale === 'ko';
  const [projectName, setProjectName] = useState('My AtomSystem App');
  const [selectedPresetId, setSelectedPresetId] = useState<string>('ocean-blue');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [analyzeSummary, setAnalyzeSummary] = useState<AnalyzeSummary | null>(null);
  const [pickCategory, setPickCategory] = useState<InitComponentCategory | 'all'>('all');
  const [pickQuery, setPickQuery] = useState('');
  const [picked, setPicked] = useState<Set<string>>(() => new Set(INIT_PRESETS[0].components));
  const [installState, setInstallState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle');
  const [installWarnings, setInstallWarnings] = useState<string[]>([]);
  const pickPreview = previewSelection([...picked]);
  const visibleEntries = searchCatalog(pickQuery).filter(
    (e) => pickCategory === 'all' || e.category === pickCategory,
  );
  const togglePicked = (id: string) =>
    setPicked((prev) => { const next = new Set(prev); if (next.has(id)) next.delete(id); else next.add(id); return next; });
  const installPicked = async () => {
    setInstallState('busy');
    try {
      const res = await fetch('/api/studio/install-components', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: [...picked] }),
      });
      if (!res.ok) throw new Error('install failed');
      const data = (await res.json().catch(() => ({}))) as {
        missingPackages?: string[];
        keptExisting?: string[];
        keptSupportFiles?: string[];
        specErrors?: Array<{ file: string; errors: string[] }>;
      };
      // A clean "설치 완료" hid three build-breaking outcomes: undeclared
      // packages the copies import, kept stale support modules, and
      // components kept as the designer's older file. Name them.
      const warnings: string[] = [];
      if (data.missingPackages?.length) {
        warnings.push(isKo
          ? `미설치 패키지: ${data.missingPackages.join(', ')} — 빌드 전에 npm install ${data.missingPackages.join(' ')}`
          : `Missing packages: ${data.missingPackages.join(', ')} — run npm install ${data.missingPackages.join(' ')} before building`);
      }
      if (data.keptSupportFiles?.length) {
        warnings.push(isKo
          ? `기존 지원 모듈 유지(패키지 버전과 다름): ${data.keptSupportFiles.join(', ')}`
          : `Kept existing support modules (differ from packaged): ${data.keptSupportFiles.join(', ')}`);
      }
      if (data.specErrors?.length) {
        warnings.push(isKo
          ? `무효한 컴포넌트 스펙: ${data.specErrors.map((e) => `${e.file}: ${e.errors.join('; ')}`).join(' / ')} — 재생성된 manifest·AI 지침이 빌드할 수 없는 컴포넌트를 사용 가능으로 적고 있어요`
          : `Invalid component specs: ${data.specErrors.map((e) => `${e.file}: ${e.errors.join('; ')}`).join(' / ')} — the regenerated manifest/AI guides list a component that cannot build as usable`);
      }
      if (data.keptExisting?.length) {
        warnings.push(isKo
          ? `기존 파일 유지: ${data.keptExisting.join(', ')}`
          : `Kept your existing files: ${data.keptExisting.join(', ')}`);
      }
      setInstallWarnings(warnings);
      setInstallState('done');
    } catch { setInstallState('error'); }
  };

  const handleChooseExisting = async () => {
    setOnboardingMode('existing');
    setIsAnalyzing(true);
    setAnalyzeError(null);
    try {
      const res = await fetch('/api/studio/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (!res.ok || !data?.report) {
        throw new Error(data?.error || 'Failed to analyze project');
      }
      setAnalyzeSummary({
        projectRoot: data.report.projectRoot || '',
        scannedFiles: data.report.scannedFiles || 0,
        suggestedBrandColor:
          data.report.suggestedBrandColor ||
          starterPresetSwatchColor(themes.find((th) => th.id === 'ocean-blue')),
        candidateCount: Array.isArray(data.report.candidates) ? data.report.candidates.length : 0,
        extractedColorCount: Array.isArray(data.report.extractedColors) ? data.report.extractedColors.length : 0,
      });
    } catch (err: unknown) {
      setAnalyzeError(err instanceof Error ? err.message : 'Project analysis failed');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleChooseNew = () => {
    setOnboardingMode('new');
    setAnalyzeError(null);
  };

  const handleApplyPresetAndNext = () => {
    if (themes.some((th) => th.id === selectedPresetId)) {
      handleSelectTheme(selectedPresetId);
    }
    setOnboardingStep(2);
  };

  const canGoNextFromStep1 = onboardingMode === 'new' || (onboardingMode === 'existing' && !isAnalyzing);

  const handleNext = () => {
    if (onboardingStep === 1) {
      if (onboardingMode === 'new') {
        handleApplyPresetAndNext();
        return;
      }
      setOnboardingStep(2);
      return;
    }
    if (onboardingStep < 4) {
      setOnboardingStep((onboardingStep + 1) as OnboardingStep);
    }
  };

  const handlePrev = () => {
    if (onboardingStep > 1) {
      setOnboardingStep((onboardingStep - 1) as OnboardingStep);
    }
  };

  return (
    <div className="min-h-screen h-screen bg-(--bg-primary) text-(--text-primary) flex flex-col overflow-hidden">
      {/* Top Onboarding Stepper Header */}
      <header className="shrink-0 w-full bg-(--bg-primary) border-b border-(--border-subtle) px-4 sm:px-6 py-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 z-20">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-(--radius) bg-(--accent-primary)/10 border border-(--accent-primary)/25 flex items-center justify-center">
              <Compass className="w-4 h-4 text-(--accent-primary)" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold tracking-tight text-(--text-primary)">
                  AtomSystem Onboarding
                </span>
                <Badge variant="info">
                  {isKo ? `단계 ${onboardingStep}/4` : `Step ${onboardingStep}/4`}
                </Badge>
              </div>
              <p className="text-xs text-(--text-secondary)">
                {isKo
                  ? '프로젝트 연결 → 토큰 → 컴포넌트 → 테마 순서로 초기 구성을 완료하세요.'
                  : 'Complete setup in order: Project → Tokens → Components → Theme.'}
              </p>
            </div>
          </div>

          <div className="lg:hidden">
            <Button variant="ghost" size="sm" onClick={exitOnboarding}>
              {isKo ? '건너뛰기' : 'Skip'}
            </Button>
          </div>
        </div>

        {/* 4-Step Progress Bar */}
        <nav aria-label="Onboarding steps" className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1 lg:pb-0">
          {ONBOARDING_STEPS.map((item, idx) => {
            const isCurrent = onboardingStep === item.step;
            const isCompleted = onboardingStep > item.step;
            const isReachable = item.step === 1 || onboardingMode !== null || isCompleted;

            return (
              <React.Fragment key={item.step}>
                <Button
                  variant={isCurrent ? 'primary' : isCompleted ? 'secondary' : 'ghost'}
                  size="sm"
                  disabled={!isReachable}
                  onClick={() => isReachable && setOnboardingStep(item.step)}
                  className="shrink-0 flex items-center gap-1.5 text-xs"
                >
                  <span
                    className={`w-4 h-4 rounded-full text-xs font-bold flex items-center justify-center ${
                      isCurrent
                        ? 'bg-(--bg-primary) text-(--accent-primary)'
                        : isCompleted
                          ? 'bg-(--atom-color-success) text-(--bg-primary)'
                          : 'bg-(--bg-tertiary) text-(--text-secondary)'
                    }`}
                  >
                    {isCompleted ? <Check className="w-2.5 h-2.5" /> : item.step}
                  </span>
                  <span>{isKo ? item.labelKo : item.labelEn}</span>
                </Button>
                {idx < ONBOARDING_STEPS.length - 1 && (
                  <span className="text-(--border-strong) text-xs select-none">/</span>
                )}
              </React.Fragment>
            );
          })}
        </nav>

        <div className="hidden lg:flex items-center gap-2 shrink-0">
          <Button variant="ghost" size="sm" onClick={exitOnboarding}>
            {isKo ? '온보딩 건너뛰기' : 'Skip Onboarding'}
          </Button>
        </div>
      </header>

      {/* Main Step Workspace */}
      <main className="flex-1 min-h-0 flex flex-col overflow-hidden bg-(--bg-secondary)/30">
        {onboardingStep === 1 && (
          <div className="flex-1 overflow-y-auto p-6 sm:p-10 flex items-start justify-center">
            <div className="w-full max-w-4xl space-y-6">
              <div className="text-center space-y-2">
                <h1 className="text-2xl sm:text-3xl font-bold text-(--text-primary) tracking-tight">
                  {isKo ? '어떤 방식으로 프로젝트를 시작할까요?' : 'How would you like to start?'}
                </h1>
                <p className="text-sm text-(--text-secondary)">
                  {isKo
                    ? '기존 코드베이스를 스캔해 토큰/컴포넌트를 추출하거나, 새 디자인 시스템으로 바로 시작할 수 있습니다.'
                    : 'Scan an existing codebase to extract tokens & components, or start fresh with a preset.'}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Option 1: Existing Project */}
                <Card
                  className={`p-6 space-y-4 transition-all ${
                    onboardingMode === 'existing'
                      ? 'border-(--accent-primary) ring-2 ring-(--accent-primary)/20'
                      : 'border-(--border-subtle)'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="w-10 h-10 rounded-(--radius) bg-(--accent-primary)/10 flex items-center justify-center">
                      <FolderSearch className="w-5 h-5 text-(--accent-primary)" />
                    </div>
                    {onboardingMode === 'existing' && (
                      <Badge variant="info">{isKo ? '선택됨' : 'Selected'}</Badge>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <h2 className="text-lg font-bold text-(--text-primary)">
                      {isKo ? '기존 프로젝트 불러오기' : 'Import Existing Project'}
                    </h2>
                    <p className="text-xs leading-relaxed text-(--text-secondary)">
                      {isKo
                        ? '현재 디렉토리의 React/Next.js/CSS 코드를 자동 스캔해 사용 중인 색상과 컴포넌트 후보를 추출합니다.'
                        : 'Automatically scan your codebase to extract existing colors and component candidates.'}
                    </p>
                  </div>

                  <div className="pt-2 flex flex-wrap gap-2">
                    <Button
                      variant={onboardingMode === 'existing' ? 'primary' : 'secondary'}
                      size="sm"
                      onClick={handleChooseExisting}
                      disabled={isAnalyzing}
                    >
                      {isAnalyzing ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                          {isKo ? '코드 스캔 중...' : 'Scanning...'}
                        </>
                      ) : (
                        <>
                          <FolderSearch className="w-3.5 h-3.5 mr-1.5" />
                          {isKo ? '현재 프로젝트 스캔하기' : 'Scan Current Project'}
                        </>
                      )}
                    </Button>
                    {onboardingMode === 'existing' && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setIsImportProjectOpen(true)}
                      >
                        {isKo ? '상세 분석 모달 열기' : 'Open Detailed Importer'}
                      </Button>
                    )}
                  </div>

                  {analyzeError && (
                    <div className="p-3 rounded-(--radius-sm) bg-(--atom-color-destructive)/10 border border-(--atom-color-destructive)/25 text-xs text-(--atom-color-destructive)">
                      {analyzeError}
                    </div>
                  )}

                  {analyzeSummary && (
                    <div className="p-3.5 rounded-(--radius) bg-(--bg-secondary) border border-(--border-subtle) space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-(--text-secondary)">{isKo ? '스캔된 파일' : 'Scanned files'}</span>
                        <span className="font-mono font-bold text-(--text-primary)">{analyzeSummary.scannedFiles}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-(--text-secondary)">{isKo ? '추출된 색상' : 'Extracted colors'}</span>
                        <span className="font-mono font-bold text-(--text-primary)">{analyzeSummary.extractedColorCount}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-(--text-secondary)">{isKo ? '감지된 컴포넌트 후보' : 'Component candidates'}</span>
                        <span className="font-mono font-bold text-(--accent-primary)">{analyzeSummary.candidateCount}</span>
                      </div>
                    </div>
                  )}
                </Card>

                {/* Option 2: New Project */}
                <Card
                  className={`p-6 space-y-4 transition-all ${
                    onboardingMode === 'new'
                      ? 'border-(--accent-primary) ring-2 ring-(--accent-primary)/20'
                      : 'border-(--border-subtle)'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="w-10 h-10 rounded-(--radius) bg-(--atom-color-success)/10 flex items-center justify-center">
                      <Rocket className="w-5 h-5 text-(--atom-color-success)" />
                    </div>
                    {onboardingMode === 'new' && (
                      <Badge variant="success">{isKo ? '선택됨' : 'Selected'}</Badge>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <h2 className="text-lg font-bold text-(--text-primary)">
                      {isKo ? '새 프로젝트 시작하기' : 'Start a New Project'}
                    </h2>
                    <p className="text-xs leading-relaxed text-(--text-secondary)">
                      {isKo
                        ? '검증된 AtomSystem 기본 토큰·프리셋을 바탕으로 깔끔하게 새 디자인 시스템을 구축합니다.'
                        : 'Start clean with curated AtomSystem base tokens and theme presets.'}
                    </p>
                  </div>

                  <div className="space-y-3 pt-1">
                    <Input
                      label={isKo ? '프로젝트 / 브랜드 이름' : 'Project / Brand Name'}
                      value={projectName}
                      onChange={(e) => {
                        setProjectName(e.target.value);
                        setOnboardingMode('new');
                      }}
                      placeholder="My AtomSystem App"
                    />

                    <div className="space-y-1.5">
                      <span className="text-xs font-medium text-(--text-secondary)">
                        {isKo ? '기본 브랜드 프리셋' : 'Starter Brand Preset'}
                      </span>
                      <div className="grid grid-cols-2 gap-2">
                        {STARTER_BRAND_PRESETS.map((preset) => {
                          const active = selectedPresetId === preset.id;
                          return (
                            <Button
                              key={preset.id}
                              variant={active && onboardingMode === 'new' ? 'secondary' : 'outline'}
                              size="sm"
                              onClick={() => {
                                setOnboardingMode('new');
                                setSelectedPresetId(preset.id);
                                if (themes.some((th) => th.id === preset.id)) {
                                  handleSelectTheme(preset.id);
                                }
                              }}
                              className={`justify-start gap-2 text-xs ${
                                active ? 'border-(--accent-primary) ring-1 ring-(--accent-primary)/30' : ''
                              }`}
                            >
                              <span
                                className="w-3 h-3 rounded-full shrink-0 border border-(--border-strong)"
                                style={{ backgroundColor: starterPresetSwatchColor(themes.find((th) => th.id === preset.id)) }}
                              />
                              <span className="truncate">{preset.name}</span>
                            </Button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="pt-1">
                    <Button
                      variant={onboardingMode === 'new' ? 'primary' : 'secondary'}
                      size="sm"
                      onClick={handleChooseNew}
                    >
                      <Sparkles className="w-3.5 h-3.5 mr-1.5" />
                      {isKo ? '새 프로젝트로 선택' : 'Select New Project'}
                    </Button>
                  </div>
                </Card>
              </div>
            </div>
          </div>
        )}

        {onboardingStep === 2 && (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            <div className="shrink-0 px-6 py-3 bg-(--bg-primary) border-b border-(--border-subtle) flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <Palette className="w-4 h-4 text-(--accent-primary)" />
                <div>
                  <h2 className="text-sm font-bold text-(--text-primary)">
                    {isKo ? '2단계: 디자인 토큰 만들기' : 'Step 2: Create Design Tokens'}
                  </h2>
                  <p className="text-xs text-(--text-secondary)">
                    {isKo
                      ? `현재 ${paletteVariables.length}개 토큰이 준비되어 있습니다. 브랜드 컬러와 간격/곡률을 편집하세요.`
                      : `${paletteVariables.length} tokens ready. Customize your brand colors, spacing, and radius.`}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {(['status', 'color', 'size', 'radius', 'typography'] as const).map((cat) => {
                  const labels: Record<string, string> = {
                    status: isKo ? '상태/색상' : 'Status & Color',
                    color: isKo ? '팔레트' : 'Palettes',
                    size: isKo ? '크기/간격' : 'Size & Spacing',
                    radius: isKo ? '곡률' : 'Radius',
                    typography: isKo ? '타이포' : 'Typography',
                  };
                  return (
                    <Button
                      key={cat}
                      variant={paletteCategoryFilter === cat ? 'primary' : 'outline'}
                      size="sm"
                      onClick={() => setPaletteCategoryFilter(cat)}
                      className="text-xs"
                    >
                      {labels[cat]}
                    </Button>
                  );
                })}
                {onboardingMode === 'existing' && (
                  <Button variant="outline" size="sm" onClick={() => setIsImportProjectOpen(true)}>
                    <FolderSearch className="w-3.5 h-3.5 mr-1.5" />
                    {isKo ? '추출된 색상/토큰 반영' : 'Import Extracted Tokens'}
                  </Button>
                )}
              </div>
            </div>
            <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
              <PaletteManagerWorkspace />
            </div>
          </div>
        )}

        {onboardingStep === 3 && (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            <div className="shrink-0 px-6 py-3 bg-(--bg-primary) border-b border-(--border-subtle) flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <Layers className="w-4 h-4 text-(--accent-primary)" />
                <div>
                  <h2 className="text-sm font-bold text-(--text-primary)">
                    {isKo ? '3단계: 컴포넌트 만들기' : 'Step 3: Build Components'}
                  </h2>
                  <p className="text-xs text-(--text-secondary)">
                    {isKo
                      ? `총 ${components.length}개 컴포넌트가 등록되어 있습니다. 토큰 바인딩을 조정하거나 새 컴포넌트를 추가하세요.`
                      : `${components.length} components registered. Adjust token bindings or add new components.`}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {onboardingMode === 'existing' && (
                  <Button variant="outline" size="sm" onClick={() => setIsImportProjectOpen(true)}>
                    <FolderSearch className="w-3.5 h-3.5 mr-1.5" />
                    {isKo ? '기존 컴포넌트 가져오기' : 'Import Components'}
                  </Button>
                )}
                <Button variant="secondary" size="sm" onClick={() => setIsSubmitComponentOpen(true)}>
                  <Sparkles className="w-3.5 h-3.5 mr-1.5" />
                  {isKo ? '+ 새 컴포넌트 추가' : '+ Add Component'}
                </Button>
              </div>
            </div>
            {/* Side-menu selection: categories left, components in main pane */}
            <div className="flex-1 min-h-0 flex overflow-hidden">
              <aside className="w-52 shrink-0 border-r border-(--border-subtle) bg-(--bg-primary) p-3 space-y-3 overflow-y-auto">
                <Input
                  label={isKo ? '컴포넌트 검색' : 'Search components'}
                  value={pickQuery}
                  onChange={(e) => setPickQuery(e.target.value)}
                  placeholder="button, 폼, 차트…"
                />
                <div className="space-y-1">
                  <p className="text-xs font-bold text-(--text-secondary)">{isKo ? '프리셋' : 'Presets'}</p>
                  {INIT_PRESETS.map((preset) => (
                    <Button key={preset.id} variant="ghost" size="sm" className="w-full justify-start text-xs"
                      onClick={() => setPicked(new Set(preset.components))}>
                      {preset.labelKo} · {previewSelection(preset.components).installOrder.length}개
                    </Button>
                  ))}
                </div>
                <nav aria-label={isKo ? '컴포넌트 카테고리' : 'Component categories'} className="space-y-1">
                  <p className="text-xs font-bold text-(--text-secondary)">{isKo ? '카테고리' : 'Categories'}</p>
                  <Button variant={pickCategory === 'all' ? 'secondary' : 'ghost'} size="sm"
                    className="w-full justify-start text-xs" onClick={() => setPickCategory('all')}>
                    {isKo ? '전체' : 'All'} · {picked.size}개 선택
                  </Button>
                  {catalogByCategory().map(({ category, entries }) => (
                    <Button key={category} variant={pickCategory === category ? 'secondary' : 'ghost'} size="sm"
                      className="w-full justify-start text-xs" onClick={() => setPickCategory(category)}>
                      {INIT_CATEGORIES.find((c) => c.id === category)?.labelKo} ·{' '}
                      {entries.filter((e) => picked.has(e.id)).length}/{entries.length}
                    </Button>
                  ))}
                </nav>
              </aside>
              <section className="flex-1 min-w-0 flex flex-col overflow-hidden">
                <div className="flex-1 overflow-y-auto p-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                    {visibleEntries.map((entry) => (
                      <Card key={entry.id} className={`p-3 space-y-1 ${picked.has(entry.id) ? 'border-(--accent-primary)' : ''}`}>
                        <Checkbox
                          label={`${entry.name} (${entry.id})`}
                          checked={picked.has(entry.id)}
                          onChange={() => togglePicked(entry.id)}
                        />
                        <p className="text-xs text-(--text-secondary)">{entry.description}</p>
                        <Button variant="ghost" size="sm" className="text-xs px-0"
                          onClick={() => handleSelectComponent(entry.id)}>
                          {isKo ? '미리보기' : 'Preview'}
                        </Button>
                      </Card>
                    ))}
                    {visibleEntries.length === 0 && (
                      <p className="text-sm text-(--text-secondary)">{isKo ? '검색 결과가 없어요.' : 'No matches.'}</p>
                    )}
                  </div>
                </div>
                <div className="shrink-0 border-t border-(--border-subtle) bg-(--bg-primary) px-4 py-3 flex items-center justify-between gap-3">
                  <p className="text-xs text-(--text-secondary)">
                    {isKo
                      ? `선택 ${pickPreview.selected.length}개 · 의존성 포함 ${pickPreview.installOrder.length}개 설치`
                      : `${pickPreview.selected.length} selected · ${pickPreview.installOrder.length} installed with deps`}
                    {installState === 'done' && (isKo ? ' · 설치 완료' : ' · Installed')}
                    {installState === 'error' && (isKo ? ' · 설치 실패, 다시 시도해 주세요' : ' · Install failed')}
                    {installWarnings.map((warning) => (
                      <span key={warning} className="block font-medium text-(--text-primary)">{warning}</span>
                    ))}
                  </p>
                  <Button variant="primary" size="sm" disabled={picked.size === 0 || installState === 'busy'}
                    onClick={() => void installPicked()}>
                    {installState === 'busy' ? (isKo ? '설치 중…' : 'Installing…') : (isKo ? '선택한 컴포넌트 설치' : 'Install selected')}
                  </Button>
                </div>
              </section>
            </div>
          </div>
        )}

        {onboardingStep === 4 && (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            <div className="shrink-0 px-6 py-3 bg-(--bg-primary) border-b border-(--border-subtle) flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <SunMoon className="w-4 h-4 text-(--accent-primary)" />
                <div>
                  <h2 className="text-sm font-bold text-(--text-primary)">
                    {isKo ? '4단계: 테마 만들기 및 저장' : 'Step 4: Create Theme & Finish'}
                  </h2>
                  <p className="text-xs text-(--text-secondary)">
                    {isKo
                      ? '라이트/다크 테마를 구성한 뒤 하단의 [저장하고 Studio 시작하기]를 누르면 프로젝트에 반영됩니다.'
                      : 'Configure your light/dark theme and click Save & Launch Studio to write tokens.json and CSS.'}
                  </p>
                </div>
              </div>
            </div>
            <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
              <ThemeManagerWorkspace />
            </div>
          </div>
        )}
      </main>

      {/* Bottom Wizard Navigation Bar */}
      <footer className="shrink-0 w-full bg-(--bg-primary) border-t border-(--border-subtle) px-4 sm:px-6 py-3 flex items-center justify-between gap-4 z-20">
        <div>
          <Button
            variant="secondary"
            size="sm"
            disabled={onboardingStep === 1}
            onClick={handlePrev}
          >
            <ArrowLeft className="w-3.5 h-3.5 mr-1.5" />
            {isKo ? '이전 단계' : 'Previous'}
          </Button>
        </div>

        <div className="text-xs text-(--text-secondary) hidden sm:block">
          {isKo
            ? ONBOARDING_STEPS.find((s) => s.step === onboardingStep)?.descKo
            : ONBOARDING_STEPS.find((s) => s.step === onboardingStep)?.descEn}
        </div>

        <div className="flex items-center gap-2">
          {onboardingStep < 4 ? (
            <Button
              variant="primary"
              size="sm"
              disabled={onboardingStep === 1 && !canGoNextFromStep1}
              onClick={handleNext}
            >
              <span>{isKo ? '다음 단계' : 'Next Step'}</span>
              <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
            </Button>
          ) : (
            <Button
              variant="primary"
              size="sm"
              disabled={isSaving}
              onClick={() =>
                void completeOnboarding(
                  onboardingMode === 'new' && projectName.trim()
                    ? { name: projectName.trim() }
                    : undefined
                )
              }
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                  {isKo ? '저장 중...' : 'Saving...'}
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5 mr-1.5" />
                  {isKo ? '저장하고 Studio 시작하기' : 'Save & Launch Studio'}
                </>
              )}
            </Button>
          )}
        </div>
      </footer>
    </div>
  );
}
