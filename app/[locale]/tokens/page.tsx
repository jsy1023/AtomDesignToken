'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import { Header } from '@/components/Header';
import {
  Palette,
  Type,
  Maximize2,
  Box,
  Layers,
  Search,
  ExternalLink,
  X,
  LayoutGrid,
  FileCode,
} from 'lucide-react';

import { useThemeEditor } from '@/components/editor/ThemeEditorProvider';
import { exportToCSS, exportToTailwind } from '@/lib/services/themeEngine';
import {
  atomTokens,
  TokenCategory,
  ColorToken,
  ALL_COLOR_TOKENS,
  TYPOGRAPHY_TOKENS,
  RADIUS_TOKENS,
  SPACING_TOKENS,
  SHADOW_TOKENS,
  LAYOUT_TOKENS,
} from '@/lib/data/tokens';
import { copyTextToClipboard, matchesTokenQuery } from '@/lib/services/tokenDisplay';
import { ATOM_VERSION } from '@/lib/version';
import { useI18n } from '@/lib/i18n';
import { Button, Input, Nav, NavItem, NavLink } from '@/components/ui';
import { TokensHeroSection } from '@/components/tokens/TokensHeroSection';
import { TokensTablePanels } from '@/components/tokens/TokensTablePanels';
import { TokensJsonPreviewSection } from '@/components/tokens/TokensJsonPreviewSection';
import { TokensLiveShowcaseSection } from '@/components/tokens/TokensLiveShowcaseSection';
import {
  getTokensCopy,
  resolveSupportedLocale,
  TokenJsonLayerSlice,
} from '@/components/tokens/tokensCopy';

