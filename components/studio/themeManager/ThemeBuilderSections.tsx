'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import {
  Badge,
  Button,
  Checkbox,
  Input,
  NativeSelect,
  Slider,
  TokenSelect,
} from '@/components/ui';
import { formatLocaleText } from '@/lib/utils/localeFormat';
import type { StudioTheme } from '@/lib/data/themeData';
import {
  getComponentTypes,
  type PaletteVariable,
  type StudioComponentDefinition,
} from '@/lib/data/studioData';
import { FONT_FAMILY_PRESETS } from '@/lib/data/themeEditorDefaults';
import {
  THEME_MOODS,
  THEME_SLOT_GROUPS,
  type SlotContrast,
  type ThemeMode,
  type ThemeMood,
  type ThemeSlotKey,
} from '@/lib/services/themeBuilder';
import { ChevronDown, ChevronRight } from 'lucide-react';

export const SLOT_LABEL_KEYS: Record<ThemeSlotKey, string> = {
  primary: 'themeSlotPrimary',
  primaryHover: 'themeSlotPrimaryHover',
  primaryLight: 'themeSlotPrimaryLight',
  secondary: 'themeSlotSecondary',
  secondaryHover: 'themeSlotSecondaryHover',
  secondaryLight: 'themeSlotSecondaryLight',
  bgPrimary: 'themeSlotBgPrimary',
  bgSecondary: 'themeSlotBgSecondary',
  textPrimary: 'themeSlotTextPrimary',
  textSecondary: 'themeSlotTextSecondary',
  textMuted: 'themeSlotTextMuted',
  borderSubtle: 'themeSlotBorderSubtle',
  borderStrong: 'themeSlotBorderStrong',
  statusSuccess: 'themeSlotStatusSuccess',
  statusDanger: 'themeSlotStatusDanger',
  statusWarning: 'themeSlotStatusWarning',
};

const GROUP_LABEL_KEYS: Record<string, string> = {
  brand: 'themeSlotGroupBrand',
  surface: 'themeSlotGroupSurface',
  status: 'themeSlotGroupStatus',
};

const MOOD_LABEL_KEYS: Record<ThemeMood, string> = {
  minimal: 'themeMoodMinimal',
  bold: 'themeMoodBold',
  soft: 'themeMoodSoft',
  'high-contrast': 'themeMoodHighContrast',
};

export interface ThemeBuilderSimpleSectionProps {
  themes: StudioTheme[];
  locale: string;
  startPoint: string;
  onStartPoint: (value: string) => void;
  seed: string;
  onSeed: (value: string) => void;
  colors: Record<ThemeSlotKey, string>;
  mood: ThemeMood;
  onMood: (mood: ThemeMood) => void;
  themeMode: ThemeMode;
  onThemeMode: (mode: ThemeMode) => void;
  radius: string;
  onRadius: (radius: string) => void;
  fontFamily: string;
  onFontFamily: (fontFamily: string) => void;
  generatePair: boolean;
  onGeneratePair: (generate: boolean) => void;
}

