'use client';

import React from 'react';
import { TokenSelect } from '@/components/ui';
import { PaletteVariable } from '@/lib/data/studioData';
import { Layers, Shield, Sparkles } from 'lucide-react';

export interface ThemeEditorPaletteSectionsProps {
  locale: string;
  colorPalettes: PaletteVariable[];
  findPaletteById: (id?: string) => PaletteVariable | undefined;
  formPrimaryPalId: string;
  setFormPrimaryPalId: React.Dispatch<React.SetStateAction<string>>;
  formPrimaryHoverPalId: string;
  setFormPrimaryHoverPalId: React.Dispatch<React.SetStateAction<string>>;
  formPrimaryLightPalId: string;
  setFormPrimaryLightPalId: React.Dispatch<React.SetStateAction<string>>;
  formSecondaryPalId: string;
  setFormSecondaryPalId: React.Dispatch<React.SetStateAction<string>>;
  formSecondaryHoverPalId: string;
  setFormSecondaryHoverPalId: React.Dispatch<React.SetStateAction<string>>;
  formSecondaryLightPalId: string;
  setFormSecondaryLightPalId: React.Dispatch<React.SetStateAction<string>>;
  formBgPrimaryPalId: string;
  setFormBgPrimaryPalId: React.Dispatch<React.SetStateAction<string>>;
  formBgSecondaryPalId: string;
  setFormBgSecondaryPalId: React.Dispatch<React.SetStateAction<string>>;
  formTextPrimaryPalId: string;
  setFormTextPrimaryPalId: React.Dispatch<React.SetStateAction<string>>;
  formBorderSubtlePalId: string;
  setFormBorderSubtlePalId: React.Dispatch<React.SetStateAction<string>>;
  formStatusSuccessPalId: string;
  setFormStatusSuccessPalId: React.Dispatch<React.SetStateAction<string>>;
  formStatusDangerPalId: string;
  setFormStatusDangerPalId: React.Dispatch<React.SetStateAction<string>>;
  formStatusWarningPalId: string;
  setFormStatusWarningPalId: React.Dispatch<React.SetStateAction<string>>;
}

