'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Badge, Button, Modal, NativeSelect, TokenSelect } from '@/components/ui';
import { Eye, RotateCcw, Sliders } from 'lucide-react';
import { ComponentInteractiveStatus } from '@/lib/data/studioData';
import { ComponentCatalogService } from '@/lib/services/studioStore';
import { useStudio } from '@/components/studio/context/StudioContext';
import { StudioLivePreview } from '@/components/studio/StudioLivePreview';
import { formatLocaleText } from '@/lib/utils/localeFormat';

export function TokenBindingModal() {
  const {
    locale,
    t,
    isTokenEditorOpen,
    setIsTokenEditorOpen,
    currentComponent,
    currentType,
    currentVariable,
    currentStatusProps,
    paletteVariables,
    inspectorStatusTab,
    handleSelectVariable,
    handleSelectInspectorStatus,
    handleApplyVariableBindings,
    getPaletteValue,
    stageSizes,
    stageIconSlots,
  } = useStudio();

  const [draftBindings, setDraftBindings] = useState<Record<string, Record<string, string>>>({});
  const [previewSize, setPreviewSize] = useState<'sm' | 'md' | 'lg'>('md');
  const [previewIconSlot, setPreviewIconSlot] = useState<'none' | 'left' | 'right' | 'icon-only'>(
    'none'
  );

  useEffect(() => {
    if (!isTokenEditorOpen) return;
    setDraftBindings({});
    const typeId = currentType?.id || '';
    setPreviewSize(stageSizes[typeId] || 'md');
    setPreviewIconSlot(stageIconSlots[typeId] || 'none');
  }, [isTokenEditorOpen, currentComponent.id, currentType?.id, stageSizes, stageIconSlots]);

  const baseVariable = useMemo(() => {
    if (!currentVariable) return currentVariable;
    return ComponentCatalogService.resolveVariableForType(currentVariable, currentType?.id);
  }, [currentVariable, currentType?.id]);

  const draftVariable = useMemo(() => {
    if (!baseVariable) return baseVariable;
    const varDraft = draftBindings[baseVariable.id];
    if (!varDraft) return baseVariable;
    return {
      ...baseVariable,
      tokenBindings: {
        ...baseVariable.tokenBindings,
        ...varDraft,
      },
    };
  }, [baseVariable, draftBindings]);

  const pendingChangeCount = useMemo(
    () =>
      Object.values(draftBindings).reduce((sum, entries) => sum + Object.keys(entries).length, 0),
    [draftBindings]
  );

  const handleDraftChange = (propertyKey: string, newPaletteId: string) => {
    if (!baseVariable) return;
    const originalId = baseVariable.tokenBindings[propertyKey];
    setDraftBindings((prev) => {
      const nextVar = { ...(prev[baseVariable.id] || {}) };
      if (newPaletteId === originalId) {
        delete nextVar[propertyKey];
      } else {
        nextVar[propertyKey] = newPaletteId;
      }
      const next = { ...prev };
      if (Object.keys(nextVar).length === 0) {
        delete next[baseVariable.id];
      } else {
        next[baseVariable.id] = nextVar;
      }
      return next;
    });
  };

  const handleApply = () => {
    if (pendingChangeCount > 0) {
      handleApplyVariableBindings(draftBindings, currentType?.id);
    }
    setIsTokenEditorOpen(false);
  };

  const previewStatus: ComponentInteractiveStatus =
    inspectorStatusTab === 'all' ? 'default' : inspectorStatusTab;

  return (
    <Modal
      isOpen={isTokenEditorOpen}
      onClose={() => setIsTokenEditorOpen(false)}
      size="2xl"
      title={
        locale === 'ko'
          ? `토큰 바인딩 편집 — ${formatLocaleText(currentComponent.name, locale)}`
          : `Edit Token Bindings — ${formatLocaleText(currentComponent.name, locale)}`
      }
    >
      <div className="flex flex-col gap-4 h-[76vh] max-h-[680px] min-h-[460px]">
        {/* 2-Column Split: Preview (Left) | Editor (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-0 flex-1 overflow-hidden">
          {/* Left: Live Preview Pane */}
          <section className="lg:col-span-5 flex flex-col gap-3 p-4 rounded-(--radius) bg-(--bg-secondary)/30 border border-(--border-subtle) min-h-0 h-full overflow-y-auto studio-scrollbar">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5">
                <Eye className="w-4 h-4 text-(--accent-primary)" />
                <span className="text-xs font-bold text-(--text-primary)">
                  {locale === 'ko' ? '미리보기' : 'Preview'}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <Badge variant="primary">TYPE: {currentType?.name || 'Solid'}</Badge>
                <Badge variant="neutral">{previewStatus.toUpperCase()}</Badge>
              </div>
            </div>

            <div className="flex-1 min-h-[200px] rounded-(--radius) bg-(--bg-primary) border border-(--border-subtle) p-6 flex items-center justify-center shadow-2xs">
              {currentType && draftVariable && (
                <StudioLivePreview
                  componentId={currentComponent.id}
                  type={currentType}
                  variable={draftVariable}
                  size={previewSize}
                  iconSlot={previewIconSlot}
                  getPaletteValue={getPaletteValue}
                  status={previewStatus}
                />
              )}
            </div>

            {/* Preview quick options */}
            <div className="grid grid-cols-2 gap-2">
              <div className="flex flex-col gap-1">
                <span className="text-[11px] font-semibold text-(--text-secondary)">
                  {locale === 'ko' ? '크기 (size)' : 'Size'}
                </span>
                <NativeSelect
                  value={previewSize}
                  onChange={(e) => setPreviewSize(e.target.value as 'sm' | 'md' | 'lg')}
                  className="text-xs py-1 px-2 h-auto"
                  aria-label={locale === 'ko' ? '미리보기 크기' : 'Preview Size'}
                >
                  <option value="sm">Small (sm)</option>
                  <option value="md">Medium (md)</option>
                  <option value="lg">Large (lg)</option>
                </NativeSelect>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[11px] font-semibold text-(--text-secondary)">
                  {locale === 'ko' ? '아이콘 슬롯' : 'Icon Slot'}
                </span>
                <NativeSelect
                  value={previewIconSlot}
                  onChange={(e) =>
                    setPreviewIconSlot(
                      e.target.value as 'none' | 'left' | 'right' | 'icon-only'
                    )
                  }
                  className="text-xs py-1 px-2 h-auto"
                  aria-label={locale === 'ko' ? '미리보기 아이콘 슬롯' : 'Preview Icon Slot'}
                >
                  <option value="none">{locale === 'ko' ? '없음 (none)' : 'None'}</option>
                  <option value="left">{locale === 'ko' ? '왼쪽 (left)' : 'Left'}</option>
                  <option value="right">{locale === 'ko' ? '오른쪽 (right)' : 'Right'}</option>
                  <option value="icon-only">
                    {locale === 'ko' ? '아이콘 전용' : 'Icon Only'}
                  </option>
                </NativeSelect>
              </div>
            </div>

            <p className="text-[11px] text-(--text-muted) leading-relaxed">
              {locale === 'ko'
                ? '우측 편집 영역에서 토큰을 변경하면 이 미리보기에 즉시 반영되며, 하단의 [적용] 버튼을 누르면 스튜디오에 최종 저장됩니다.'
                : 'Changes in the editor update this preview live. Click Apply below to commit changes to Studio.'}
            </p>
          </section>

          {/* Right: Editor Pane */}
          <section className="lg:col-span-7 flex flex-col gap-3 rounded-(--radius) border border-(--border-subtle) bg-(--bg-secondary)/20 overflow-hidden min-h-0 h-full">
            <div className="p-3.5 shrink-0 flex flex-col gap-2.5 border-b border-(--border-subtle) bg-(--bg-secondary)/50">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <Sliders className="w-4 h-4 text-(--accent-primary)" />
                  <span className="text-xs font-bold text-(--text-primary)">
                    {locale === 'ko' ? '편집 영역' : 'Token Editor'}
                  </span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-(--bg-primary) text-(--text-secondary) font-semibold border border-(--border-subtle)">
                    TYPE: {currentType?.id || 'default'}
                  </span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-(--accent-primary)/10 text-(--accent-primary) font-bold border border-(--accent-primary)/20">
                    [{inspectorStatusTab.toUpperCase()}] {currentStatusProps.length}
                    {locale === 'ko' ? '개 속성' : ' props'}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-mono font-bold text-(--text-muted)">
                    VALUE:
                  </span>
                  <NativeSelect
                    value={currentVariable?.id}
                    onChange={(e) => handleSelectVariable(e.target.value)}
                    className="text-xs font-mono font-bold py-1 px-2 h-auto max-w-[200px]"
                    aria-label="VALUE"
                  >
                    {currentComponent.variables.map((v) => (
                      <option key={v.id} value={v.id}>
                        {formatLocaleText(v.name, locale)} ({v.id})
                      </option>
                    ))}
                  </NativeSelect>
                </div>
              </div>

              {/* 6-Column Status Selector */}
              <div className="grid grid-cols-6 gap-1">
                {[
                  { status: 'default', label: locale === 'ko' ? '기본' : 'Default' },
                  { status: 'hover', label: locale === 'ko' ? '호버' : 'Hover' },
                  { status: 'active', label: locale === 'ko' ? '클릭' : 'Active' },
                  { status: 'focus', label: locale === 'ko' ? '포커스' : 'Focus' },
                  { status: 'disabled', label: locale === 'ko' ? '비활성' : 'Disabled' },
                  { status: 'all', label: locale === 'ko' ? '전체' : 'All' },
                ].map((item) => {
                  const isCurrent = inspectorStatusTab === item.status;
                  return (
                    <Button
                      key={item.status}
                      variant={isCurrent ? 'primary' : 'secondary'}
                      size="sm"
                      onClick={() =>
                        handleSelectInspectorStatus(
                          item.status as ComponentInteractiveStatus | 'all'
                        )
                      }
                      className={`text-[11px] py-1 px-1 h-auto font-semibold whitespace-nowrap text-center ${
                        isCurrent
                          ? 'bg-(--accent-primary) text-(--bg-primary) shadow-xs font-bold'
                          : 'bg-(--bg-primary) hover:bg-(--bg-secondary) text-(--text-secondary) border border-(--border-subtle)'
                      }`}
                    >
                      <span>{item.label}</span>
                    </Button>
                  );
                })}
              </div>
            </div>

            {/* Scrollable Token Property List */}
            <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-2.5 studio-scrollbar">
              {currentStatusProps.map((prop) => {
                const boundPaletteId = ComponentCatalogService.resolveBoundPaletteId(
                  draftVariable,
                  prop
                );
                const isModified = Boolean(
                  currentVariable && draftBindings[currentVariable.id]?.[prop.key] !== undefined
                );
                const matchedPalette = paletteVariables.find((p) => p.id === boundPaletteId);
                const relevantPalettes =
                  prop.category === 'color'
                    ? paletteVariables.filter(
                        (p) => p.category === 'color' || p.category === 'status'
                      )
                    : prop.category === 'spacing' || prop.category === 'size'
                    ? paletteVariables.filter(
                        (p) => p.category === 'spacing' || p.category === 'size'
                      )
                    : paletteVariables.filter((p) => p.category === prop.category);

                return (
                  <div
                    key={prop.key}
                    className={`p-2.5 rounded-(--radius-sm) bg-(--bg-primary) border space-y-1.5 shadow-2xs ${
                      isModified ? 'border-(--accent-primary)' : 'border-(--border-subtle)'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-(--text-primary) flex items-center gap-2 min-w-0 truncate">
                        {prop.category === 'color' && (
                          <span
                            style={{
                              backgroundColor: matchedPalette?.value || 'var(--border-subtle)',
                            }}
                            className="w-3.5 h-3.5 rounded-full border border-(--border-subtle) shrink-0 shadow-2xs"
                          />
                        )}
                        <span className="truncate">{formatLocaleText(prop.label, locale)}</span>
                        {isModified && (
                          <Badge variant="warning">
                            {locale === 'ko' ? '수정됨' : 'Modified'}
                          </Badge>
                        )}
                      </span>
                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-(--bg-secondary) text-(--accent-primary) border border-(--border-subtle) font-bold shrink-0">
                        var({boundPaletteId})
                      </span>
                    </div>

                    <div className="flex items-center gap-2 min-w-0">
                      <TokenSelect
                        options={relevantPalettes.map((pal) => ({
                          id: pal.id,
                          name: formatLocaleText(pal.name, locale),
                          value: pal.value,
                          category: pal.category,
                          family: pal.family,
                          description: pal.description,
                        }))}
                        value={boundPaletteId}
                        onChange={(val) => handleDraftChange(prop.key, val)}
                        placeholder={t('selectPalettePlaceholder')}
                        className="flex-1 min-w-0"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Footer Actions: Apply on Confirm */}
        <div className="flex items-center justify-between gap-2 pt-3 border-t border-(--border-subtle) shrink-0">
          <div className="flex items-center gap-2">
            {pendingChangeCount > 0 ? (
              <>
                <Badge variant="warning">
                  {locale === 'ko'
                    ? `${pendingChangeCount}개 변경 대기 중`
                    : `${pendingChangeCount} pending`}
                </Badge>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setDraftBindings({})}
                  className="text-xs flex items-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{locale === 'ko' ? '초기화' : 'Reset'}</span>
                </Button>
              </>
            ) : (
              <span className="text-xs text-(--text-muted)">
                {locale === 'ko'
                  ? '변경된 토큰이 없습니다.'
                  : 'No pending token changes.'}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setIsTokenEditorOpen(false)}
            >
              {locale === 'ko' ? '취소' : 'Cancel'}
            </Button>
            <Button variant="primary" size="sm" onClick={handleApply}>
              {locale === 'ko' ? '적용' : 'Apply'}
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