/** Simple mode: starting point, one seed color, mood, mode, radius, font. */
export function ThemeBuilderSimpleSection(props: ThemeBuilderSimpleSectionProps) {
  const t = useTranslations('studioPage');
  const {
    themes, locale, startPoint, onStartPoint, seed, onSeed, colors,
    mood, onMood, themeMode, onThemeMode, radius, onRadius,
    fontFamily, onFontFamily, generatePair, onGeneratePair,
  } = props;
  const sansFonts = FONT_FAMILY_PRESETS.filter((p) => p.category === 'sans');
  const radiusValue = Number.parseInt(radius, 10) || 0;
  return (
    <>
                <div className="space-y-1">
                  <label className="font-semibold text-(--text-primary)">{t('themeStartPoint')}</label>
                  <NativeSelect
                    value={startPoint}
                    onChange={(e) => onStartPoint(e.target.value)}
                    aria-label={t('themeStartPoint')}
                    className="w-full text-xs"
                  >
                    <option value="blank">{t('themeStartBlank')}</option>
                    <optgroup label={t('themeStartCloneCount', { count: themes.length })}>
                      {themes.map((th) => (
                        <option key={th.id} value={th.id}>
                          {formatLocaleText(th.name, locale)} ({th.mode})
                        </option>
                      ))}
                    </optgroup>
                  </NativeSelect>
                </div>

                <div className="space-y-1.5">
                  <label className="font-semibold text-(--text-primary)">{t('themeSeedColor')}</label>
                  <div className="flex items-center gap-2">
                    <Input
                      type="color"
                      value={seed}
                      aria-label={t('themeSeedColor')}
onChange={(e) => onSeed(e.target.value)}
                      className="w-14 h-9 p-1 shrink-0"
                    />
                    <Input
                      type="text"
                      value={seed}
                      aria-label={`${t('themeSeedColor')} HEX`}
onChange={(e) => onSeed(e.target.value)}
                      className="w-full font-mono text-xs"
                    />
                  </div>
                  <p className="text-(--text-secondary) leading-relaxed">{t('themeSeedDesc')}</p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {THEME_SLOT_GROUPS[0].slots.concat(THEME_SLOT_GROUPS[2].slots).map((slot) => (
                      <span
                        key={slot}
                        title={`${t(SLOT_LABEL_KEYS[slot])} ${colors[slot]}`}
                        className="w-6 h-6 rounded-(--radius-sm) border border-(--border-subtle)"
                        style={{ backgroundColor: colors[slot] }}
                      />
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="font-semibold text-(--text-primary)">{t('themeMood')}</span>
                  <div className="flex flex-wrap gap-1.5" role="group" aria-label={t('themeMood')}>
                    {THEME_MOODS.map((m) => (
                      <Button
                        key={m}
                        variant={mood === m ? 'primary' : 'outline'}
                        size="sm"
                        className="text-xs h-7 px-2.5"
onClick={() => onMood(m)}
                      >
                        {t(MOOD_LABEL_KEYS[m])}
                      </Button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="font-semibold text-(--text-primary)">{t('themeMode')}</span>
                  <div className="flex gap-1.5" role="group" aria-label={t('themeMode')}>
                    {(['light', 'dark'] as ThemeMode[]).map((m) => (
                      <Button
                        key={m}
                        variant={themeMode === m ? 'primary' : 'outline'}
                        size="sm"
                        className="text-xs h-7 px-3"
onClick={() => onThemeMode(m)}
                      >
                        {m === 'light' ? t('themeLight') : t('themeDark')}
                      </Button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-(--text-primary)">{t('themeRadius')}</span>
                    <span className="font-mono text-(--text-muted)">{radius}</span>
                  </div>
                  <Slider
                    value={radiusValue}
                    min={0}
                    max={24}
                    step={2}
                    aria-label={t('themeRadius')}
                    onChange={(value) => onRadius(`${value}px`)}
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-(--text-primary)">{t('themeFont')}</label>
                  <NativeSelect
                    value={fontFamily}
                    onChange={(e) => onFontFamily(e.target.value)}
                    aria-label={t('themeFont')}
                    className="w-full text-xs"
                  >
                    <option value="">{t('themeFont')} — Spoqa Han Sans Neo</option>
                    {sansFonts.map((font) => (
                      <option key={font.id} value={font.value}>
                        {font.name}
                      </option>
                    ))}
                  </NativeSelect>
                </div>

                <Checkbox
                  checked={generatePair}
                  onChange={(e) => onGeneratePair(e.target.checked)}
                  label={t('themePairGenerate')}
                />
    </>
  );
}

export interface ThemeBuilderAdvancedSectionProps {
  locale: string;
  openGroups: Record<string, boolean>;
  onToggleGroup: (groupId: string) => void;
  contrastBySlot: Map<ThemeSlotKey, SlotContrast>;
  bindings: Record<ThemeSlotKey, string>;
  colors: Record<ThemeSlotKey, string>;
  hexPalettes: PaletteVariable[];
  onSlotChange: (slot: ThemeSlotKey, tokenId: string) => void;
  configurableComponents: StudioComponentDefinition[];
  componentTypes: Record<string, string>;
  onComponentType: (compId: string, typeId: string) => void;
}

/** Advanced mode: 16 slot TokenSelects in 4 collapsible groups with
 *  live contrast badges, plus per-component default types. */
export function ThemeBuilderAdvancedSection(props: ThemeBuilderAdvancedSectionProps) {
  const t = useTranslations('studioPage');
  const {
    locale, openGroups, onToggleGroup, contrastBySlot, bindings, colors,
    hexPalettes, onSlotChange, configurableComponents, componentTypes,
    onComponentType,
  } = props;
  return (
    <>
                {THEME_SLOT_GROUPS.map((group) => (
                  <div
                    key={group.id}
                    className="border border-(--border-subtle) rounded-(--radius-sm)"
                  >
                    <Button
                      variant="ghost"
                      size="sm"
                      className="w-full !justify-start text-xs font-bold h-9 px-3"
                      aria-expanded={openGroups[group.id]}
onClick={() => onToggleGroup(group.id)}
                    >
                      {openGroups[group.id] ? (
                        <ChevronDown className="w-3.5 h-3.5 mr-1.5" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5 mr-1.5" />
                      )}
                      {t(GROUP_LABEL_KEYS[group.id])}
                    </Button>
                    {openGroups[group.id] && (
                      <div className="px-3 pb-3 flex flex-col gap-3">
                        {group.slots.map((slot) => {
                          const contrast = contrastBySlot.get(slot);
                          return (
                            <div key={slot} className="space-y-1">
                              <div className="flex items-center justify-between gap-2">
                                <label className="text-(--text-secondary) font-medium">
                                  {t(SLOT_LABEL_KEYS[slot])}
                                </label>
                                {contrast && (
                                  <Badge
                                    variant={contrast.pass ? 'success' : 'destructive'}
                                    className="text-xs font-mono"
                                  >
                                    {contrast.ratio.toFixed(1)}:1{' '}
                                    {contrast.pass ? t('themeContrastPass') : t('themeContrastFail')}
                                  </Badge>
                                )}
                              </div>
                              <TokenSelect
                                options={hexPalettes}
                                value={bindings[slot]}
                                onChange={(tokenId) => onSlotChange(slot, tokenId)}
                                className="w-full"
                              />
                              <span className="font-mono text-(--text-muted) block truncate">
                                var({bindings[slot]}) · {colors[slot]}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ))}

                <div className="border border-(--border-subtle) rounded-(--radius-sm)">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full !justify-start text-xs font-bold h-9 px-3"
                    aria-expanded={openGroups.types}
onClick={() => onToggleGroup('types')}
                  >
                    {openGroups.types ? (
                      <ChevronDown className="w-3.5 h-3.5 mr-1.5" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 mr-1.5" />
                    )}
                    {t('themeSlotGroupTypes')}
                  </Button>
                  {openGroups.types && (
                    <div className="px-3 pb-3 grid grid-cols-1 gap-2.5">
                      {configurableComponents.map((comp) => {
                        const types = getComponentTypes(comp.id, comp.types);
                        if (types.length === 0) return null;
                        return (
                          <div key={comp.id} className="space-y-1">
                            <label className="text-(--text-secondary) font-medium">
                              {formatLocaleText(comp.name, locale)}
                            </label>
                            <NativeSelect
                              value={componentTypes[comp.id] || ''}
                              aria-label={`${formatLocaleText(comp.name, locale)} Type`}
                              className="w-full text-xs"
onChange={(e) => onComponentType(comp.id, e.target.value)}
                            >
                              <option value="">Default</option>
                              {types.map((tp) => (
                                <option key={tp.id} value={tp.id}>
                                  {formatLocaleText(tp.name, locale)}
                                </option>
                              ))}
                            </NativeSelect>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
    </>
  );
}
