'use client';

import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui';
import { StudioTheme } from '@/lib/data/themeData';
import { PaletteVariable } from '@/lib/data/studioData';
import { useStudio } from '@/components/studio/context/StudioContext';
import { Save, Sliders } from 'lucide-react';
import { ThemeEditorMetaSection } from '@/components/studio/themeEditor/ThemeEditorMetaSection';
import { ThemeEditorPaletteSections } from '@/components/studio/themeEditor/ThemeEditorPaletteSections';
import { ThemeEditorTypesPreviewSection } from '@/components/studio/themeEditor/ThemeEditorTypesPreviewSection';

export interface StudioThemeEditorModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit' | 'duplicate';
  baseTheme?: StudioTheme | null;
  themes: StudioTheme[];
  colorPalettes: PaletteVariable[];
  locale: string;
  onClose: () => void;
  onCreateTheme: (newTheme: StudioTheme) => void;
  onUpdateTheme: (updatedTheme: StudioTheme) => void;
}

export function StudioThemeEditorModal({
  isOpen,
  mode,
  baseTheme,
  themes,
  colorPalettes,
  locale,
  onClose,
  onCreateTheme,
  onUpdateTheme,
}: StudioThemeEditorModalProps) {
  const { components } = useStudio();
  const isEditing = mode === 'edit' && !!baseTheme;
  const [formComponentTypes, setFormComponentTypes] = useState<Record<string, string>>({});

  const findPaletteById = (id?: string) => colorPalettes.find((p) => p.id === id);
  const findPaletteByValue = (val?: string) =>
    colorPalettes.find((p) => p.value.toLowerCase() === val?.toLowerCase());

  const [formName, setFormName] = useState('');
  const [formId, setFormId] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formMode, setFormMode] = useState<'light' | 'dark'>('light');
  const [formBorderRadius, setFormBorderRadius] = useState('8px');

  const [formPrimaryPalId, setFormPrimaryPalId] = useState('--atom-palette-blue-600');
  const [formPrimaryHoverPalId, setFormPrimaryHoverPalId] = useState('--atom-palette-blue-700');
  const [formPrimaryLightPalId, setFormPrimaryLightPalId] = useState('--atom-palette-blue-50');
  const [formSecondaryPalId, setFormSecondaryPalId] = useState('--atom-palette-gray-200');
  const [formSecondaryHoverPalId, setFormSecondaryHoverPalId] = useState('--atom-palette-gray-300');
  const [formSecondaryLightPalId, setFormSecondaryLightPalId] = useState('--atom-palette-gray-50');
  const [formBgPrimaryPalId, setFormBgPrimaryPalId] = useState('--atom-palette-white');
  const [formBgSecondaryPalId, setFormBgSecondaryPalId] = useState('--atom-palette-gray-50');
  const [formTextPrimaryPalId, setFormTextPrimaryPalId] = useState('--atom-palette-gray-900');
  const [formTextSecondaryPalId, setFormTextSecondaryPalId] = useState('--atom-palette-gray-700');
  const [formTextMutedPalId, setFormTextMutedPalId] = useState('--atom-palette-gray-500');
  const [formBorderSubtlePalId, setFormBorderSubtlePalId] = useState('--atom-palette-gray-200');
  const [formBorderStrongPalId, setFormBorderStrongPalId] = useState('--atom-palette-gray-300');
  const [formStatusSuccessPalId, setFormStatusSuccessPalId] = useState('--atom-palette-emerald-700');
  const [formStatusDangerPalId, setFormStatusDangerPalId] = useState('--atom-palette-rose-600');
  const [formStatusWarningPalId, setFormStatusWarningPalId] = useState('--atom-palette-amber-700');

  useEffect(() => {
    if (!isOpen) return;
    if ((mode === 'edit' || mode === 'duplicate') && baseTheme) {
      const pb = baseTheme.paletteBindings || {};
      setFormName(
        mode === 'duplicate'
          ? `${baseTheme.name} (${locale === 'ko' ? '커스텀' : 'Custom'})`
          : baseTheme.name
      );
      setFormId(mode === 'duplicate' ? `${baseTheme.id}-custom` : baseTheme.id);
      setFormDesc(
        mode === 'duplicate'
          ? `${baseTheme.name} 기반의 팔레트 커스텀 테마`
          : baseTheme.description
      );
      setFormMode(baseTheme.mode);
      setFormBorderRadius(baseTheme.borderRadius);
      setFormComponentTypes(baseTheme.componentTypes || {});

      setFormPrimaryPalId(pb.primary || findPaletteByValue(baseTheme.colors.primary)?.id || '--atom-palette-blue-600');
      setFormPrimaryHoverPalId(pb.primaryHover || findPaletteByValue(baseTheme.colors.primaryHover)?.id || '--atom-palette-blue-700');
      setFormPrimaryLightPalId(pb.primaryLight || findPaletteByValue(baseTheme.colors.primaryLight)?.id || '--atom-palette-blue-50');
      setFormSecondaryPalId(pb.secondary || findPaletteByValue(baseTheme.colors.secondary || '')?.id || (baseTheme.mode === 'dark' ? '--atom-palette-gray-700' : '--atom-palette-gray-200'));
      setFormSecondaryHoverPalId(pb.secondaryHover || findPaletteByValue(baseTheme.colors.secondaryHover || '')?.id || (baseTheme.mode === 'dark' ? '--atom-palette-gray-600' : '--atom-palette-gray-300'));
      setFormSecondaryLightPalId(pb.secondaryLight || findPaletteByValue(baseTheme.colors.secondaryLight || '')?.id || (baseTheme.mode === 'dark' ? '--atom-palette-gray-800' : '--atom-palette-gray-50'));
      setFormBgPrimaryPalId(pb.bgPrimary || findPaletteByValue(baseTheme.colors.bgPrimary)?.id || (baseTheme.mode === 'dark' ? '--atom-palette-gray-900' : '--atom-palette-white'));
      setFormBgSecondaryPalId(pb.bgSecondary || findPaletteByValue(baseTheme.colors.bgSecondary)?.id || (baseTheme.mode === 'dark' ? '--atom-palette-gray-800' : '--atom-palette-gray-50'));
      setFormTextPrimaryPalId(pb.textPrimary || findPaletteByValue(baseTheme.colors.textPrimary)?.id || (baseTheme.mode === 'dark' ? '--atom-palette-gray-50' : '--atom-palette-gray-900'));
      setFormTextSecondaryPalId(pb.textSecondary || findPaletteByValue(baseTheme.colors.textSecondary)?.id || (baseTheme.mode === 'dark' ? '--atom-palette-gray-400' : '--atom-palette-gray-700'));
      setFormTextMutedPalId(pb.textMuted || findPaletteByValue(baseTheme.colors.textMuted)?.id || '--atom-palette-gray-500');
      setFormBorderSubtlePalId(pb.borderSubtle || findPaletteByValue(baseTheme.colors.borderSubtle)?.id || (baseTheme.mode === 'dark' ? '--atom-palette-gray-700' : '--atom-palette-gray-200'));
      setFormBorderStrongPalId(pb.borderStrong || findPaletteByValue(baseTheme.colors.borderStrong)?.id || (baseTheme.mode === 'dark' ? '--atom-palette-gray-600' : '--atom-palette-gray-300'));
      setFormStatusSuccessPalId(pb.statusSuccess || findPaletteByValue(baseTheme.colors.statusSuccess)?.id || '--atom-palette-emerald-700');
      setFormStatusDangerPalId(pb.statusDanger || findPaletteByValue(baseTheme.colors.statusDanger)?.id || '--atom-palette-rose-600');
      setFormStatusWarningPalId(pb.statusWarning || findPaletteByValue(baseTheme.colors.statusWarning)?.id || '--atom-palette-amber-700');
    } else {
      setFormName('');
      setFormId('');
      setFormDesc('');
      setFormMode('light');
      setFormBorderRadius('8px');
      setFormComponentTypes({});
      setFormPrimaryPalId('--atom-palette-blue-600');
      setFormPrimaryHoverPalId('--atom-palette-blue-700');
      setFormPrimaryLightPalId('--atom-palette-blue-50');
      setFormSecondaryPalId('--atom-palette-gray-200');
      setFormSecondaryHoverPalId('--atom-palette-gray-300');
      setFormSecondaryLightPalId('--atom-palette-gray-50');
      setFormBgPrimaryPalId('--atom-palette-white');
      setFormBgSecondaryPalId('--atom-palette-gray-50');
      setFormTextPrimaryPalId('--atom-palette-gray-900');
      setFormTextSecondaryPalId('--atom-palette-gray-700');
      setFormTextMutedPalId('--atom-palette-gray-500');
      setFormBorderSubtlePalId('--atom-palette-gray-200');
      setFormBorderStrongPalId('--atom-palette-gray-300');
      setFormStatusSuccessPalId('--atom-palette-emerald-700');
      setFormStatusDangerPalId('--atom-palette-rose-600');
      setFormStatusWarningPalId('--atom-palette-amber-700');
    }
  }, [isOpen, mode, baseTheme, locale]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const formPrimary = findPaletteById(formPrimaryPalId)?.value || 'var(--accent-primary)';
  const formPrimaryHover = findPaletteById(formPrimaryHoverPalId)?.value || 'var(--accent-primary-hover)';
  const formPrimaryLight = findPaletteById(formPrimaryLightPalId)?.value || 'var(--bg-secondary)';
  const formSecondary = findPaletteById(formSecondaryPalId)?.value || 'var(--bg-secondary)';
  const formSecondaryHover = findPaletteById(formSecondaryHoverPalId)?.value || 'var(--border-strong)';
  const formSecondaryLight = findPaletteById(formSecondaryLightPalId)?.value || 'var(--bg-secondary)';
  const formBgPrimary = findPaletteById(formBgPrimaryPalId)?.value || 'var(--bg-primary)';
  const formBgSecondary = findPaletteById(formBgSecondaryPalId)?.value || 'var(--bg-secondary)';
  const formTextPrimary = findPaletteById(formTextPrimaryPalId)?.value || 'var(--text-primary)';
  const formTextSecondary = findPaletteById(formTextSecondaryPalId)?.value || 'var(--text-secondary)';
  const formTextMuted = findPaletteById(formTextMutedPalId)?.value || 'var(--text-muted)';
  const formBorderSubtle = findPaletteById(formBorderSubtlePalId)?.value || 'var(--border-subtle)';
  const formBorderStrong = findPaletteById(formBorderStrongPalId)?.value || 'var(--border-strong)';
  const formStatusSuccess = findPaletteById(formStatusSuccessPalId)?.value || 'var(--atom-color-success)';
  const formStatusDanger = findPaletteById(formStatusDangerPalId)?.value || 'var(--atom-color-destructive)';
  const formStatusWarning = findPaletteById(formStatusWarningPalId)?.value || 'var(--atom-color-warning)';

  const handleSaveTheme = () => {
    if (!formName.trim() || !formId.trim()) return;
    const cleanId = formId.trim().toLowerCase().replace(/\s+/g, '-');

    const themePayload: StudioTheme = {
      id: cleanId,
      name: formName.trim(),
      description: formDesc.trim() || (locale === 'ko' ? '팔레트 기반 커스텀 테마' : 'Palette-based custom theme'),
      mode: formMode,
      category: isEditing && baseTheme ? (themes.find((t) => t.id === baseTheme.id)?.category || 'custom') : 'custom',
      brandColor: formPrimary,
      borderRadius: formBorderRadius,
      componentTypes: formComponentTypes,
      isCustom: true,
      paletteBindings: {
        primary: formPrimaryPalId,
        primaryHover: formPrimaryHoverPalId,
        primaryLight: formPrimaryLightPalId,
        secondary: formSecondaryPalId,
        secondaryHover: formSecondaryHoverPalId,
        secondaryLight: formSecondaryLightPalId,
        bgPrimary: formBgPrimaryPalId,
        bgSecondary: formBgSecondaryPalId,
        textPrimary: formTextPrimaryPalId,
        textSecondary: formTextSecondaryPalId,
        textMuted: formTextMutedPalId,
        borderSubtle: formBorderSubtlePalId,
        borderStrong: formBorderStrongPalId,
        statusSuccess: formStatusSuccessPalId,
        statusDanger: formStatusDangerPalId,
        statusWarning: formStatusWarningPalId,
      },
      colors: {
        primary: formPrimary,
        primaryHover: formPrimaryHover,
        primaryLight: formPrimaryLight,
        secondary: formSecondary,
        secondaryHover: formSecondaryHover,
        secondaryLight: formSecondaryLight,
        bgPrimary: formBgPrimary,
        bgSecondary: formBgSecondary,
        textPrimary: formTextPrimary,
        textSecondary: formTextSecondary,
        textMuted: formTextMuted,
        borderSubtle: formBorderSubtle,
        borderStrong: formBorderStrong,
        statusSuccess: formStatusSuccess,
        statusDanger: formStatusDanger,
        statusWarning: formStatusWarning,
      },
    };

    if (isEditing) {
      onUpdateTheme(themePayload);
    } else {
      onCreateTheme(themePayload);
    }
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-(--atom-overlay-backdrop) flex items-center justify-center p-4 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-(--radius) bg-(--bg-primary) border border-(--border-subtle) p-6 flex flex-col gap-5 my-8 atom-u-animate-in atom-u-fade-in atom-u-zoom-in-95 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between border-b border-(--border-subtle) pb-3.5">
          <div>
            <h3 className="font-bold text-base text-(--text-primary) flex items-center gap-2">
              <Sliders className="w-4 h-4 text-(--accent-primary)" />
              <span>
                {isEditing ? `[${formName}] 테마 토큰 수정 & 저장` : '새 디자인 테마 생성 & 토큰 설정'}
              </span>
            </h3>
            <p className="text-xs text-(--text-secondary) mt-0.5">
              프라이머리 컬러, 서피스 배경, 텍스트, 보더 곡률 등 핵심 토큰을 설정하고 저장하면 즉시 프로젝트에 반영됩니다.
            </p>
          </div>
          <Button variant="ghost" size="sm" isIconOnly onClick={onClose} className="text-(--text-muted) hover:text-(--text-primary)">
            ✕
          </Button>
        </div>

        <div className="space-y-4 text-xs">
          <ThemeEditorMetaSection
            locale={locale}
            isEditing={isEditing}
            formName={formName}
            setFormName={setFormName}
            formId={formId}
            setFormId={setFormId}
            formDesc={formDesc}
            setFormDesc={setFormDesc}
            formMode={formMode}
            setFormMode={setFormMode}
            formBorderRadius={formBorderRadius}
            setFormBorderRadius={setFormBorderRadius}
            setFormBgPrimaryPalId={setFormBgPrimaryPalId}
            setFormBgSecondaryPalId={setFormBgSecondaryPalId}
            setFormTextPrimaryPalId={setFormTextPrimaryPalId}
            setFormTextSecondaryPalId={setFormTextSecondaryPalId}
            setFormBorderSubtlePalId={setFormBorderSubtlePalId}
          />
          <ThemeEditorPaletteSections
            locale={locale}
            colorPalettes={colorPalettes}
            findPaletteById={findPaletteById}
            formPrimaryPalId={formPrimaryPalId}
            setFormPrimaryPalId={setFormPrimaryPalId}
            formPrimaryHoverPalId={formPrimaryHoverPalId}
            setFormPrimaryHoverPalId={setFormPrimaryHoverPalId}
            formPrimaryLightPalId={formPrimaryLightPalId}
            setFormPrimaryLightPalId={setFormPrimaryLightPalId}
            formSecondaryPalId={formSecondaryPalId}
            setFormSecondaryPalId={setFormSecondaryPalId}
            formSecondaryHoverPalId={formSecondaryHoverPalId}
            setFormSecondaryHoverPalId={setFormSecondaryHoverPalId}
            formSecondaryLightPalId={formSecondaryLightPalId}
            setFormSecondaryLightPalId={setFormSecondaryLightPalId}
            formBgPrimaryPalId={formBgPrimaryPalId}
            setFormBgPrimaryPalId={setFormBgPrimaryPalId}
            formBgSecondaryPalId={formBgSecondaryPalId}
            setFormBgSecondaryPalId={setFormBgSecondaryPalId}
            formTextPrimaryPalId={formTextPrimaryPalId}
            setFormTextPrimaryPalId={setFormTextPrimaryPalId}
            formBorderSubtlePalId={formBorderSubtlePalId}
            setFormBorderSubtlePalId={setFormBorderSubtlePalId}
            formStatusSuccessPalId={formStatusSuccessPalId}
            setFormStatusSuccessPalId={setFormStatusSuccessPalId}
            formStatusDangerPalId={formStatusDangerPalId}
            setFormStatusDangerPalId={setFormStatusDangerPalId}
            formStatusWarningPalId={formStatusWarningPalId}
            setFormStatusWarningPalId={setFormStatusWarningPalId}
          />
          <ThemeEditorTypesPreviewSection
            locale={locale}
            components={components}
            formComponentTypes={formComponentTypes}
            setFormComponentTypes={setFormComponentTypes}
            formName={formName}
            formBorderRadius={formBorderRadius}
            formBgSecondary={formBgSecondary}
            formBorderSubtle={formBorderSubtle}
            formPrimary={formPrimary}
            formPrimaryLight={formPrimaryLight}
            formTextPrimary={formTextPrimary}
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-(--border-subtle)">
          <Button variant="secondary" size="sm" onClick={onClose}>
            취소
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleSaveTheme}
            disabled={!formName.trim() || !formId.trim()}
            className="bg-(--accent-primary) text-(--bg-primary) flex items-center gap-1.5"
          >
            <Save className="w-4 h-4" />
            <span>{isEditing ? '토큰 변경사항 저장 및 적용' : '새 테마 생성 및 즉시 적용'}</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