export default function TokensPage() {
  const { theme, updateColor, updateBorderRadius, resetTheme, isDirty } = useThemeEditor();
  const { t } = useI18n();
  const locale = resolveSupportedLocale(useLocale());
  const copy = (key: Parameters<typeof getTokensCopy>[1]) => getTokensCopy(locale, key);

  const [activeCategory, setActiveCategory] = useState<TokenCategory | 'json'>('color');
  const [jsonLayer, setJsonLayer] = useState<TokenJsonLayerSlice>('all');
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const [copyFailed, setCopyFailed] = useState(false);
  const [colorTier, setColorTier] = useState<'all' | 'palette' | 'semantic'>('all');
  const copyTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  React.useEffect(() => () => {
    if (copyTimer.current) clearTimeout(copyTimer.current);
  }, []);
  const [copiedJson, setCopiedJson] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  // Header Cmd+K links here as /tokens?q=<css-var>; start filtered to it.
  React.useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('q');
    if (q) setSearchQuery(q);
  }, []);

  const liveBrandColor = theme?.color?.primary || 'var(--accent-primary)';
  const liveRadius = theme?.borderRadius || '16px';

  const tokenJsonData = React.useMemo(() => {
    const cloned = JSON.parse(JSON.stringify(atomTokens.document));
    if (isDirty) {
      cloned.customOverrides = {
        primary: liveBrandColor,
        bgPrimary: theme?.color?.bgPrimary,
        bgSecondary: theme?.color?.bgSecondary,
        textPrimary: theme?.color?.textPrimary,
        borderRadius: liveRadius,
      };
    }
    return cloned;
  }, [
    isDirty,
    liveBrandColor,
    liveRadius,
    theme?.color?.bgPrimary,
    theme?.color?.bgSecondary,
    theme?.color?.textPrimary,
  ]);

  const displayedJsonText =
    jsonLayer === 'all'
      ? JSON.stringify(tokenJsonData, null, 2)
      : JSON.stringify({ [jsonLayer]: tokenJsonData[jsonLayer] }, null, 2);

  const flashCopied = (apply: () => void, clear: () => void) => {
    if (copyTimer.current) clearTimeout(copyTimer.current);
    apply();
    copyTimer.current = setTimeout(clear, 2000);
  };

  const handleCopy = async (text: string) => {
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopyFailed(false);
      flashCopied(
        () => setCopiedText(text),
        () => setCopiedText(null)
      );
    } else {
      setCopiedText(null);
      flashCopied(
        () => setCopyFailed(true),
        () => setCopyFailed(false)
      );
    }
  };

  const handleCopyJson = async () => {
    const ok = await copyTextToClipboard(displayedJsonText);
    if (ok) {
      setCopyFailed(false);
      flashCopied(
        () => setCopiedJson(true),
        () => setCopiedJson(false)
      );
    } else {
      flashCopied(
        () => setCopyFailed(true),
        () => setCopyFailed(false)
      );
    }
  };

  const triggerDownload = (content: string, filename: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadJson = () => {
    triggerDownload(
      displayedJsonText,
      jsonLayer === 'all' ? 'tokens.json' : `tokens.${jsonLayer}.json`,
      'application/json'
    );
  };

  const handleDownloadCss = () => {
    triggerDownload(exportToCSS(theme), 'atom-ui.custom.css', 'text/css');
  };

  const handleDownloadTailwind = () => {
    triggerDownload(exportToTailwind(theme), 'tailwind.config.ts', 'text/typescript');
  };

  const COLOR_TOKENS: ColorToken[] = ALL_COLOR_TOKENS.map((token) =>
    token.variable === '--atom-color-primary' ? { ...token, value: liveBrandColor } : token
  );

  const filteredColors = COLOR_TOKENS.filter(
    (item) =>
      (colorTier === 'all' || item.tier === colorTier) &&
      matchesTokenQuery(
        [item.name, item.variable, `var(${item.variable})`, item.value, item.description, item.category, item.tier, item.family, item.reference],
        searchQuery
      )
  );

  const filteredTypography = TYPOGRAPHY_TOKENS.filter((item) =>
    matchesTokenQuery(
      [item.name, item.variable, item.fontSize, item.lineHeight, item.weight, item.sample],
      searchQuery
    )
  );

  const filteredRadius = RADIUS_TOKENS.filter((item) =>
    matchesTokenQuery([item.name, item.variable, item.value, item.description], searchQuery)
  );

  const filteredSpacing = SPACING_TOKENS.filter((item) =>
    matchesTokenQuery([item.name, item.variable, item.value, `${item.px}px`], searchQuery)
  );

  const filteredShadow = SHADOW_TOKENS.filter((item) =>
    matchesTokenQuery([item.name, item.variable, item.value, item.description], searchQuery)
  );

  const filteredLayout = LAYOUT_TOKENS.filter((item) =>
    matchesTokenQuery([item.name, item.variable, item.value, item.description, item.type], searchQuery)
  );

  const TABS: { id: TokenCategory | 'json'; label: string; icon: React.ElementType; count?: number }[] = [
    { id: 'color', label: t('tokens.tabColors'), icon: Palette, count: filteredColors.length },
    { id: 'typography', label: t('tokens.tabTypography'), icon: Type, count: filteredTypography.length },
    { id: 'radius', label: t('tokens.tabRadius'), icon: Maximize2, count: filteredRadius.length },
    { id: 'spacing', label: t('tokens.tabSpacing'), icon: Box, count: filteredSpacing.length },
    { id: 'shadow', label: t('tokens.tabShadow'), icon: Layers, count: filteredShadow.length },
    { id: 'layout', label: t('tokens.tabLayout'), icon: LayoutGrid, count: filteredLayout.length },
    { id: 'json', label: t('tokens.tabJson'), icon: FileCode },
  ];

  return (
    <div className="min-h-screen bg-(--bg-primary) text-(--text-primary) flex flex-col justify-between transition-colors">
        <Header brandColor={liveBrandColor} />

        <main id="main-content" tabIndex={-1} className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-7 flex-1 flex flex-col gap-6 sm:gap-7">
          <TokensHeroSection
            locale={locale}
            title={t('tokens.title')}
            description={t('tokens.description')}
            brandColorLabel={t('tokens.brandColor')}
            radiusLabel={t('tokens.radius')}
            jsonTabLabel={t('tokens.tabJson')}
            liveBrandColor={liveBrandColor}
            liveRadius={liveRadius}
            isJsonActive={activeCategory === 'json'}
            onUpdateColor={(c) => updateColor('primary', c)}
            onUpdateRadius={updateBorderRadius}
            onSelectJsonTab={() => setActiveCategory('json')}
          />

          {/* 2. Interactive Tokens Explorer */}
          <section className="flex flex-col gap-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-(--border-subtle) pb-2">
              <Nav variant="pills" size="sm">
                {TABS.map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <NavItem key={tab.id}>
                      <NavLink
                        asButton
                        active={activeCategory === tab.id}
                        icon={<Icon className="w-3.5 h-3.5" />}
                        badge={
                          tab.count !== undefined ? (
                            <span className="text-xs font-mono opacity-60">({tab.count})</span>
                          ) : undefined
                        }
                        onClick={() => setActiveCategory(tab.id)}
                      >
                        {tab.label}
                      </NavLink>
                    </NavItem>
                  );
                })}
              </Nav>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                {activeCategory === 'color' && (
                  <Nav variant="pills" size="sm">
                    {(
                      [
                        ['all', copy('tierAll')],
                        ['semantic', copy('tierSemantic')],
                        ['palette', copy('tierPalette')],
                      ] as const
                    ).map(([tier, label]) => (
                      <NavItem key={tier}>
                        <NavLink
                          asButton
                          active={colorTier === tier}
                          onClick={() => setColorTier(tier)}
                        >
                          {label}
                        </NavLink>
                      </NavItem>
                    ))}
                  </Nav>
                )}
              <div className="relative w-full sm:w-60">
                <Input
                  type="text"
                  leftIcon={<Search className="w-3.5 h-3.5 text-(--text-muted)" />}
                  placeholder={t('common.search')}
                  value={searchQuery}
                  disabled={activeCategory === 'json'}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pr-7 py-1 text-xs h-auto"
                />
                {searchQuery && (
                  <Button
                    variant="ghost"
                    size="sm"
                    isIconOnly
                    onClick={() => setSearchQuery('')}
                    className="absolute right-1 top-1/2 -translate-y-1/2 text-(--text-muted) hover:text-(--text-primary) p-1 h-auto"
                    title={copy('clearSearch')}
                  >
                    <X className="w-3.5 h-3.5" />
                  </Button>
                )}
              </div>
              </div>
            </div>
            <p aria-live="polite" className={`text-xs min-h-4 ${copyFailed ? 'text-(--atom-color-destructive)' : 'text-(--text-muted)'}`}>
              {copyFailed
                ? copy('copyFailed')
                : copiedText
                  ? `${copy('copiedAnnouncement')}: ${copiedText}`
                  : ''}
            </p>

            {activeCategory === 'json' ? (
              <TokensJsonPreviewSection
                locale={locale}
                version={ATOM_VERSION}
                jsonLayer={jsonLayer}
                displayedJsonText={displayedJsonText}
                isDirty={isDirty}
                copiedJson={copiedJson}
                copiedLabel={t('common.copied')}
                jsonCopyLabel={t('tokens.jsonCopy')}
                jsonDownloadLabel={t('tokens.jsonDownload')}
                onSelectLayer={setJsonLayer}
                onResetTheme={resetTheme}
                onCopyJson={handleCopyJson}
                onDownloadCss={handleDownloadCss}
                onDownloadTailwind={handleDownloadTailwind}
                onDownloadJson={handleDownloadJson}
              />
            ) : (
              <TokensTablePanels
                locale={locale}
                activeCategory={activeCategory}
                copiedText={copiedText}
                onCopy={handleCopy}
                filteredColors={filteredColors}
                filteredTypography={filteredTypography}
                filteredRadius={filteredRadius}
                filteredSpacing={filteredSpacing}
                filteredShadow={filteredShadow}
                filteredLayout={filteredLayout}
              />
            )}
          </section>

          <TokensLiveShowcaseSection
            locale={locale}
            liveBrandColor={liveBrandColor}
            liveRadius={liveRadius}
          />
        </main>

        <footer className="border-t border-(--border-subtle) py-8 bg-(--bg-secondary) mt-12">
          <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-(--text-secondary)">
            <div className="flex items-center gap-2">
              <span className="font-bold text-(--text-primary)">AtomDesignToken Specification</span>
              <span>— Universal W3C DTCG Token System</span>
            </div>
            <div className="flex items-center gap-4">
              <Link href="/" className="hover:text-(--text-primary) transition-colors">
                {copy('footerHome')}
              </Link>
              <Link href="/patterns" className="hover:text-(--text-primary) transition-colors">
                {copy('footerPatterns')}
              </Link>
              <Link href="/components/button" className="hover:text-(--text-primary) transition-colors">
                {copy('footerComponents')}
              </Link>
              <a
                href="https://www.designtokens.org/tr/2025.10/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-(--text-primary) inline-flex items-center gap-1 transition-colors"
              >
                <span>W3C DTCG</span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
                <span className="sr-only">{t('accessibility.opensInNewTab', '(새 탭에서 열림)')}</span>
              </a>
              <span className="text-(--text-muted) font-mono">v{ATOM_VERSION}</span>
            </div>
          </div>
        </footer>
    </div>
  );
}
