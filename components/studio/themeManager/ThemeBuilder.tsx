'use client';

import React, { useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Badge, Button, Input } from '@/components/ui';
import { formatLocaleText } from '@/lib/utils/localeFormat';
import type { StudioTheme } from '@/lib/data/themeData';
import type {
  PaletteVariable,
  StudioComponentDefinition,
} from '@/lib/data/studioData';
import {
  THEME_SLOT_GROUPS,
  generateThemeSlots,
  moodRadius,
  oppositeModeTheme,
  slotContrasts,
  type ThemeMode,
  type ThemeMood,
  type ThemeSlotKey,
} from '@/lib/services/themeBuilder';
import { parsePaletteBaseHex } from '@/lib/services/paletteGenerator';
import { ThemePreviewPane } from './ThemePreviewPane';
import { Save, X } from 'lucide-react';
import {
  ThemeBuilderAdvancedSection,
  ThemeBuilderSimpleSection,
} from './ThemeBuilderSections';

export interface ThemeBuilderProps {
  mode: 'create' | 'edit' | 'duplicate';
  baseTheme?: StudioTheme | null;
  themes: StudioTheme[];
  colorPalettes: PaletteVariable[];
  configurableComponents: StudioComponentDefinition[];
  locale: string;
  onClose: () => void;
  onApply: (theme: StudioTheme, pairTheme?: StudioTheme) => void;
}


function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function draftFromTheme(theme: StudioTheme) {
  const bindings = {} as Record<ThemeSlotKey, string>;
  const colors = {} as Record<ThemeSlotKey, string>;
  for (const group of THEME_SLOT_GROUPS) {
    for (const slot of group.slots) {
      bindings[slot] = theme.paletteBindings?.[slot] ?? '';
      colors[slot] = theme.colors[slot] ?? theme.colors.primary;
    }
  }
  return { bindings, colors };
}

/**
 * Full-screen split theme builder replacing the old 16-dropdown modal:
 * left editor (simple seed mode by default, advanced token mapping with
 * live contrast badges), right live app preview. Applying only previews
 * the theme; saving as the project default stays on the theme list.
 */
