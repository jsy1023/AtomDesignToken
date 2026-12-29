'use client';

import React, { useEffect, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  FileCode2,
  FolderSearch,
  Loader2,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  Checkbox,
  Input,
  Modal,
  NativeSelect,
  Textarea,
} from '@/components/ui';
import type { AtomComponentSubmissionSpec, StudioRegistry } from '@/lib/data/studioData';

interface ExtractedColorStat {
  value: string;
  count: number;
  sources: string[];
}

interface TokenMappingItem {
  original: string;
  replacement: string;
  type: 'color' | 'spacing' | 'radius' | 'typography' | 'tailwind-color';
  line: number;
}

interface DetectedCandidate {
  id: string;
  name: string;
  category: 'Form' | 'Layout' | 'Feedback' | 'Navigation' | 'Data';
  sourceKind: 'existing-component' | 'raw-html-pattern' | 'uploaded-snippet';
  occurrences: number;
  files: string[];
  detectedVariants: string[];
  detectedStatuses: string[];
  hardcodedCount: number;
  tokenMappings: TokenMappingItem[];
  sourcePreview?: string;
  tokenizedPreview?: string;
  spec: AtomComponentSubmissionSpec;
}

interface AnalysisReport {
  projectRoot: string;
  scannedFiles: number;
  suggestedBrandColor: string;
  extractedColors: ExtractedColorStat[];
  candidates: DetectedCandidate[];
}

interface TokenizedSnippetResult {
  name: string;
  tokenizedCode: string;
  appliedCount: number;
}

interface AppliedFileSummary {
  file: string;
  appliedCount: number;
}

interface StudioImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  locale: string;
  onImported: (result: {
    registry: StudioRegistry;
    importedComponents: string[];
    filesWritten: string[];
    specErrors?: Array<{ file: string; errors: string[] }>;
    templateErrors?: string[];
  }) => void;
}

const TOKEN_OVERRIDE_OPTIONS = [
  { label: '자동 매핑 유지', value: '' },
  { label: 'var(--accent-primary) / bg-(--accent-primary)', value: 'var(--accent-primary)' },
  { label: 'var(--bg-primary)', value: 'var(--bg-primary)' },
  { label: 'var(--bg-secondary)', value: 'var(--bg-secondary)' },
  { label: 'var(--text-primary)', value: 'var(--text-primary)' },
  { label: 'var(--text-secondary)', value: 'var(--text-secondary)' },
  { label: 'var(--border-subtle)', value: 'var(--border-subtle)' },
  { label: 'var(--atom-color-success)', value: 'var(--atom-color-success)' },
  { label: 'var(--atom-color-warning)', value: 'var(--atom-color-warning)' },
  { label: 'var(--atom-color-destructive)', value: 'var(--atom-color-destructive)' },
];

