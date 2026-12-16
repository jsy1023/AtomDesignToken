'use client';

import React from 'react';
import { Copy, Check } from 'lucide-react';
import {
  Button,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui';
import {
  TokenCategory,
  ColorToken,
  TypographyToken,
  RadiusToken,
  SpacingToken,
  ShadowToken,
  LayoutToken,
} from '@/lib/data/tokens';
import { getTokensCopy, SupportedLocale } from './tokensCopy';
import { formatTokenValue, swatchStyle } from '@/lib/services/tokenDisplay';

interface TokensTablePanelsProps {
  locale: SupportedLocale;
  activeCategory: TokenCategory;
  copiedText: string | null;
  onCopy: (text: string) => void;
  filteredColors: ColorToken[];
  filteredTypography: TypographyToken[];
  filteredRadius: RadiusToken[];
  filteredSpacing: SpacingToken[];
  filteredShadow: ShadowToken[];
  filteredLayout: LayoutToken[];
}

function CopyTextButton({
  text,
  label,
  copiedText,
  title,
  onCopy,
  className = '',
}: {
  text: string;
  label?: string;
  copiedText: string | null;
  title: string;
  onCopy: (v: string) => void;
  className?: string;
}) {
  const isCopied = copiedText === text;
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={() => onCopy(text)}
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 font-mono text-[11px] h-auto ${className}`}
      title={title}
      aria-label={`${title}: ${text}`}
    >
      {isCopied ? (
        <Check className="w-3 h-3 text-(--atom-color-success)" />
      ) : (
        <Copy className="w-3 h-3 text-(--text-muted) group-hover:text-(--text-primary)" />
      )}
      <span>{label ?? text}</span>
    </Button>
  );
}

function CopyVarButton(props: {
  variable: string;
  copiedText: string | null;
  title: string;
  onCopy: (v: string) => void;
}) {
  return <CopyTextButton {...props} text={`var(${props.variable})`} />;
}

function EmptyState({ text }: { text: string }) {
  return <div className="text-center py-12 text-xs text-(--text-muted)">{text}</div>;
}

export function TokensTablePanels({
  locale,
  activeCategory,
  copiedText,
  onCopy,
  filteredColors,
  filteredTypography,
  filteredRadius,
  filteredSpacing,
  filteredShadow,
  filteredLayout,
}: TokensTablePanelsProps) {
  const copy = (key: Parameters<typeof getTokensCopy>[1]) => getTokensCopy(locale, key);
  const copyTitle = copy('clickToCopy');

  if (activeCategory === 'color') {
    if (filteredColors.length === 0) return <EmptyState text={copy('emptyColor')} />;
    return (
      <Table>
        <TableHeader>
          <TableRow className="border-b border-(--border-subtle) text-(--text-muted) font-mono text-[11px]">
            <TableHead className="py-2.5 px-3 font-medium w-12">{copy('colPreview')}</TableHead>
            <TableHead className="py-2.5 px-3 font-medium">{copy('colTokenName')}</TableHead>
            <TableHead className="py-2.5 px-3 font-medium">{copy('colCssVarCopy')}</TableHead>
            <TableHead className="py-2.5 px-3 font-medium">{copy('colRawValue')}</TableHead>
            <TableHead className="py-2.5 px-3 font-medium hidden md:table-cell">{copy('colUsageDesc')}</TableHead>
            <TableHead className="py-2.5 px-3 font-medium">{copy('colTier')}</TableHead>
            <TableHead className="py-2.5 px-3 font-medium text-right">{copy('colCategory')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filteredColors.map((token) => (
            <TableRow key={token.variable} className="hover:bg-(--bg-secondary)/60 transition-colors group">
              <TableCell className="py-2.5 px-3">
                <Button
                  variant="ghost"
                  size="sm"
                  isIconOnly
                  onClick={() => onCopy(formatTokenValue(token.value))}
                  className="p-0 h-auto shrink-0"
                  title={`${copy('copyValue')}: ${formatTokenValue(token.value)}`}
                  aria-label={`${copy('copyValue')}: ${token.name} ${formatTokenValue(token.value)}`}
                >
                  <span
                    className="block w-6 h-6 rounded border border-(--border-strong)"
                    style={swatchStyle(token.value)}
                  />
                </Button>
              </TableCell>
              <TableCell className="py-2.5 px-3 font-semibold text-(--text-primary)">
                {token.name}
                {token.reference && (
                  <span className="block font-mono text-[11px] font-normal text-(--text-muted)">
                    {token.reference}
                  </span>
                )}
              </TableCell>
              <TableCell className="py-2.5 px-3">
                <CopyVarButton variable={token.variable} copiedText={copiedText} title={copyTitle} onCopy={onCopy} />
              </TableCell>
              <TableCell className="py-2.5 px-3">
                <CopyTextButton
                  text={formatTokenValue(token.value)}
                  copiedText={copiedText}
                  title={copy('copyValue')}
                  onCopy={onCopy}
                />
              </TableCell>
              <TableCell className="py-2.5 px-3 text-(--text-secondary) hidden md:table-cell max-w-sm">
                {token.description}
              </TableCell>
              <TableCell className="py-2.5 px-3">
                <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-(--bg-secondary) text-(--text-muted) border border-(--border-subtle) whitespace-nowrap">
                  {token.tier === 'palette' ? copy('tierPalette') : copy('tierSemantic')}
                </span>
              </TableCell>
              <TableCell className="py-2.5 px-3 text-right">
                <span className="text-[11px] uppercase font-mono px-1.5 py-0.5 rounded bg-(--bg-secondary) text-(--text-muted) border border-(--border-subtle)">
                  {token.family ?? token.category}
                </span>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    );
  }

  if (activeCategory === 'typography') {
    if (filteredTypography.length === 0) return <EmptyState text={copy('emptyTypography')} />;
    return (
      <Table>
        <TableHeader>
          <TableRow className="border-b border-(--border-subtle) text-(--text-muted) font-mono text-[11px]">
            <TableHead className="py-2.5 px-3 font-medium">{copy('colTokenName')}</TableHead>
            <TableHead className="py-2.5 px-3 font-medium">{copy('colSpecSizeWeight')}</TableHead>
            <TableHead className="py-2.5 px-3 font-medium">{copy('colCssVar')}</TableHead>
            <TableHead className="py-2.5 px-3 font-medium">{copy('colLiveTextPreview')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filteredTypography.map((token) => (
            <TableRow key={token.variable} className="hover:bg-(--bg-secondary)/60 transition-colors group">
              <TableCell className="py-3 px-3 font-semibold text-(--text-primary)">{token.name}</TableCell>
              <TableCell className="py-3 px-3 font-mono text-[11px] text-(--text-muted)">
                {token.fontSize} · {token.weight} · LH {token.lineHeight}
              </TableCell>
              <TableCell className="py-3 px-3">
                <CopyVarButton variable={token.variable} copiedText={copiedText} title={copyTitle} onCopy={onCopy} />
              </TableCell>
              <TableCell
                className="py-3 px-3 text-(--text-primary) font-sans tracking-tight"
                style={{
                  fontSize: token.fontSize.split(' ')[0],
                  fontWeight: parseInt(token.weight, 10) || undefined,
                  lineHeight: token.lineHeight,
                }}
              >
                {token.sample}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    );
  }

  if (activeCategory === 'radius') {
    if (filteredRadius.length === 0) return <EmptyState text={copy('emptyRadius')} />;
    return (
      <Table>
        <TableHeader>
          <TableRow className="border-b border-(--border-subtle) text-(--text-muted) font-mono text-[11px]">
            <TableHead className="py-2.5 px-3 font-medium w-16">{copy('colPreview')}</TableHead>
            <TableHead className="py-2.5 px-3 font-medium">{copy('colTokenName')}</TableHead>
            <TableHead className="py-2.5 px-3 font-medium">{copy('colValue')}</TableHead>
            <TableHead className="py-2.5 px-3 font-medium">{copy('colCssVar')}</TableHead>
            <TableHead className="py-2.5 px-3 font-medium hidden sm:table-cell">{copy('colRecommendedUse')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filteredRadius.map((token) => (
            <TableRow key={token.variable} className="hover:bg-(--bg-secondary)/60 transition-colors group">
              <TableCell className="py-2.5 px-3">
                <div
                  className="w-9 h-6 bg-(--accent-primary)/15 border border-(--accent-primary)/30 flex items-center justify-center text-[11px] font-mono text-(--accent-primary)"
                  style={{ borderRadius: token.value }}
                >
                  {token.value}
                </div>
              </TableCell>
              <TableCell className="py-2.5 px-3 font-semibold text-(--text-primary)">{token.name}</TableCell>
              <TableCell className="py-2.5 px-3 font-mono text-[11px] font-bold text-(--accent-primary)">
                {token.value}
              </TableCell>
              <TableCell className="py-2.5 px-3">
                <CopyVarButton variable={token.variable} copiedText={copiedText} title={copyTitle} onCopy={onCopy} />
              </TableCell>
              <TableCell className="py-2.5 px-3 text-(--text-secondary) hidden sm:table-cell">
                {token.description}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    );
  }

  if (activeCategory === 'spacing') {
    if (filteredSpacing.length === 0) return <EmptyState text={copy('emptySpacing')} />;
    return (
      <Table>
        <TableHeader>
          <TableRow className="border-b border-(--border-subtle) text-(--text-muted) font-mono text-[11px]">
            <TableHead className="py-2.5 px-3 font-medium w-48">{copy('colWidthPreview')}</TableHead>
            <TableHead className="py-2.5 px-3 font-medium">{copy('colTokenName')}</TableHead>
            <TableHead className="py-2.5 px-3 font-medium">{copy('colValue')}</TableHead>
            <TableHead className="py-2.5 px-3 font-medium">{copy('colCssVar')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filteredSpacing.map((token) => (
            <TableRow key={token.variable} className="hover:bg-(--bg-secondary)/60 transition-colors group">
              <TableCell className="py-2.5 px-3">
                <div className="h-3.5 bg-(--atom-color-success)/15 border border-(--atom-color-success)/30 rounded flex items-center">
                  <div
                    className="h-full bg-(--atom-color-success) rounded-xs"
                    style={{ width: `${Math.max(2, Math.min((token.px / 64) * 160, 160))}px` }}
                  />
                </div>
              </TableCell>
              <TableCell className="py-2.5 px-3 font-semibold text-(--text-primary)">{token.name}</TableCell>
              <TableCell className="py-2.5 px-3 font-mono text-[11px] font-bold text-(--atom-color-success)">
                {token.value} ({token.px}px)
              </TableCell>
              <TableCell className="py-2.5 px-3">
                <CopyVarButton variable={token.variable} copiedText={copiedText} title={copyTitle} onCopy={onCopy} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    );
  }

  if (activeCategory === 'shadow') {
    if (filteredShadow.length === 0) return <EmptyState text={copy('emptyShadow')} />;
    return (
      <Table>
        <TableHeader>
          <TableRow className="border-b border-(--border-subtle) text-(--text-muted) font-mono text-[11px]">
            <TableHead className="py-2.5 px-3 font-medium w-20">{copy('colPreview')}</TableHead>
            <TableHead className="py-2.5 px-3 font-medium">{copy('colTokenName')}</TableHead>
            <TableHead className="py-2.5 px-3 font-medium">{copy('colCssVar')}</TableHead>
            <TableHead className="py-2.5 px-3 font-medium">{copy('colCssRawValue')}</TableHead>
            <TableHead className="py-2.5 px-3 font-medium hidden md:table-cell">{copy('colUsageDesc')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filteredShadow.map((token) => (
            <TableRow key={token.variable} className="hover:bg-(--bg-secondary)/60 transition-colors group">
              <TableCell className="py-2.5 px-3">
                <div
                  className="w-14 py-1 px-1.5 bg-(--bg-primary) border border-(--border-subtle) rounded text-[11px] text-center text-(--text-primary)"
                  style={{ boxShadow: token.value }}
                >
                  Shadow
                </div>
              </TableCell>
              <TableCell className="py-2.5 px-3 font-semibold text-(--text-primary)">{token.name}</TableCell>
              <TableCell className="py-2.5 px-3">
                <CopyVarButton variable={token.variable} copiedText={copiedText} title={copyTitle} onCopy={onCopy} />
              </TableCell>
              <TableCell className="py-2.5 px-3 max-w-xs">
                <CopyTextButton
                  text={token.value}
                  copiedText={copiedText}
                  title={copy('copyValue')}
                  onCopy={onCopy}
                  className="max-w-full [&>span:last-child]:truncate"
                />
              </TableCell>
              <TableCell className="py-2.5 px-3 text-(--text-secondary) hidden md:table-cell">
                {token.description}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    );
  }

  if (filteredLayout.length === 0) return <EmptyState text={copy('emptyLayout')} />;
  return (
    <Table>
      <TableHeader>
        <TableRow className="border-b border-(--border-subtle) text-(--text-muted) font-mono text-[11px]">
          <TableHead className="py-2.5 px-3 font-medium w-28">{copy('colPreview')}</TableHead>
          <TableHead className="py-2.5 px-3 font-medium">{copy('colTokenName')}</TableHead>
          <TableHead className="py-2.5 px-3 font-medium">{copy('colCssVarCopy')}</TableHead>
          <TableHead className="py-2.5 px-3 font-medium">{copy('colRawSpec')}</TableHead>
          <TableHead className="py-2.5 px-3 font-medium hidden md:table-cell">{copy('colUsageDesc')}</TableHead>
          <TableHead className="py-2.5 px-3 font-medium text-right">{copy('colCategory')}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {filteredLayout.map((token) => (
          <TableRow key={token.variable} className="hover:bg-(--bg-secondary)/60 transition-colors group">
            <TableCell className="py-2.5 px-3">
              <div className="h-4 rounded bg-(--bg-secondary) border border-(--border-subtle) flex items-center justify-center font-mono text-[11px] text-(--text-muted) px-1 overflow-hidden">
                {token.value}
              </div>
            </TableCell>
            <TableCell className="py-2.5 px-3 font-semibold text-(--text-primary)">{token.name}</TableCell>
            <TableCell className="py-2.5 px-3">
              <CopyVarButton variable={token.variable} copiedText={copiedText} title={copyTitle} onCopy={onCopy} />
            </TableCell>
            <TableCell className="py-2.5 px-3 font-mono text-[11px] text-(--text-muted)">
              {token.value}
            </TableCell>
            <TableCell className="py-2.5 px-3 text-(--text-secondary) hidden md:table-cell max-w-sm">
              {token.description}
            </TableCell>
            <TableCell className="py-2.5 px-3 text-right">
              <span className="text-[11px] uppercase font-mono px-1.5 py-0.5 rounded bg-(--bg-secondary) text-(--text-muted) border border-(--border-subtle)">
                {token.type}
              </span>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