export function ThemeBuilder({
  mode,
  baseTheme,
  themes,
  colorPalettes,
  configurableComponents,
  locale,
  onClose,
  onApply,
}: ThemeBuilderProps) {
  const t = useTranslations('studioPage');
  const isEditing = mode === 'edit' && !!baseTheme;
  const hexPalettes = useMemo(
    () => colorPalettes.filter((p) => /^#[0-9a-fA-F]{6}$/.test(p.value)),
    [colorPalettes]
  );

  const initial = useMemo(() => {
    if ((mode === 'edit' || mode === 'duplicate') && baseTheme) {
      return {
        name:
          mode === 'duplicate'
            ? `${formatLocaleText(baseTheme.name, locale)} Custom`
            : formatLocaleText(baseTheme.name, locale),
        id: mode === 'duplicate' ? `${baseTheme.id}-custom` : baseTheme.id,
        description: baseTheme.description,
        themeMode: baseTheme.mode as ThemeMode,
        seed: /^#[0-9a-fA-F]{6}$/.test(baseTheme.brandColor)
          ? baseTheme.brandColor
          : baseTheme.colors.primary,
        radius: baseTheme.borderRadius,
        fontFamily: baseTheme.fontFamily ?? '',
        componentTypes: baseTheme.componentTypes ?? {},
        ...draftFromTheme(baseTheme),
      };
    }
    const defaultSeed =
      hexPalettes.find((p) => p.id === '--atom-palette-blue-500')?.value ??
      hexPalettes[0]?.value ??
      '';
    const generated = generateThemeSlots(defaultSeed, 'minimal', 'light', hexPalettes);
    return {
      name: '',
      id: '',
      description: '',
      themeMode: 'light' as ThemeMode,
      seed: defaultSeed,
      radius: moodRadius('minimal'),
      fontFamily: '',
      componentTypes: {} as Record<string, string>,
      bindings: generated.bindings,
      colors: generated.colors,
    };
    // Initial draft only; the builder remounts per open via key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [editorMode, setEditorMode] = useState<'simple' | 'advanced'>('simple');
  const [name, setName] = useState(initial.name);
  const [id, setId] = useState(initial.id);
  const [idTouched, setIdTouched] = useState(mode !== 'create');
  const [description, setDescription] = useState(initial.description);
  const [themeMode, setThemeMode] = useState<ThemeMode>(initial.themeMode);
  const [seed, setSeed] = useState(initial.seed);
  const [mood, setMood] = useState<ThemeMood>('minimal');
  const [radius, setRadius] = useState(initial.radius);
  const [fontFamily, setFontFamily] = useState(initial.fontFamily);
  const [componentTypes, setComponentTypes] = useState(initial.componentTypes);
  const [bindings, setBindings] = useState(initial.bindings);
  const [colors, setColors] = useState(initial.colors);
  const [startPoint, setStartPoint] = useState<string>(
    mode === 'create' ? 'blank' : (baseTheme?.id ?? 'blank')
  );
  const [generatePair, setGeneratePair] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    brand: true,
    surface: true,
    status: true,
    types: false,
  });
  const [previewMode, setPreviewMode] = useState<ThemeMode>(initial.themeMode);
  const [mobileWidth, setMobileWidth] = useState(false);
  const [highlightContrast, setHighlightContrast] = useState(false);

  const regenerate = (nextSeed: string, nextMood: ThemeMood, nextMode: ThemeMode) => {
    // An invalid seed (typo, translucent alpha) keeps the current slots;
    // it must not regenerate the theme from a substitute blue.
    const normalizedSeed = parsePaletteBaseHex(nextSeed);
    if (!normalizedSeed) return;
    const generated = generateThemeSlots(normalizedSeed, nextMood, nextMode, hexPalettes);
    setBindings(generated.bindings);
    setColors(generated.colors);
  };

  const handleStartPoint = (value: string) => {
    setStartPoint(value);
    if (value === 'blank') {
      regenerate(seed, mood, themeMode);
      return;
    }
    const source = themes.find((th) => th.id === value);
    if (!source) return;
    const draft = draftFromTheme(source);
    setBindings(draft.bindings);
    setColors(draft.colors);
    setThemeMode(source.mode);
    setPreviewMode(source.mode);
    setRadius(source.borderRadius);
    setFontFamily(source.fontFamily ?? '');
    setComponentTypes(source.componentTypes ?? {});
    if (/^#[0-9a-fA-F]{6}$/.test(source.brandColor)) setSeed(source.brandColor);
  };

  const handleSlotChange = (slot: ThemeSlotKey, tokenId: string) => {
    const token = hexPalettes.find((p) => p.id === tokenId);
    setBindings((prev) => ({ ...prev, [slot]: tokenId }));
    if (token) setColors((prev) => ({ ...prev, [slot]: token.value }));
  };

  const contrasts = useMemo(() => slotContrasts(colors), [colors]);
  const contrastBySlot = useMemo(
    () => new Map(contrasts.map((c) => [c.slot, c])),
    [contrasts]
  );

  const previewColors = useMemo(() => {
    if (previewMode === themeMode) return colors;
    const normalizedSeed = parsePaletteBaseHex(seed);
    if (!normalizedSeed) return colors;
    return generateThemeSlots(normalizedSeed, mood, previewMode, hexPalettes).colors;
  }, [previewMode, themeMode, colors, seed, mood, hexPalettes]);

  const cleanId = slugify(id);
  const duplicateId = themes.some(
    (th) => th.id === cleanId && !(isEditing && th.id === baseTheme?.id)
  );
  const canApply = name.trim().length > 0 && cleanId.length > 0 && !duplicateId;

  const handleApply = () => {
    if (!canApply) return;
    const theme: StudioTheme = {
      id: cleanId,
      name: name.trim(),
      description: description.trim(),
      mode: themeMode,
      category: 'custom',
      brandColor: parsePaletteBaseHex(seed) ?? colors.primary,
      borderRadius: radius,
      ...(fontFamily ? { fontFamily } : {}),
      componentTypes,
      isCustom: true,
      paletteBindings: bindings,
      colors,
    };
    let pair: StudioTheme | undefined;
    if (generatePair) {
      pair = oppositeModeTheme(theme, hexPalettes, mood);
      let candidate = pair.id;
      let counter = 2;
      while (themes.some((th) => th.id === candidate) || candidate === theme.id) {
        candidate = `${pair.id}-${counter}`;
        counter += 1;
      }
      pair = { ...pair, id: candidate };
    }
    onApply(theme, pair);
  };

  const title =
    mode === 'edit'
      ? t('themeBuilderEdit')
      : mode === 'duplicate'
        ? t('themeBuilderDuplicate')
        : t('themeBuilderCreate');

  return (
    <div className="flex-1 min-h-0 flex flex-col" data-testid="theme-builder">
      {/* Builder header */}
      <div className="shrink-0 flex flex-wrap items-center gap-2 px-4 py-2.5 border-b border-(--border-subtle) bg-(--bg-primary)">
        <h2 className="text-sm font-bold text-(--text-primary)">{title}</h2>
        <Badge variant="warning" className="text-xs">
          {t('themePreviewUnsaved')}
        </Badge>
        <div className="flex items-center gap-1 ml-auto" role="group" aria-label={t('themeBuilderTitle')}>
          <Button
            variant={editorMode === 'simple' ? 'primary' : 'ghost'}
            size="sm"
            className="text-xs h-7 px-2.5"
            onClick={() => setEditorMode('simple')}
          >
            {t('themeBuilderSimple')}
          </Button>
          <Button
            variant={editorMode === 'advanced' ? 'primary' : 'ghost'}
            size="sm"
            className="text-xs h-7 px-2.5"
            onClick={() => setEditorMode('advanced')}
          >
            {t('themeBuilderAdvanced')}
          </Button>
        </div>
        <Button variant="ghost" size="sm" isIconOnly onClick={onClose} aria-label={t('themeBuilderClose')}>
          <X className="w-4 h-4" />
        </Button>
      </div>

      <div className="flex-1 min-h-0 flex flex-col lg:flex-row lg:overflow-hidden overflow-y-auto">
        {/* Left editor */}
        <section className="w-full lg:w-80 xl:w-96 shrink-0 border-b lg:border-b-0 lg:border-r border-(--border-subtle) bg-(--bg-primary) lg:overflow-y-auto studio-scrollbar">
          <div className="p-4 flex flex-col gap-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="font-semibold text-(--text-primary)">{t('themeName')}</label>
                <Input
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (!idTouched) setId(slugify(e.target.value));
                  }}
                  className="w-full text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-(--text-primary)">{t('themeId')}</label>
                <Input
                  type="text"
                  value={id}
                  disabled={isEditing}
                  onChange={(e) => {
                    setId(e.target.value);
                    setIdTouched(true);
                  }}
                  className="w-full font-mono text-xs"
                />
                {duplicateId && (
                  <p className="text-(--atom-color-destructive)" role="alert">
                    {t('themeIdDuplicate')}
                  </p>
                )}
              </div>
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-(--text-primary)">{t('themeDescription')}</label>
              <Input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full text-xs"
              />
            </div>

            {editorMode === 'simple' ? (
              <ThemeBuilderSimpleSection
                themes={themes}
                locale={locale}
                startPoint={startPoint}
                onStartPoint={handleStartPoint}
                seed={seed}
                onSeed={(value) => {
                  setSeed(value);
                  if (parsePaletteBaseHex(value)) {
                    regenerate(value, mood, themeMode);
                  }
                }}
                colors={colors}
                mood={mood}
                onMood={(nextMood) => {
                  setMood(nextMood);
                  setRadius(moodRadius(nextMood));
                  regenerate(seed, nextMood, themeMode);
                }}
                themeMode={themeMode}
                onThemeMode={(nextMode) => {
                  setThemeMode(nextMode);
                  setPreviewMode(nextMode);
                  regenerate(seed, mood, nextMode);
                }}
                radius={radius}
                onRadius={setRadius}
                fontFamily={fontFamily}
                onFontFamily={setFontFamily}
                generatePair={generatePair}
                onGeneratePair={setGeneratePair}
              />
            ) : (
              <ThemeBuilderAdvancedSection
                locale={locale}
                openGroups={openGroups}
                onToggleGroup={(groupId) =>
                  setOpenGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }))
                }
                contrastBySlot={contrastBySlot}
                bindings={bindings}
                colors={colors}
                hexPalettes={hexPalettes}
                onSlotChange={handleSlotChange}
                configurableComponents={configurableComponents}
                componentTypes={componentTypes}
                onComponentType={(compId, typeId) => {
                  const next = { ...componentTypes };
                  if (typeId) next[compId] = typeId;
                  else delete next[compId];
                  setComponentTypes(next);
                }}
              />
            )}
          </div>

          <div className="sticky bottom-0 bg-(--bg-primary) border-t border-(--border-subtle) p-4 flex flex-col gap-2">
            <p className="text-xs text-(--text-secondary) leading-relaxed">
              {t('themeBuilderPreviewNote')}
            </p>
            <div className="flex items-center justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={onClose} className="text-xs">
                {t('btnCancel')}
              </Button>
              <Button
                variant="primary"
                size="sm"
                disabled={!canApply}
                onClick={handleApply}
                className="text-xs flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isEditing ? t('themeBuilderApplyEdit') : t('themeBuilderApplyCreate')}</span>
              </Button>
            </div>
          </div>
        </section>

        <ThemePreviewPane
          colors={previewColors}
          borderRadius={radius}
          fontFamily={fontFamily || undefined}
          previewMode={previewMode}
          onPreviewModeChange={setPreviewMode}
          mobileWidth={mobileWidth}
          onMobileWidthChange={setMobileWidth}
          highlightContrast={highlightContrast}
          onHighlightContrastChange={setHighlightContrast}
        />
      </div>
    </div>
  );
}
