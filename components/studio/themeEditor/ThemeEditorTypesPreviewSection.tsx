'use client';

import React from 'react';
import { Button, NativeSelect } from '@/components/ui';
import { getComponentTypes, StudioComponentDefinition } from '@/lib/data/studioData';
import { formatLocaleText } from '@/lib/utils/localeFormat';
import { Layers } from 'lucide-react';

export interface ThemeEditorTypesPreviewSectionProps {
  locale: string;
  components: StudioComponentDefinition[];
  formComponentTypes: Record<string, string>;
  setFormComponentTypes: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  formName: string;
  formBorderRadius: string;
  formBgSecondary: string;
  formBorderSubtle: string;
  formPrimary: string;
  formPrimaryLight: string;
  formTextPrimary: string;
}

// Per-component default types + live preview of the theme editor modal,
// split out of StudioThemeEditorModal (1219 Task 5). Markup unchanged.
export function ThemeEditorTypesPreviewSection(props: ThemeEditorTypesPreviewSectionProps) {
  const {
    locale, components, formComponentTypes, setFormComponentTypes, formName,
    formBorderRadius, formBgSecondary, formBorderSubtle, formPrimary,
    formPrimaryLight, formTextPrimary,
  } = props;
  return (
    <>

          <div className="p-3.5 rounded-(--radius) bg-(--bg-secondary)/40 border border-(--border-subtle) space-y-3">
            <span className="font-bold text-xs text-(--text-primary) flex items-center gap-1.5 uppercase tracking-wider">
              <Layers className="w-3.5 h-3.5 text-(--accent-primary)" />
              {locale === 'ko' ? '컴포넌트별 기본 Type 지정' : 'Default Component Types'}
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {components
                .filter((c) => ['sidebar', 'button', 'card', 'navbar', 'input', 'badge', 'tabs', 'modal'].includes(c.id))
                .map((comp) => {
                  const types = getComponentTypes(comp.id, comp.types);
                  if (types.length === 0) return null;
                  const val = formComponentTypes[comp.id] || '';
                  return (
                    <div key={comp.id} className="space-y-1">
                      <label className="text-[11px] text-(--text-secondary) font-medium block truncate">
                        {formatLocaleText(comp.name, locale)}
                      </label>
                      <NativeSelect
                        value={val}
                        onChange={(e) => {
                          const nextVal = e.target.value;
                          setFormComponentTypes((prev) => {
                            const copy = { ...prev };
                            if (nextVal) copy[comp.id] = nextVal;
                            else delete copy[comp.id];
                            return copy;
                          });
                        }}
                        className="w-full text-xs"
                      >
                        <option value="">{locale === 'ko' ? '기본값 유지' : 'Default'}</option>
                        {types.map((tp) => (
                          <option key={tp.id} value={tp.id}>
                            {formatLocaleText(tp.name, locale)} ({tp.id})
                          </option>
                        ))}
                      </NativeSelect>
                    </div>
                  );
                })}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="font-semibold text-(--text-secondary) text-[11px] uppercase tracking-wider">
              {locale === 'ko' ? '실시간 컴포넌트 렌더링 피드백' : 'Live Component Preview'}
            </span>
            <div
              style={{
                backgroundColor: formBgSecondary,
                borderRadius: formBorderRadius,
                border: `1px solid ${formBorderSubtle}`,
              }}
              className="p-4 flex flex-wrap items-center justify-between gap-3 transition-all"
            >
              <Button
                style={{ backgroundColor: formPrimary, borderRadius: formBorderRadius, color: 'var(--bg-primary)' }}
                size="sm"
                className="text-xs font-semibold"
              >
                Action Button
              </Button>
              <span
                style={{ backgroundColor: formPrimaryLight, color: formPrimary, borderRadius: formBorderRadius }}
                className="text-xs px-2.5 py-1 font-bold"
              >
                Active Tag
              </span>
              <span style={{ color: formTextPrimary }} className="text-xs font-semibold">
                {formName || 'Sample Text'} (곡률: {formBorderRadius})
              </span>
            </div>
          </div>
    </>
  );
}
