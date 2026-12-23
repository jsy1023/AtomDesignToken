'use client';

import React from 'react';
import {
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui';
import { StudioFontFamilyPanel } from '@/components/studio/StudioFontFamilyPanel';
import { StudioStatusBanner } from '@/components/studio/layout/StudioShell';
import { useStudio } from '@/components/studio/context/StudioContext';
import { PaletteAuditBar } from '@/components/studio/palette/PaletteAuditBar';
import { TokenInspector } from '@/components/studio/palette/TokenInspector';
import { InlineTokenValue } from '@/components/studio/palette/InlineTokenValue';
import { matchesUsageFilter } from '@/lib/services/paletteWorkbench';
import type { PaletteVariable } from '@/lib/data/studioData';
import { formatLocaleText } from '@/lib/utils/localeFormat';
import {
  Check,
  Copy,
  Palette,
  Plus,
  Ruler,
  Sparkles,
  Square,
  Trash2,
  Type,
} from 'lucide-react';

function isLightHexColor(hex?: string): boolean {
  if (!hex || !hex.startsWith('#')) return false;
  const clean = hex.slice(1);
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  if (full.length !== 6) return false;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  // Relative luminance heuristic for readable swatch foreground contrast
  return (r * 299 + g * 587 + b * 114) / 1000 > 165;
}

export function PaletteManagerWorkspace() {
  const {
    locale,
    t,
    statusTokens,
    paletteVariables,
    paletteCategoryFilter,
    colorFamilyFilter,
    displayedPalettes,
    dynamicFamilyKeys,
    copiedPaletteId,
    handleCopyPalette,
    handleUpdateFontToken,
    handleDeletePalette,
    setIsAddPaletteOpen,
    setIsPaletteGeneratorOpen,
    selectedPaletteId,
    setSelectedPaletteId,
    paletteUsageFilter,
    paletteAudits,
  } = useStudio();

  const passesAudit = (pal: PaletteVariable) =>
    matchesUsageFilter(paletteAudits.get(pal.id), paletteUsageFilter);
  const auditedPalettes = displayedPalettes.filter(passesAudit);

  const selectOnKey = (palId: string) => (event: React.KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      setSelectedPaletteId(palId);
    }
  };

  // Deleting a used token from a card would break bindings silently:
  // open the inspector (impact warning + replacement) instead.
  const requestDelete = (pal: PaletteVariable) => {
    const audit = paletteAudits.get(pal.id);
    if (audit && audit.impactCount > 0) {
      setSelectedPaletteId(pal.id);
    } else {
      handleDeletePalette(pal.id);
    }
  };

  const cardClass = (palId: string, base: string) =>
    `${base} cursor-pointer ${
      selectedPaletteId === palId
        ? 'border-(--accent-primary)'
        : 'border-(--border-subtle) hover:border-(--accent-primary)'
    }`;

  return (
    <div className="flex-1 flex min-w-0 h-full">
      <main className="flex-1 min-w-0 h-full overflow-y-auto p-5 sm:p-7 studio-scrollbar flex flex-col gap-6">
        <StudioStatusBanner />

        <div className="flex flex-col gap-6 pb-10">
          {/* 1. Header Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-(--radius) bg-(--bg-secondary)/30 border border-(--border-subtle)">
            <div>
              <h2 className="text-base font-bold text-(--text-primary) flex items-center gap-2">
                <Palette className="w-4 h-4 text-(--accent-primary)" />
                <span>{t('paletteManagerTitle')}</span>
              </h2>
              <p className="text-xs text-(--text-secondary) mt-0.5">{t('paletteManagerDesc')}</p>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setIsPaletteGeneratorOpen(true)}
                className="text-xs flex items-center gap-1.5 shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5 text-(--accent-primary)" />
                <span>{t('paletteGeneratorBtn')}</span>
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => setIsAddPaletteOpen(true)}
                className="text-xs flex items-center gap-1.5 shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t('addPaletteBtn')}</span>
              </Button>
            </div>
          </div>

          <PaletteAuditBar />

          {/* 2. Semantic Status & 50-900 Color Palettes */}
          {(paletteCategoryFilter === 'color' || paletteCategoryFilter === 'status') && (
            <div className="space-y-6">
              {paletteCategoryFilter === 'status' && (
                <div className="p-5 rounded-(--radius) bg-(--bg-primary) border border-(--border-subtle) flex flex-col gap-4">
                  <div className="flex items-center justify-between border-b border-(--border-subtle) pb-3">
                    <div>
                      <h3 className="text-sm font-bold text-(--text-primary) flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-(--accent-primary)" />
                        <span>{t('paletteSemanticStatusTitle')}</span>
                      </h3>
                      <p className="text-xs text-(--text-secondary) mt-0.5">
                        {t('paletteSemanticStatusDesc')}
                      </p>
                    </div>
                    <span className="text-xs font-mono text-(--text-muted)">
                      {statusTokens.length} {t('paletteStatesUnit')}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                    {statusTokens
                      .filter((st) => {
                        const pal = paletteVariables.find((p) => p.id === st.paletteId);
                        return !pal || passesAudit(pal);
                      })
                      .map((st) => {
                        const pal = paletteVariables.find((p) => p.id === st.paletteId);
                        const isCopied = copiedPaletteId === st.id;
                        return (
                          <div
                            key={st.id}
                            role="button"
                            tabIndex={0}
                            aria-label={formatLocaleText(st.name, locale)}
                            onClick={() => pal && setSelectedPaletteId(pal.id)}
                            onKeyDown={pal ? selectOnKey(pal.id) : undefined}
                            className={cardClass(
                              pal?.id ?? st.id,
                              'p-3.5 rounded-(--radius-sm) bg-(--bg-secondary)/30 border flex flex-col gap-2.5 relative transition'
                            )}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-xs text-(--text-primary)">
                                {formatLocaleText(st.name, locale)}
                              </span>
                              <Button
                                variant="ghost"
                                size="sm"
                                isIconOnly
                                onClick={(event) => {
                                  event.stopPropagation();
                                  handleCopyPalette(st.id);
                                }}
                                className="p-1 h-auto"
                                title={t('paletteCopyVar')}
                                aria-label={t('paletteCopyVar')}
                              >
                                {isCopied ? (
                                  <Check className="w-3.5 h-3.5 text-(--atom-color-success)" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5 text-(--text-muted)" />
                                )}
                              </Button>
                            </div>

                            <div
                              style={{ backgroundColor: pal?.value || 'var(--accent-primary)' }}
                              className={`w-full h-12 rounded border border-(--border-subtle) flex items-center justify-center font-mono text-xs font-bold ${
                                isLightHexColor(pal?.value)
                                  ? 'text-(--atom-palette-gray-900)'
                                  : 'text-(--atom-palette-white)'
                              }`}
                            >
                              {pal?.value}
                            </div>

                            <div className="text-xs font-mono text-(--text-muted) truncate">
                              {st.id}
                            </div>
                            <p className="text-xs text-(--text-secondary) line-clamp-2 leading-relaxed">
                              {st.description}
                            </p>
                          </div>
                        );
                      })}
                  </div>
                </div>
              )}

              {(colorFamilyFilter === 'all' ? dynamicFamilyKeys : [colorFamilyFilter]).map(
                (famKey) => {
                  const famPalettes = paletteVariables.filter(
                    (p) => p.family === famKey && passesAudit(p)
                  );
                  if (famPalettes.length === 0) return null;

                  return (
                    <div
                      key={famKey}
                      className="p-5 rounded-(--radius) bg-(--bg-primary) border border-(--border-subtle) flex flex-col gap-3"
                    >
                      <div className="flex items-center justify-between border-b border-(--border-subtle) pb-2">
                        <h3 className="text-xs font-mono font-bold uppercase text-(--text-secondary) flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-(--accent-primary)" />
                          <span>{t('paletteFamilyHeader', { family: famKey })}</span>
                        </h3>
                        <span className="text-xs font-mono text-(--text-muted)">
                          {famPalettes.length} {t('paletteStepsUnit')}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-2">
                        {famPalettes.map((pal) => {
                          const isCopied = copiedPaletteId === pal.id;
                          const audit = paletteAudits.get(pal.id);
                          return (
                            <div
                              key={pal.id}
                              role="button"
                              tabIndex={0}
                              aria-label={`${formatLocaleText(pal.name, locale)} ${pal.value}`}
                              aria-pressed={selectedPaletteId === pal.id}
                              onClick={() => setSelectedPaletteId(pal.id)}
                              onKeyDown={selectOnKey(pal.id)}
                              className={cardClass(
                                pal.id,
                                'relative rounded-(--radius-sm) border overflow-hidden bg-(--bg-primary) transition-all flex flex-col'
                              )}
                            >
                              <div
                                style={{ backgroundColor: pal.value }}
                                className="h-16 w-full"
                              />
                              <div className="p-2 flex flex-col gap-0.5 text-left">
                                <span className="font-bold text-xs text-(--text-primary) truncate">
                                  {pal.name.replace(/ \(.*\)/, '')}
                                </span>
                                <span className="font-mono text-xs text-(--text-muted) truncate">
                                  {pal.value}
                                </span>
                                <span className="flex items-center justify-between gap-1">
                                  <span
                                    className={`w-2 h-2 rounded-full shrink-0 ${
                                      audit?.contrastWarning
                                        ? 'bg-(--atom-color-warning)'
                                        : audit?.used
                                          ? 'bg-(--atom-color-success)'
                                          : 'bg-(--border-strong)'
                                    }`}
                                    title={
                                      audit?.contrastWarning
                                        ? t('paletteFilterContrast')
                                        : audit?.used
                                          ? t('paletteFilterUsed')
                                          : t('paletteFilterUnused')
                                    }
                                  />
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    isIconOnly
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      handleCopyPalette(pal.id);
                                    }}
                                    className="p-1 h-auto"
                                    title={t('paletteCopyVar')}
                                    aria-label={t('paletteCopyVar')}
                                  >
                                    {isCopied ? (
                                      <Check className="w-3.5 h-3.5 text-(--atom-color-success)" />
                                    ) : (
                                      <Copy className="w-3.5 h-3.5 text-(--text-muted)" />
                                    )}
                                  </Button>
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                }
              )}
            </div>
          )}

          {/* 3-B. SIZE & SPACING VIEW */}
          {paletteCategoryFilter === 'size' && (
            <div className="p-5 rounded-(--radius) bg-(--bg-primary) border border-(--border-subtle) flex flex-col gap-4">
              <div className="flex items-center justify-between border-b border-(--border-subtle) pb-3">
                <div>
                  <h3 className="text-sm font-bold text-(--text-primary) flex items-center gap-2">
                    <Ruler className="w-4 h-4 text-(--accent-primary)" />
                    <span>{t('paletteSizeTitle')}</span>
                  </h3>
                  <p className="text-xs text-(--text-secondary) mt-0.5">{t('paletteSizeDesc')}</p>
                </div>
                <span className="text-xs font-mono text-(--text-muted)">
                  {
                    auditedPalettes.filter(
                      (p) => p.category === 'size' || p.category === 'spacing'
                    ).length
                  }{' '}
                  {t('paletteTokensUnit')}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {auditedPalettes
                  .filter((p) => p.category === 'size' || p.category === 'spacing')
                  .map((pal) => (
                    <div
                      key={pal.id}
                      role="button"
                      tabIndex={0}
                      aria-label={formatLocaleText(pal.name, locale)}
                      onClick={() => setSelectedPaletteId(pal.id)}
                      onKeyDown={selectOnKey(pal.id)}
                      className={cardClass(
                        pal.id,
                        'p-3.5 rounded-(--radius-sm) bg-(--bg-secondary)/30 border flex flex-col gap-2 transition'
                      )}
                    >
                      <div className="flex items-center justify-between text-xs gap-2">
                        <span className="font-bold text-(--text-primary) truncate">
                          {formatLocaleText(pal.name, locale)}
                        </span>
                        <Button
                          variant="ghost"
                          size="sm"
                          isIconOnly
                          onClick={(event) => {
                            event.stopPropagation();
                            requestDelete(pal);
                          }}
                          className="p-1 h-auto text-(--text-muted) hover:text-(--atom-color-destructive) shrink-0"
                          title={t('paletteDeleteToken')}
                          aria-label={t('paletteDeleteToken')}
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                      <InlineTokenValue token={pal} className="w-full" />
                      <div className="h-4 bg-(--bg-secondary) rounded flex items-center px-1 overflow-hidden">
                        <div
                          style={{ width: pal.value }}
                          className="h-2 bg-(--accent-primary) rounded max-w-full"
                        />
                      </div>
                      <span className="font-mono text-xs text-(--text-muted) truncate">
                        {pal.id}
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* 3-C. BORDER RADIUS VIEW */}
          {paletteCategoryFilter === 'radius' && (
            <div className="p-5 rounded-(--radius) bg-(--bg-primary) border border-(--border-subtle) flex flex-col gap-4">
              <div className="flex items-center justify-between border-b border-(--border-subtle) pb-3">
                <div>
                  <h3 className="text-sm font-bold text-(--text-primary) flex items-center gap-2">
                    <Square className="w-4 h-4 text-(--accent-primary)" />
                    <span>{t('paletteRadiusTitle')}</span>
                  </h3>
                  <p className="text-xs text-(--text-secondary) mt-0.5">
                    {t('paletteRadiusDesc')}
                  </p>
                </div>
                <span className="text-xs font-mono text-(--text-muted)">
                  {auditedPalettes.filter((p) => p.category === 'radius').length}{' '}
                  {t('paletteTokensUnit')}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {auditedPalettes
                  .filter((p) => p.category === 'radius')
                  .map((pal) => (
                    <div
                      key={pal.id}
                      role="button"
                      tabIndex={0}
                      aria-label={formatLocaleText(pal.name, locale)}
                      onClick={() => setSelectedPaletteId(pal.id)}
                      onKeyDown={selectOnKey(pal.id)}
                      className={cardClass(
                        pal.id,
                        'p-4 rounded-(--radius-sm) bg-(--bg-secondary)/30 border flex flex-col items-center text-center gap-3 transition'
                      )}
                    >
                      <div
                        style={{ borderRadius: pal.value }}
                        className="w-16 h-16 bg-(--accent-primary)/15 border-2 border-(--accent-primary) flex items-center justify-center font-mono text-xs font-bold text-(--accent-primary)"
                      >
                        {pal.value}
                      </div>
                      <div className="w-full">
                        <div className="font-bold text-xs text-(--text-primary)">
                          {formatLocaleText(pal.name, locale)}
                        </div>
                        <div className="font-mono text-xs text-(--text-muted) truncate">
                          {pal.id}
                        </div>
                      </div>
                      <InlineTokenValue token={pal} className="w-full text-center" />
                      <div className="w-full flex items-center justify-end pt-1 border-t border-(--border-subtle)/40">
                        <Button
                          variant="ghost"
                          size="sm"
                          isIconOnly
                          onClick={(event) => {
                            event.stopPropagation();
                            requestDelete(pal);
                          }}
                          className="p-1 h-auto text-(--text-muted) hover:text-(--atom-color-destructive)"
                          title={t('paletteDeleteToken')}
                          aria-label={t('paletteDeleteToken')}
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* 3-D. TYPOGRAPHY VIEW */}
          {paletteCategoryFilter === 'typography' && (
            <div className="flex flex-col gap-5">
              <StudioFontFamilyPanel
                paletteVariables={paletteVariables}
                onUpdateFontToken={handleUpdateFontToken}
                locale={locale}
              />

              <div className="p-5 rounded-(--radius) bg-(--bg-primary) border border-(--border-subtle) flex flex-col gap-4">
                <div className="flex items-center justify-between border-b border-(--border-subtle) pb-3">
                  <div>
                    <h3 className="text-sm font-bold text-(--text-primary) flex items-center gap-2">
                      <Type className="w-4 h-4 text-(--accent-primary)" />
                      <span>{t('paletteTypographyTitle')}</span>
                    </h3>
                    <p className="text-xs text-(--text-secondary) mt-0.5">
                      {t('paletteTypographyDesc')}
                    </p>
                  </div>
                  <span className="text-xs font-mono text-(--text-muted)">
                    {
                      auditedPalettes.filter(
                        (p) => p.category === 'typography' && p.family !== 'font-family'
                      ).length
                    }{' '}
                    {t('paletteTokensUnit')}
                  </span>
                </div>

                <div className="divide-y divide-(--border-subtle)">
                  {auditedPalettes
                    .filter((p) => p.category === 'typography' && p.family !== 'font-family')
                    .map((pal) => (
                      <div
                        key={pal.id}
                        role="button"
                        tabIndex={0}
                        aria-label={formatLocaleText(pal.name, locale)}
                        onClick={() => setSelectedPaletteId(pal.id)}
                        onKeyDown={selectOnKey(pal.id)}
                        className={`py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-2 rounded transition cursor-pointer ${
                          selectedPaletteId === pal.id
                            ? 'bg-(--bg-secondary)'
                            : 'hover:bg-(--bg-secondary)/30'
                        }`}
                      >
                        <div className="min-w-48">
                          <div className="font-bold text-sm text-(--text-primary)">
                            {formatLocaleText(pal.name, locale)}
                          </div>
                          <div className="font-mono text-xs text-(--text-muted)">{pal.id}</div>
                        </div>

                        <div
                          style={{
                            fontSize: pal.id.startsWith('--atom-typography-')
                              ? pal.value
                              : undefined,
                            fontWeight: pal.id.includes('weight') ? pal.value : undefined,
                            fontFamily:
                              pal.family === 'font-family' ? pal.value : 'var(--atom-font-sans)',
                          }}
                          className="text-(--text-primary) truncate flex-1"
                        >
                          {t('paletteTypographySample')}
                        </div>

                        <InlineTokenValue token={pal} className="w-28 shrink-0" />
                      </div>
                    ))}
                </div>
              </div>
            </div>
          )}

          {/* 3-E. ALL TOKENS TABLE VIEW */}
          {paletteCategoryFilter === 'all' && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="p-3">{t('thPaletteName')}</TableHead>
                  <TableHead className="p-3">{t('thPaletteCategory')}</TableHead>
                  <TableHead className="p-3">{t('thPaletteValue')}</TableHead>
                  <TableHead className="p-3">{t('paletteDescLabel')}</TableHead>
                  <TableHead className="p-3 text-right">{t('thPaletteAction')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {auditedPalettes.map((pal) => (
                  <TableRow
                    key={pal.id}
                    onClick={() => setSelectedPaletteId(pal.id)}
                    className={`transition-colors cursor-pointer ${
                      selectedPaletteId === pal.id
                        ? 'bg-(--bg-secondary)'
                        : 'hover:bg-(--bg-secondary)/30'
                    }`}
                  >
                    <TableCell className="p-3">
                      <div className="font-semibold text-(--text-primary)">
                        {formatLocaleText(pal.name, locale)}
                      </div>
                      <div className="font-mono text-xs text-(--text-muted)">{pal.id}</div>
                    </TableCell>
                    <TableCell className="p-3">
                      <span className="font-mono text-xs px-2 py-0.5 rounded bg-(--bg-secondary) text-(--text-secondary) border border-(--border-subtle)">
                        {pal.category}
                      </span>
                    </TableCell>
                    <TableCell className="p-3">
                      <div className="flex items-center gap-2">
                        {pal.category === 'color' && (
                          <span
                            style={{ backgroundColor: pal.value }}
                            className="w-4 h-4 rounded border border-(--border-subtle) shrink-0"
                          />
                        )}
                        <InlineTokenValue token={pal} className="w-32" />
                      </div>
                    </TableCell>
                    <TableCell className="p-3 text-xs text-(--text-secondary)">
                      {pal.description || '-'}
                    </TableCell>
                    <TableCell className="p-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(event) => {
                            event.stopPropagation();
                            setSelectedPaletteId(pal.id);
                          }}
                          className="text-xs text-(--text-secondary) hover:text-(--accent-primary) h-auto p-1 font-medium whitespace-nowrap"
                        >
                          <span>{t('paletteInspect')}</span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(event) => {
                            event.stopPropagation();
                            requestDelete(pal);
                          }}
                          className="text-xs text-(--atom-color-destructive) h-auto p-1 font-medium flex items-center gap-1 whitespace-nowrap"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>{t('deleteBtn')}</span>
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
      </main>
      <TokenInspector />
    </div>
  );
}
