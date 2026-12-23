'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Badge, Button, Input, NativeSelect, Slider } from '@/components/ui';
import { useStudio } from '@/components/studio/context/StudioContext';
import { InlineTokenText, InlineTokenValue } from './InlineTokenValue';
import {
  normalizeHex,
  previewFamilyScale,
  resolvePaletteHex,
} from '@/lib/services/paletteWorkbench';
import { formatLocaleText } from '@/lib/utils/localeFormat';
import { Check, Copy, Trash2, X } from 'lucide-react';

/**
 * Right-side token inspector drawer: inline editing (color picker,
 * HEX/value, name, description), WCAG contrast badges, usage sites
 * with jump-to-component, 50-900 family preview/apply, and safe
 * deletion with replacement guidance. Opens on swatch click; there
 * are no hover-hidden actions anywhere in the palette tab.
 */
export function TokenInspector() {
  const {
    locale,
    t,
    paletteVariables,
    selectedPaletteId,
    setSelectedPaletteId,
    paletteAudits,
    handleInlineUpdatePalette,
    handleDeletePalette,
    handleReplaceAndDeletePalette,
    handleApplyPaletteScale,
    handleCopyPalette,
    copiedPaletteId,
    handleJumpToComponent,
  } = useStudio();

  const token = paletteVariables.find((p) => p.id === selectedPaletteId) ?? null;
  const audit = token ? paletteAudits.get(token.id) : undefined;
  const hex = token ? resolvePaletteHex(paletteVariables, token) : null;

  const familyBase = useMemo(() => {
    if (!token || token.category !== 'color' || !token.family) return null;
    const baseToken = paletteVariables.find(
      (p) => p.id === `--atom-palette-${token.family}-500`
    );
    const baseHex = baseToken ? resolvePaletteHex(paletteVariables, baseToken) : hex;
    return baseHex ? { family: token.family, baseHex } : null;
  }, [token, paletteVariables, hex]);

  const [previewBase, setPreviewBase] = useState<string | null>(null);
  const [lightnessShift, setLightnessShift] = useState(0);
  const [replacementId, setReplacementId] = useState('');

  useEffect(() => {
    setPreviewBase(null);
    setLightnessShift(0);
    setReplacementId('');
  }, [selectedPaletteId]);

  if (!token) return null;

  const previewSteps =
    familyBase && previewBase
      ? previewFamilyScale(familyBase.family, previewBase, lightnessShift)
      : null;

  const replacementCandidates = paletteVariables.filter(
    (p) => p.id !== token.id && p.category === token.category
  );
  const effectiveReplacement = replacementId || replacementCandidates[0]?.id || '';

  const contrastLabel = (reference: string) =>
    reference === 'bgPrimary'
      ? t('tokenContrastBg')
      : reference === 'white'
        ? t('tokenContrastWhite')
        : t('tokenContrastText');

  return (
    <aside
      data-testid="token-inspector"
      className="w-80 shrink-0 h-full overflow-y-auto studio-scrollbar border-l border-(--border-subtle) bg-(--bg-primary) p-5 flex flex-col gap-5 max-lg:fixed max-lg:right-0 max-lg:top-0 max-lg:z-40"
      aria-label={t('tokenInspectorTitle')}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-(--text-primary) truncate">
            {formatLocaleText(token.name, locale)}
          </h3>
          <p className="font-mono text-xs text-(--text-muted) break-all">{token.id}</p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          isIconOnly
          onClick={() => setSelectedPaletteId(null)}
          className="p-1 h-auto shrink-0"
          aria-label={t('tokenInspectorTitle')}
        >
          <X className="w-4 h-4" />
        </Button>
      </div>

      {token.category === 'color' && (
        <div
          style={{ backgroundColor: hex ?? token.value }}
          className="h-16 w-full rounded-(--radius-sm) border border-(--border-subtle) flex items-end p-2"
        >
          <span className="font-mono text-xs font-bold text-(--atom-palette-white) bg-(--atom-palette-gray-900) px-1.5 py-0.5 rounded">
            {hex ?? token.value}
          </span>
        </div>
      )}

      <div className="flex flex-col gap-3">
        <div>
          <label className="font-semibold text-xs text-(--text-secondary) block mb-1">
            {t('paletteNameLabel')}
          </label>
          <InlineTokenText token={token} field="name" ariaLabel={t('paletteNameLabel')} />
        </div>
        <div>
          <label className="font-semibold text-xs text-(--text-secondary) block mb-1">
            {t('thPaletteValue')}
          </label>
          <div className="flex items-center gap-2">
            {token.category === 'color' && hex && (
              <Input
                type="color"
                value={hex}
                aria-label={t('tokenColorPicker')}
                className="w-12 h-10 shrink-0 p-1 cursor-pointer"
                onChange={(event) => {
                  const next = normalizeHex(event.target.value);
                  if (next) handleInlineUpdatePalette(token.id, { value: next });
                }}
              />
            )}
            <InlineTokenValue token={token} className="flex-1" ariaLabel={t('thPaletteValue')} />
            <Button
              variant="ghost"
              size="sm"
              isIconOnly
              onClick={() => handleCopyPalette(token.id)}
              className="p-1 h-auto shrink-0"
              title={t('paletteCopyVar')}
              aria-label={t('paletteCopyVar')}
            >
              {copiedPaletteId === token.id ? (
                <Check className="w-4 h-4 text-(--atom-color-success)" />
              ) : (
                <Copy className="w-4 h-4 text-(--text-muted)" />
              )}
            </Button>
          </div>
        </div>
        <div>
          <label className="font-semibold text-xs text-(--text-secondary) block mb-1">
            {t('paletteDescLabel')}
          </label>
          <InlineTokenText
            token={token}
            field="description"
            ariaLabel={t('paletteDescLabel')}
          />
        </div>
        <div className="flex items-center gap-1.5">
          <Badge variant="neutral">{token.category}</Badge>
          {token.family && <Badge variant="neutral">{token.family}</Badge>}
          <Badge variant={audit?.used ? 'success' : 'warning'}>
            {audit?.used ? t('paletteFilterUsed') : t('paletteFilterUnused')}
          </Badge>
        </div>
      </div>

      {audit && audit.contrast.length > 0 && (
        <section className="flex flex-col gap-2">
          <h4 className="text-xs font-bold text-(--text-primary)">{t('tokenContrastTitle')}</h4>
          {audit.contrast.map((badge) => (
            <div
              key={badge.reference}
              className="flex items-center justify-between gap-2 text-xs"
              data-testid={`contrast-${badge.reference}`}
            >
              <span className="flex items-center gap-2 text-(--text-secondary)">
                <span
                  style={{ backgroundColor: badge.referenceHex }}
                  className="w-4 h-4 rounded border border-(--border-subtle) shrink-0"
                />
                {contrastLabel(badge.reference)}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="font-mono font-semibold text-(--text-primary)">
                  {badge.ratio.toFixed(2)}:1
                </span>
                <Badge variant={badge.pass ? 'success' : 'destructive'}>
                  {badge.pass ? 'PASS' : 'FAIL'}
                </Badge>
              </span>
            </div>
          ))}
        </section>
      )}

      <section className="flex flex-col gap-2">
        <h4 className="text-xs font-bold text-(--text-primary)">{t('tokenUsageTitle')}</h4>
        {audit && audit.impactCount === 0 && (
          <p className="text-xs text-(--text-muted)">{t('tokenUsageNone')}</p>
        )}
        {audit && audit.componentSites.length > 0 && (
          <div className="flex flex-col gap-1">
            <p className="text-xs font-semibold text-(--text-secondary)">
              {t('tokenUsageComponents')}
            </p>
            {audit.componentSites.map((site, index) => (
              <Button
                key={`${site.componentId}-${site.variableId}-${site.propertyKey}-${site.typeId ?? ''}-${index}`}
                variant="ghost"
                size="sm"
                onClick={() => handleJumpToComponent(site.componentId, site.variableId)}
                className="justify-start text-left text-xs h-auto p-1.5 font-normal"
              >
                <span className="text-(--text-primary)">
                  <span className="font-semibold">{site.componentName}</span>{' '}
                  <span className="text-(--text-muted)">
                    ({site.variableId} · {site.propertyKey}
                    {site.typeId ? ` · ${site.typeId}` : ''})
                  </span>
                </span>
              </Button>
            ))}
          </div>
        )}
        {audit && audit.themeRefs.length > 0 && (
          <div className="flex flex-col gap-1">
            <p className="text-xs font-semibold text-(--text-secondary)">
              {t('tokenUsageThemes')}
            </p>
            {audit.themeRefs.map((ref) => (
              <p key={`${ref.themeId}-${ref.slot}`} className="text-xs text-(--text-secondary)">
                {ref.themeName} <span className="text-(--text-muted)">({ref.slot})</span>
              </p>
            ))}
          </div>
        )}
        {audit && audit.statusRefs.length > 0 && (
          <div className="flex flex-col gap-1">
            <p className="text-xs font-semibold text-(--text-secondary)">
              {t('tokenUsageStatus')}
            </p>
            {audit.statusRefs.map((id) => (
              <p key={id} className="font-mono text-xs text-(--text-secondary)">
                {id}
              </p>
            ))}
          </div>
        )}
        {audit && audit.aliasRefs.length > 0 && (
          <div className="flex flex-col gap-1">
            <p className="text-xs font-semibold text-(--text-secondary)">
              {t('tokenUsageAlias')}
            </p>
            {audit.aliasRefs.map((id) => (
              <p key={id} className="font-mono text-xs text-(--text-secondary)">
                {id}
              </p>
            ))}
          </div>
        )}
      </section>

      {familyBase && (
        <section className="flex flex-col gap-3 border-t border-(--border-subtle) pt-4">
          <h4 className="text-xs font-bold text-(--text-primary)">
            {t('tokenFamilyScaleTitle')}
          </h4>
          <div>
            <label className="font-semibold text-xs text-(--text-secondary) block mb-1">
              {t('tokenFamilyBase')}
            </label>
            <div className="flex items-center gap-2">
              <Input
                type="color"
                value={previewBase ?? familyBase.baseHex}
                aria-label={t('tokenFamilyBase')}
                className="w-12 h-10 shrink-0 p-1 cursor-pointer"
                onChange={(event) => {
                  const next = normalizeHex(event.target.value);
                  if (next) setPreviewBase(next);
                }}
              />
              <span className="font-mono text-xs text-(--text-secondary)">
                {previewBase ?? familyBase.baseHex}
              </span>
            </div>
          </div>
          <Slider
            label={t('tokenFamilyLightness')}
            value={lightnessShift}
            min={-20}
            max={20}
            step={1}
            showValue
            formatValue={(value) => `${value > 0 ? '+' : ''}${value}`}
            onChange={(value) => {
              setLightnessShift(value);
              setPreviewBase((prev) => prev ?? familyBase.baseHex);
            }}
          />
          {previewSteps && (
            <div className="flex flex-col gap-2" data-testid="family-scale-preview">
              <p className="text-xs font-semibold text-(--text-secondary)">
                {t('tokenFamilyPreview')}
              </p>
              <div className="grid grid-cols-5 gap-1">
                {previewSteps.map((step) => (
                  <div key={step.step} className="flex flex-col gap-0.5">
                    <div
                      style={{ backgroundColor: step.value }}
                      className="h-8 rounded border border-(--border-subtle)"
                      title={`${step.id} ${step.value}`}
                    />
                    <span className="font-mono text-xs text-(--text-muted) text-center">
                      {step.step}
                    </span>
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="primary"
                  size="sm"
                  className="text-xs"
                  onClick={() => {
                    handleApplyPaletteScale(
                      previewSteps.map((step) => {
                        const existing = paletteVariables.find((p) => p.id === step.id);
                        return {
                          id: step.id,
                          name: existing?.name ?? step.name,
                          category: 'color' as const,
                          value: step.value,
                          description: existing?.description ?? step.description,
                          family: step.family,
                        };
                      })
                    );
                    setPreviewBase(null);
                    setLightnessShift(0);
                  }}
                >
                  {t('tokenFamilyApply')}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  className="text-xs"
                  onClick={() => {
                    setPreviewBase(null);
                    setLightnessShift(0);
                  }}
                >
                  {t('tokenFamilyCancelPreview')}
                </Button>
              </div>
            </div>
          )}
        </section>
      )}

      <section className="flex flex-col gap-2 border-t border-(--border-subtle) pt-4">
        <h4 className="text-xs font-bold text-(--text-primary)">{t('tokenDeleteTitle')}</h4>
        {audit && audit.impactCount > 0 ? (
          <>
            <p className="text-xs font-semibold text-(--atom-color-destructive)">
              {t('tokenDeleteImpact', { count: audit.impactCount })}
            </p>
            <p className="text-xs text-(--text-secondary)">{t('tokenDeleteGuide')}</p>
            <label className="font-semibold text-xs text-(--text-secondary) block">
              {t('tokenReplaceLabel')}
            </label>
            <NativeSelect
              value={effectiveReplacement}
              onChange={(event) => setReplacementId(event.target.value)}
              className="w-full"
              aria-label={t('tokenReplaceLabel')}
            >
              {replacementCandidates.map((candidate) => (
                <option key={candidate.id} value={candidate.id}>
                  {formatLocaleText(candidate.name, locale)} ({candidate.id})
                </option>
              ))}
            </NativeSelect>
            <Button
              variant="destructive"
              size="sm"
              className="text-xs flex items-center gap-1.5 self-start"
              disabled={!effectiveReplacement}
              onClick={() => handleReplaceAndDeletePalette(token.id, effectiveReplacement)}
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{t('tokenReplaceDelete')}</span>
            </Button>
          </>
        ) : (
          <>
            <p className="text-xs text-(--text-secondary)">{t('tokenDeleteUnusedGuide')}</p>
            <Button
              variant="destructive"
              size="sm"
              className="text-xs flex items-center gap-1.5 self-start"
              onClick={() => handleDeletePalette(token.id)}
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{t('paletteDeleteToken')}</span>
            </Button>
          </>
        )}
      </section>
    </aside>
  );
}