// Primary/secondary/surface/status palette-token grids of the theme
// editor modal, split out of StudioThemeEditorModal (1219 Task 5).
export function ThemeEditorPaletteSections(props: ThemeEditorPaletteSectionsProps) {
  const { locale, colorPalettes, findPaletteById, formPrimaryPalId, setFormPrimaryPalId, formPrimaryHoverPalId, setFormPrimaryHoverPalId, formPrimaryLightPalId, setFormPrimaryLightPalId, formSecondaryPalId, setFormSecondaryPalId, formSecondaryHoverPalId, setFormSecondaryHoverPalId, formSecondaryLightPalId, setFormSecondaryLightPalId, formBgPrimaryPalId, setFormBgPrimaryPalId, formBgSecondaryPalId, setFormBgSecondaryPalId, formTextPrimaryPalId, setFormTextPrimaryPalId, formBorderSubtlePalId, setFormBorderSubtlePalId, formStatusSuccessPalId, setFormStatusSuccessPalId, formStatusDangerPalId, setFormStatusDangerPalId, formStatusWarningPalId, setFormStatusWarningPalId } = props;
  return (
    <>
          <div className="p-3.5 rounded-(--radius) bg-(--bg-secondary)/40 border border-(--border-subtle) space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-xs text-(--text-primary) flex items-center gap-1.5 uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5 text-(--accent-primary)" />
                {locale === 'ko' ? '프라이머리 & 브랜드 토큰 (팔레트 기반)' : 'Primary Brand Tokens (Palette-Based)'}
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-(--bg-primary) text-(--text-muted) border border-(--border-subtle)">W3C DTCG ALIAS</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                {
                  label: locale === 'ko' ? '프라이머리 액션 컬러' : 'Primary Action Color',
                  val: formPrimaryPalId,
                  onChange: (pId: string) => {
                    setFormPrimaryPalId(pId);
                    const pal = findPaletteById(pId);
                    if (pal?.family && pal.family !== 'neutral' && pal.family !== 'status') {
                      const hoverMatch = colorPalettes.find((p) => p.family === pal.family && p.id.endsWith('-600'));
                      const lightMatch = colorPalettes.find((p) => p.family === pal.family && p.id.endsWith('-50'));
                      if (hoverMatch) setFormPrimaryHoverPalId(hoverMatch.id);
                      if (lightMatch) setFormPrimaryLightPalId(lightMatch.id);
                    }
                  },
                },
                {
                  label: locale === 'ko' ? '호버 상태 배경' : 'Primary Hover State',
                  val: formPrimaryHoverPalId,
                  onChange: setFormPrimaryHoverPalId,
                },
                {
                  label: locale === 'ko' ? '은은한 틴트 배경/태그' : 'Primary Subtle Light',
                  val: formPrimaryLightPalId,
                  onChange: setFormPrimaryLightPalId,
                },
              ].map((item) => (
                <div key={item.label} className="space-y-1">
                  <label className="text-[11px] text-(--text-secondary) font-medium block">{item.label}</label>
                  <TokenSelect options={colorPalettes} value={item.val} onChange={item.onChange} className="w-full" />
                  <span className="text-[10px] font-mono text-(--text-muted) block truncate">var({item.val})</span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-3.5 rounded-(--radius) bg-(--bg-secondary)/40 border border-(--border-subtle) space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-xs text-(--text-primary) flex items-center gap-1.5 uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5 text-(--text-secondary)" />
                {locale === 'ko' ? '세컨더리 & 보조 액션 토큰 (팔레트 기반)' : 'Secondary & Neutral Action Tokens'}
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-(--bg-primary) text-(--text-muted) border border-(--border-subtle)">W3C DTCG ALIAS</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                {
                  label: locale === 'ko' ? '세컨더리 액션 컬러' : 'Secondary Action Color',
                  val: formSecondaryPalId,
                  onChange: (pId: string) => {
                    setFormSecondaryPalId(pId);
                    const pal = findPaletteById(pId);
                    if (pal?.family) {
                      const hoverMatch = colorPalettes.find((p) => p.family === pal.family && (p.id.endsWith('-300') || p.id.endsWith('-600')));
                      const lightMatch = colorPalettes.find((p) => p.family === pal.family && (p.id.endsWith('-50') || p.id.endsWith('-100')));
                      if (hoverMatch) setFormSecondaryHoverPalId(hoverMatch.id);
                      if (lightMatch) setFormSecondaryLightPalId(lightMatch.id);
                    }
                  },
                },
                { label: locale === 'ko' ? '호버 상태 배경' : 'Secondary Hover State', val: formSecondaryHoverPalId, onChange: setFormSecondaryHoverPalId },
                { label: locale === 'ko' ? '은은한 틴트 배경/태그' : 'Secondary Subtle Light', val: formSecondaryLightPalId, onChange: setFormSecondaryLightPalId },
              ].map((item) => (
                <div key={item.label} className="space-y-1">
                  <label className="text-[11px] text-(--text-secondary) font-medium block">{item.label}</label>
                  <TokenSelect options={colorPalettes} value={item.val} onChange={item.onChange} className="w-full" />
                  <span className="text-[10px] font-mono text-(--text-muted) block truncate">var({item.val})</span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-3.5 rounded-(--radius) bg-(--bg-secondary)/40 border border-(--border-subtle) space-y-3">
            <span className="font-bold text-xs text-(--text-primary) flex items-center gap-1.5 uppercase tracking-wider">
              <Layers className="w-3.5 h-3.5 text-(--accent-primary)" />
              {locale === 'ko' ? '서피스 & 텍스트 토큰 (팔레트 기반)' : 'Surface & Typography Tokens'}
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { label: locale === 'ko' ? '기본 배경 (Canvas)' : 'Background Primary', val: formBgPrimaryPalId, onChange: setFormBgPrimaryPalId },
                { label: locale === 'ko' ? '카드/서피스 보조 배경' : 'Background Secondary', val: formBgSecondaryPalId, onChange: setFormBgSecondaryPalId },
                { label: locale === 'ko' ? '본문 주요 텍스트' : 'Text Primary', val: formTextPrimaryPalId, onChange: setFormTextPrimaryPalId },
                { label: locale === 'ko' ? '은은한 경계선 (Border Subtle)' : 'Border Subtle', val: formBorderSubtlePalId, onChange: setFormBorderSubtlePalId },
              ].map((item) => (
                <div key={item.label} className="space-y-1">
                  <label className="text-[11px] text-(--text-secondary) font-medium block">{item.label}</label>
                  <TokenSelect options={colorPalettes} value={item.val} onChange={item.onChange} className="w-full" />
                  <span className="text-[10px] font-mono text-(--text-muted) block truncate">var({item.val})</span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-3.5 rounded-(--radius) bg-(--bg-secondary)/40 border border-(--border-subtle) space-y-3">
            <span className="font-bold text-xs text-(--text-primary) flex items-center gap-1.5 uppercase tracking-wider">
              <Shield className="w-3.5 h-3.5 text-(--accent-primary)" />
              {locale === 'ko' ? '시스템 상태 피드백 토큰' : 'Semantic Status Feedback Tokens'}
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { label: locale === 'ko' ? '성공 (Success)' : 'Success', val: formStatusSuccessPalId, onChange: setFormStatusSuccessPalId },
                { label: locale === 'ko' ? '위험 (Danger / Destructive)' : 'Danger / Destructive', val: formStatusDangerPalId, onChange: setFormStatusDangerPalId },
                { label: locale === 'ko' ? '주의 (Warning)' : 'Warning', val: formStatusWarningPalId, onChange: setFormStatusWarningPalId },
              ].map((item) => (
                <div key={item.label} className="space-y-1">
                  <label className="text-[11px] text-(--text-secondary) font-medium block">{item.label}</label>
                  <TokenSelect options={colorPalettes} value={item.val} onChange={item.onChange} className="w-full" />
                  <span className="text-[10px] font-mono text-(--text-muted) block truncate">var({item.val})</span>
                </div>
              ))}
            </div>
          </div>
    </>
  );
}
