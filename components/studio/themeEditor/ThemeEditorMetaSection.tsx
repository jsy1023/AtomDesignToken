'use client';

import React from 'react';
import { Input, NativeSelect } from '@/components/ui';
import { Link2 } from 'lucide-react';

export interface ThemeEditorMetaSectionProps {
  locale: string;
  isEditing: boolean;
  formName: string;
  setFormName: React.Dispatch<React.SetStateAction<string>>;
  formId: string;
  setFormId: React.Dispatch<React.SetStateAction<string>>;
  formDesc: string;
  setFormDesc: React.Dispatch<React.SetStateAction<string>>;
  formMode: 'light' | 'dark';
  setFormMode: React.Dispatch<React.SetStateAction<'light' | 'dark'>>;
  formBorderRadius: string;
  setFormBorderRadius: React.Dispatch<React.SetStateAction<string>>;
  setFormBgPrimaryPalId: React.Dispatch<React.SetStateAction<string>>;
  setFormBgSecondaryPalId: React.Dispatch<React.SetStateAction<string>>;
  setFormTextPrimaryPalId: React.Dispatch<React.SetStateAction<string>>;
  setFormTextSecondaryPalId: React.Dispatch<React.SetStateAction<string>>;
  setFormBorderSubtlePalId: React.Dispatch<React.SetStateAction<string>>;
}

// Name/id/description/mode/radius fields of the theme editor modal,
// split out of StudioThemeEditorModal (1219 Task 5). Markup unchanged.
export function ThemeEditorMetaSection(props: ThemeEditorMetaSectionProps) {
  const {
    locale, isEditing, formName, setFormName, formId, setFormId, formDesc, setFormDesc,
    formMode, setFormMode, formBorderRadius, setFormBorderRadius,
    setFormBgPrimaryPalId, setFormBgSecondaryPalId, setFormTextPrimaryPalId,
    setFormTextSecondaryPalId, setFormBorderSubtlePalId,
  } = props;
  return (
    <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-semibold text-(--text-primary)">{locale === 'ko' ? '테마 명칭' : 'Theme Name'}</label>
              <Input
                type="text"
                value={formName}
                onChange={(e) => {
                  setFormName(e.target.value);
                  if (!isEditing && !formId) {
                    setFormId(e.target.value.toLowerCase().replace(/\s+/g, '-'));
                  }
                }}
                placeholder={locale === 'ko' ? '예: 네오 민트 테크' : 'e.g. Neo Mint Tech'}
                className="w-full"
              />
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-(--text-primary)">{locale === 'ko' ? '테마 식별자' : 'Theme Identifier'}</label>
              <Input
                type="text"
                value={formId}
                onChange={(e) => setFormId(e.target.value)}
                disabled={isEditing}
                placeholder="예: neo-mint"
                className="w-full font-mono disabled:opacity-60"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-(--text-primary)">{locale === 'ko' ? '테마 설명' : 'Description'}</label>
            <Input
              type="text"
              value={formDesc}
              onChange={(e) => setFormDesc(e.target.value)}
              placeholder={locale === 'ko' ? '예: 산뜻한 민트와 딥 그레이가 조화된 모던 테마' : 'e.g. Modern theme with crisp mint and deep gray'}
              className="w-full"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-semibold text-(--text-primary)">{locale === 'ko' ? '기본 모드' : 'Color Mode'}</label>
              <NativeSelect
                value={formMode}
                onChange={(e) => {
                  const nextMode = e.target.value as 'light' | 'dark';
                  setFormMode(nextMode);
                  if (nextMode === 'dark') {
                    setFormBgPrimaryPalId('--atom-palette-gray-900');
                    setFormBgSecondaryPalId('--atom-palette-gray-800');
                    setFormTextPrimaryPalId('--atom-palette-gray-50');
                    setFormTextSecondaryPalId('--atom-palette-gray-400');
                    setFormBorderSubtlePalId('--atom-palette-gray-700');
                  } else {
                    setFormBgPrimaryPalId('--atom-palette-white');
                    setFormBgSecondaryPalId('--atom-palette-gray-50');
                    setFormTextPrimaryPalId('--atom-palette-gray-900');
                    setFormTextSecondaryPalId('--atom-palette-gray-700');
                    setFormBorderSubtlePalId('--atom-palette-gray-200');
                  }
                }}
                className="w-full"
              >
                <option value="light">☀️ {locale === 'ko' ? '라이트 모드' : 'Light Mode'}</option>
                <option value="dark">🌙 {locale === 'ko' ? '다크 모드' : 'Dark Mode'}</option>
              </NativeSelect>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-(--text-primary)">{locale === 'ko' ? '기본 모서리 곡률' : 'Default Border Radius'}</label>
              <NativeSelect value={formBorderRadius} onChange={(e) => setFormBorderRadius(e.target.value)} className="w-full font-mono">
                <option value="4px">4px (Sharp / Compact)</option>
                <option value="6px">6px (Clean / Modern)</option>
                <option value="8px">8px (Standard / Balanced)</option>
                <option value="10px">10px (Semi-rounded)</option>
                <option value="12px">12px (Soft / Friendly)</option>
                <option value="14px">14px (Generous Curves)</option>
                <option value="16px">16px (Pill Soft / Card)</option>
                <option value="9999px">9999px (Full Rounded)</option>
              </NativeSelect>
            </div>
          </div>

          <div className="p-3 rounded-(--radius-sm) bg-(--accent-primary)/5 border border-(--accent-primary)/20 flex items-center gap-2 text-xs text-(--text-secondary)">
            <Link2 className="w-4 h-4 text-(--accent-primary) shrink-0" />
            <span>
              {locale === 'ko'
                ? '테마 색상은 W3C DTCG 팔레트 토큰을 기반으로 바인딩됩니다. 팔레트 관리자에서 토큰 값을 수정하면 테마에 실시간 자동 동기화됩니다.'
                : 'Theme colors are bound to W3C DTCG Palette Tokens. Editing palettes will automatically synchronize across themes in real time.'}
            </span>
          </div>
    </>
  );
}