export function StudioImportModal({
  isOpen,
  onClose,
  locale,
  onImported,
}: StudioImportModalProps) {
  const [sourceMode, setSourceMode] = useState<'folder' | 'snippet'>('folder');
  const [targetPath, setTargetPath] = useState('');
  const [snippetName, setSnippetName] = useState('CustomCard.tsx');
  const [snippetCode, setSnippetCode] = useState('');
  const [uploadedFiles, setUploadedFiles] = useState<Array<{ name: string; content: string }>>([]);

  const [isScanning, setIsScanning] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<AnalysisReport | null>(null);
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});
  const [expandedPreviewIds, setExpandedPreviewIds] = useState<Record<string, boolean>>({});
  const [customReplacements, setCustomReplacements] = useState<Record<string, string>>({});

  const [applyBrandTheme, setApplyBrandTheme] = useState(true);
  const [registerToStudio, setRegisterToStudio] = useState(true);
  const [applyToSourceFiles, setApplyToSourceFiles] = useState(true);
  const [themeName, setThemeName] = useState('Imported Project Theme');
  const [brandColor, setBrandColor] = useState('var(--accent-primary)');

  const [applyResult, setApplyResult] = useState<{
    appliedFiles: AppliedFileSummary[];
    tokenizedSnippets: TokenizedSnippetResult[];
    filesWritten: string[];
    previousThemeId: string | null;
    activeThemeId: string | null;
  } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const runAnalyze = async (overrideFiles?: Array<{ name: string; content: string }>) => {
    setIsScanning(true);
    setError(null);
    setApplyResult(null);
    try {
      const payload =
        sourceMode === 'snippet'
          ? {
              files:
                overrideFiles && overrideFiles.length > 0
                  ? overrideFiles
                  : uploadedFiles.length > 0
                  ? uploadedFiles
                  : snippetCode.trim()
                  ? [{ name: snippetName.trim() || 'CustomComponent.tsx', content: snippetCode }]
                  : [],
            }
          : { targetPath: targetPath.trim() || undefined };

      if (sourceMode === 'snippet' && (!payload.files || payload.files.length === 0)) {
        setError(
          locale === 'ko'
            ? '컴포넌트 파일을 선택하거나 소스코드를 입력해 주세요.'
            : 'Please select component files or paste source code.'
        );
        setIsScanning(false);
        return;
      }

      const res = await fetch('/api/studio/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || '프로젝트 분석에 실패했습니다.');
        return;
      }
      const rep = data.report as AnalysisReport;
      setReport(rep);
      setBrandColor(rep.suggestedBrandColor || 'var(--accent-primary)');
      const initialSel: Record<string, boolean> = {};
      rep.candidates.forEach((c) => {
        initialSel[c.id] = true;
      });
      setSelectedIds(initialSel);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : '네트워크 오류가 발생했습니다.');
    } finally {
      setIsScanning(false);
    }
  };

  useEffect(() => {
    if (isOpen && sourceMode === 'folder' && !report) {
      void runAnalyze();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    const loaded: Array<{ name: string; content: string }> = [];
    for (let i = 0; i < fileList.length; i += 1) {
      const f = fileList[i];
      const text = await f.text();
      loaded.push({ name: f.name, content: text });
    }
    setUploadedFiles(loaded);
    if (loaded.length === 1) {
      setSnippetName(loaded[0].name);
      setSnippetCode(loaded[0].content);
    }
    await runAnalyze(loaded);
  };

  const toggleCandidate = (id: string) => {
    setSelectedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const togglePreview = (id: string) => {
    setExpandedPreviewIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleOverrideToken = (original: string, replacement: string) => {
    setCustomReplacements((prev) => {
      const next = { ...prev };
      if (!replacement) delete next[original];
      else next[original] = replacement;
      return next;
    });
  };

  const handleCopyText = (key: string, text: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    }
  };

  const handleImport = async () => {
    if (!report) return;
    setIsImporting(true);
    setError(null);
    try {
      const chosen = report.candidates.filter((c) => selectedIds[c.id]);
      const chosenSpecs = chosen.map((c) => c.spec);
      const targetFiles =
        sourceMode === 'folder' && applyToSourceFiles
          ? Array.from(new Set(chosen.flatMap((c) => c.files)))
          : [];
      const snippets =
        sourceMode === 'snippet'
          ? chosen
              .filter((c) => c.sourcePreview)
              .map((c) => ({ name: c.files[0] || `${c.id}.tsx`, content: c.sourcePreview || '' }))
          : [];

      const res = await fetch('/api/studio/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          themeName: applyBrandTheme ? themeName : undefined,
          brandColor: applyBrandTheme ? brandColor : undefined,
          specs: chosenSpecs,
          targetPath: sourceMode === 'folder' ? targetPath.trim() || undefined : undefined,
          registerToStudio,
          applyToSourceFiles: sourceMode === 'folder' && applyToSourceFiles,
          targetFiles,
          customReplacements,
          sourceSnippets: snippets,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError((data.errors || []).join(' | ') || '가져오기 적용에 실패했습니다.');
        return;
      }

      onImported({
        registry: data.registry,
        importedComponents: data.importedComponents || [],
        filesWritten: data.filesWritten || [],
        specErrors: data.specErrors || [],
        templateErrors: data.templateErrors || [],
      });

      const hasSnippets = Array.isArray(data.tokenizedSnippets) && data.tokenizedSnippets.length > 0;
      const hasApplied = Array.isArray(data.appliedFiles) && data.appliedFiles.length > 0;
      // Brand-theme apply replaces the designer's chosen active theme; keep
      // the result panel open so the switch (and how to undo it) is visible
      // instead of closing silently.
      const themeSwitched =
        typeof data.previousThemeId === 'string' &&
        typeof data.activeThemeId === 'string' &&
        data.previousThemeId !== data.activeThemeId;

      if (hasSnippets || hasApplied || themeSwitched) {
        setApplyResult({
          appliedFiles: data.appliedFiles || [],
          tokenizedSnippets: data.tokenizedSnippets || [],
          filesWritten: data.filesWritten || [],
          previousThemeId: data.previousThemeId ?? null,
          activeThemeId: data.activeThemeId ?? null,
        });
      } else {
        onClose();
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : '가져오기 중 오류가 발생했습니다.');
    } finally {
      setIsImporting(false);
    }
  };

  const selectedCount = report
    ? report.candidates.filter((c) => selectedIds[c.id]).length
    : 0;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        locale === 'ko'
          ? '프로젝트 컴포넌트 불러오기 · 토큰화 · 적용'
          : 'Import · Tokenize · Apply Project Components'
      }
    >
      <div className="space-y-4">
        {/* Step 1: Source Mode & Target Selection */}
        <div className="flex items-center gap-2 border-b border-(--border-subtle) pb-2.5">
          <Button
            variant={sourceMode === 'folder' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => {
              setSourceMode('folder');
              setApplyResult(null);
            }}
            className="text-xs flex items-center gap-1.5"
          >
            <FolderSearch className="w-3.5 h-3.5" />
            <span>{locale === 'ko' ? '1. 프로젝트 폴더 스캔' : '1. Scan Project Folder'}</span>
          </Button>
          <Button
            variant={sourceMode === 'snippet' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => {
              setSourceMode('snippet');
              setApplyResult(null);
            }}
            className="text-xs flex items-center gap-1.5"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{locale === 'ko' ? '2. 파일 / 코드 직접 불러오기' : '2. Upload File / Paste Code'}</span>
          </Button>
        </div>

        {sourceMode === 'folder' ? (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-2">
            <div className="flex-1">
              <Input
                label={
                  locale === 'ko'
                    ? '대상 프로젝트 경로 (비워두면 현재 프로젝트 스캔)'
                    : 'Target Project Path (leave empty for current project)'
                }
                placeholder="예: C:\projects\my-app 또는 examples/mib-browser"
                value={targetPath}
                onChange={(e) => setTargetPath(e.target.value)}
              />
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void runAnalyze()}
              disabled={isScanning}
              className="shrink-0 h-9 px-3 flex items-center gap-1.5 text-xs"
            >
              {isScanning ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FolderSearch className="w-3.5 h-3.5" />
              )}
              <span>{locale === 'ko' ? '불러오기 스캔' : 'Scan'}</span>
            </Button>
          </div>
        ) : (
          <Card className="p-3 bg-(--bg-secondary)/50 border border-(--border-subtle) space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <Input
                type="file"
                label={locale === 'ko' ? '컴포넌트 파일 선택 (.tsx/.jsx/.css)' : 'Select Component Files'}
                multiple
                accept=".tsx,.jsx,.ts,.js,.css,.scss"
                onChange={(e) => void handleFileUpload(e)}
              />
              <Input
                label={locale === 'ko' ? '컴포넌트 파일명' : 'Component Filename'}
                value={snippetName}
                onChange={(e) => setSnippetName(e.target.value)}
                placeholder="CustomButton.tsx"
              />
            </div>
            <Textarea
              label={locale === 'ko' ? '또는 컴포넌트 코드 붙여넣기' : 'Or Paste Component Code'}
              rows={4}
              value={snippetCode}
              onChange={(e) => setSnippetCode(e.target.value)}
              // atom-ignore-next-line
              placeholder='<div className="bg-blue-600 text-white px-4 py-2 rounded-lg">저장</div>'
            />
            <div className="flex justify-end">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => void runAnalyze()}
                disabled={isScanning}
                className="text-xs flex items-center gap-1.5"
              >
                {isScanning ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Code2 className="w-3.5 h-3.5" />
                )}
                <span>{locale === 'ko' ? '코드 토큰화 분석' : 'Analyze Code'}</span>
              </Button>
            </div>
          </Card>
        )}

        {error && (
          <div className="p-3 rounded-(--radius-sm) bg-(--atom-color-destructive)/10 border border-(--atom-color-destructive)/30 text-xs text-(--atom-color-destructive)">
            {error}
          </div>
        )}

        {isScanning && !report && (
          <div className="py-10 flex flex-col items-center justify-center gap-2 text-xs text-(--text-secondary)">
            <Loader2 className="w-5 h-5 animate-spin text-(--accent-primary)" />
            <span>{locale === 'ko' ? '컴포넌트 및 스타일 토큰 분석 중...' : 'Analyzing components & tokens...'}</span>
          </div>
        )}

        {report && (
          <>
            {/* Extracted Brand Theme Section */}
            <Card className="p-3 bg-(--bg-secondary)/60 border border-(--border-subtle) space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <Checkbox
                  checked={applyBrandTheme}
                  onChange={(e) => setApplyBrandTheme(e.target.checked)}
                  label={
                    locale === 'ko'
                      ? `추출된 브랜드 테마 반영 (스캔 파일 ${report.scannedFiles}개)`
                      : `Apply extracted brand theme (${report.scannedFiles} files)`
                  }
                />
                <Badge variant="info">{brandColor}</Badge>
              </div>

              {applyBrandTheme && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <Input
                    label={locale === 'ko' ? '테마 이름' : 'Theme Name'}
                    value={themeName}
                    onChange={(e) => setThemeName(e.target.value)}
                  />
                  <Input
                    label={locale === 'ko' ? '대표 브랜드 컬러 (HEX)' : 'Brand Color (HEX)'}
                    value={brandColor}
                    onChange={(e) => setBrandColor(e.target.value)}
                  />
                </div>
              )}

              {report.extractedColors.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {report.extractedColors.slice(0, 8).map((c) => (
                    <Button
                      key={c.value}
                      variant="secondary"
                      size="sm"
                      onClick={() => setBrandColor(c.value)}
                      className="h-6 px-2 text-xs font-mono flex items-center gap-1.5"
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-(--border-strong)"
                        style={{ backgroundColor: c.value }}
                      />
                      <span>{c.value}</span>
                      <span className="text-(--text-muted)">({c.count})</span>
                    </Button>
                  ))}
                </div>
              )}
            </Card>

            {/* Detected Component Candidates & Tokenization Mappings */}
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              <div className="text-xs font-semibold text-(--text-secondary)">
                {locale === 'ko'
                  ? `토큰화 대상 컴포넌트 (${selectedCount}/${report.candidates.length} 선택됨)`
                  : `Tokenization Candidates (${selectedCount}/${report.candidates.length} selected)`}
              </div>

              {report.candidates.length === 0 ? (
                <Card className="p-4 text-center text-xs text-(--text-secondary)">
                  {locale === 'ko'
                    ? '감지된 컴포넌트 후보가 없습니다. 경로를 확인하거나 코드를 직접 붙여넣어 보세요.'
                    : 'No component candidates detected.'}
                </Card>
              ) : (
                report.candidates.map((cand) => {
                  const isExpanded = Boolean(expandedPreviewIds[cand.id]);
                  const uniqueMappings = cand.tokenMappings.filter(
                    (m, idx, arr) =>
                      arr.findIndex((x) => x.original === m.original && x.replacement === m.replacement) === idx
                  );

                  return (
                    <Card
                      key={cand.id}
                      className="p-3 border border-(--border-subtle) space-y-2"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <Checkbox
                            checked={Boolean(selectedIds[cand.id])}
                            onChange={() => toggleCandidate(cand.id)}
                            label={`${cand.name} (${cand.id})`}
                          />
                          <div className="text-xs font-mono text-(--text-secondary) pl-6 truncate">
                            {cand.files.slice(0, 2).join(', ')}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <Badge variant={cand.hardcodedCount > 0 ? 'warning' : 'success'}>
                            {locale === 'ko'
                              ? `토큰 매핑 ${cand.hardcodedCount}건`
                              : `${cand.hardcodedCount} tokens`}
                          </Badge>
                          <Badge variant="default">{cand.category}</Badge>
                          {(uniqueMappings.length > 0 || cand.tokenizedPreview) && (
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => togglePreview(cand.id)}
                              className="h-6 px-2 text-xs"
                            >
                              {isExpanded
                                ? locale === 'ko'
                                  ? '접기'
                                  : 'Hide'
                                : locale === 'ko'
                                ? '매핑/코드'
                                : 'Inspect'}
                            </Button>
                          )}
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="pl-6 pt-2 border-t border-(--border-subtle) space-y-2">
                          {uniqueMappings.length > 0 && (
                            <div className="space-y-1.5">
                              <div className="text-xs font-semibold text-(--text-secondary)">
                                {locale === 'ko' ? '감지된 하드코딩 → 토큰 매핑' : 'Detected Hardcoding → Token Mapping'}
                              </div>
                              <div className="space-y-1 max-h-32 overflow-y-auto">
                                {uniqueMappings.slice(0, 10).map((m) => (
                                  <div
                                    key={`${m.original}-${m.line}`}
                                    className="flex items-center justify-between gap-2 text-xs font-mono bg-(--bg-secondary) px-2 py-1 rounded-(--radius-sm)"
                                  >
                                    <span className="truncate text-(--atom-color-destructive)">
                                      {m.original}
                                    </span>
                                    <span className="text-(--text-muted)">→</span>
                                    <NativeSelect
                                      value={customReplacements[m.original] || ''}
                                      onChange={(e) => handleOverrideToken(m.original, e.target.value)}
                                      className="text-xs h-6 py-0 px-1.5 max-w-52"
                                      aria-label={`${m.original} 매핑 토큰 선택`}
                                    >
                                      <option value="">{m.replacement} (자동)</option>
                                      {TOKEN_OVERRIDE_OPTIONS.filter((o) => o.value).map((opt) => (
                                        <option key={opt.value} value={opt.value}>
                                          {opt.label}
                                        </option>
                                      ))}
                                    </NativeSelect>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {cand.tokenizedPreview && (
                            <div className="space-y-1">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold text-(--text-secondary)">
                                  {locale === 'ko' ? '토큰화 코드 미리보기' : 'Tokenized Code Preview'}
                                </span>
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  onClick={() => handleCopyText(cand.id, cand.tokenizedPreview || '')}
                                  className="h-6 px-2 text-xs flex items-center gap-1"
                                >
                                  {copiedKey === cand.id ? (
                                    <Check className="w-3 h-3 text-(--atom-color-success)" />
                                  ) : (
                                    <Copy className="w-3 h-3" />
                                  )}
                                  <span>{copiedKey === cand.id ? '복사됨' : '복사'}</span>
                                </Button>
                              </div>
                              <pre className="p-2 rounded-(--radius-sm) bg-(--bg-secondary) border border-(--border-subtle) text-xs font-mono overflow-x-auto max-h-32 text-(--text-primary)">
                                {cand.tokenizedPreview}
                              </pre>
                            </div>
                          )}
                        </div>
                      )}
                    </Card>
                  );
                })
              )}
            </div>

            {/* Step 3: Apply Options */}
            <Card className="p-3 bg-(--bg-secondary)/40 border border-(--border-subtle) space-y-2">
              <div className="text-xs font-semibold text-(--text-primary)">
                {locale === 'ko' ? '적용 방식 선택' : 'Apply Options'}
              </div>
              <Checkbox
                checked={registerToStudio}
                onChange={(e) => setRegisterToStudio(e.target.checked)}
                label={
                  locale === 'ko'
                    ? '스튜디오 SSOT에 컴포넌트 등록 (tokens/tokens.json & components/ui 생성)'
                    : 'Register components to Studio SSOT (tokens.json & components/ui)'
                }
              />
              {sourceMode === 'folder' && (
                <Checkbox
                  checked={applyToSourceFiles}
                  onChange={(e) => setApplyToSourceFiles(e.target.checked)}
                  label={
                    locale === 'ko'
                      ? '원본 컴포넌트 파일에 토큰 코드 직접 적용 (하드코딩 → 시맨틱 CSS 변수 치환)'
                      : 'Apply tokenized code directly to original component files'
                  }
                />
              )}
            </Card>
          </>
        )}

        {/* Result Summary after Apply */}
        {applyResult && (
          <Card className="p-3 border border-(--atom-color-success)/40 bg-(--atom-color-success)/5 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-(--atom-color-success)">
              <FileCode2 className="w-4 h-4" />
              <span>
                {locale === 'ko'
                  ? `토큰화 및 적용 완료! (반영 파일 ${applyResult.filesWritten.length}개)`
                  : `Tokenization applied! (${applyResult.filesWritten.length} files updated)`}
              </span>
            </div>
            {applyResult.previousThemeId &&
              applyResult.activeThemeId &&
              applyResult.previousThemeId !== applyResult.activeThemeId && (
                <div className="text-xs text-(--atom-color-warning)">
                  {locale === 'ko'
                    ? `활성 테마가 ${applyResult.previousThemeId}에서 ${applyResult.activeThemeId}(으)로 바뀌었습니다. 되돌리려면: npx atomsystem theme --set=${applyResult.previousThemeId}`
                    : locale === 'ja'
                    ? `アクティブテーマが ${applyResult.previousThemeId} から ${applyResult.activeThemeId} に変わりました。戻すには: npx atomsystem theme --set=${applyResult.previousThemeId}`
                    : `Active theme changed from ${applyResult.previousThemeId} to ${applyResult.activeThemeId}. To restore: npx atomsystem theme --set=${applyResult.previousThemeId}`}
                </div>
              )}
            {applyResult.appliedFiles.map((af) => (
              <div key={af.file} className="text-xs font-mono text-(--text-secondary)">
                • {af.file} ({af.appliedCount}건 치환됨)
              </div>
            ))}
            {applyResult.tokenizedSnippets.map((sn) => (
              <div key={sn.name} className="space-y-1 pt-1">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span>
                    {sn.name} ({sn.appliedCount}건 토큰화)
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleCopyText(`res-${sn.name}`, sn.tokenizedCode)}
                    className="h-6 px-2 text-xs flex items-center gap-1"
                  >
                    {copiedKey === `res-${sn.name}` ? (
                      <Check className="w-3 h-3 text-(--atom-color-success)" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    <span>{copiedKey === `res-${sn.name}` ? '복사됨' : '결과 코드 복사'}</span>
                  </Button>
                </div>
                <pre className="p-2 rounded-(--radius-sm) bg-(--bg-primary) border border-(--border-subtle) text-xs font-mono overflow-x-auto max-h-36">
                  {sn.tokenizedCode}
                </pre>
              </div>
            ))}
          </Card>
        )}

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-(--border-subtle)">
          <Button variant="secondary" size="sm" onClick={onClose}>
            {applyResult ? (locale === 'ko' ? '닫기' : 'Close') : locale === 'ko' ? '취소' : 'Cancel'}
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => void handleImport()}
            disabled={isScanning || isImporting || !report}
            className="flex items-center gap-1.5"
          >
            {isImporting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            <span>
              {locale === 'ko'
                ? `토큰화 & 적용 (${selectedCount}개)`
                : `Tokenize & Apply (${selectedCount})`}
            </span>
          </Button>
        </div>
      </div>
    </Modal>
  );
}
