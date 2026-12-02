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

interface TokensTablePanelsProps {
  locale: SupportedLocale;
  activeCategory: TokenCategory;
  copiedVar: string | null;
  onCopy: (variable: string) => void;
  filteredColors: ColorToken[];
  filteredTypography: TypographyToken[];
  filteredRadius: RadiusToken[];
  filteredSpacing: SpacingToken[];
  filteredShadow: ShadowToken[];
  filteredLayout: LayoutToken[];
}

function CopyVarButton({
  variable,
  copiedVar,
  title,
  onCopy,
}: {
  variable: string;
  copiedVar: string | null;
  title: string;
  onCopy: (v: string) => void;
}) {
  const cssVar = `var(${variable})`;
  const isCopied = copiedVar === cssVar;

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={() => onCopy(cssVar)}
      className="inline-flex items-center gap-1.5 px-2 py-0.5 font-mono text-[11px] h-auto"
      title={title}
    >
      {isCopied ? (
        <Check className="w-3 h-3 text-(--atom-color-success)" />
      ) : (
        <Copy className="w-3 h-3 text-(--text-muted) group-hover:text-(--text-primary)" />
      )}
      <span>{cssVar}</span>
    </Button>
  );
}

function EmptyState({ text }: { text: string }) {
  return <div className="text-center py-12 text-xs text-(--text-muted)">{text}</div>;
}

export function TokensTablePanels({
  locale,
  activeCategory,
  copiedVar,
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
            <TableHead className="py-2.5 px-3 font-medium text-right">{copy('colCategory')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filteredColors.map((token) => (
            <TableRow key={token.variable} className="hover:bg-(--bg-secondary)/60 transition-colors group">
              <TableCell className="py-2.5 px-3">
                <div
                  className="w-6 h-6 rounded border border-black/10 dark:border-white/10 shrink-0"
                  style={{ backgroundColor: token.value }}
                />
              </TableCell>
              <TableCell className="py-2.5 px-3 font-semibold text-(--text-primary)">{token.name}</TableCell>
              <TableCell className="py-2.5 px-3">
                <CopyVarButton variable={token.variable} copiedVar={copiedVar} title={copyTitle} onCopy={onCopy} />
              </TableCell>
              <TableCell className="py-2.5 px-3 font-mono text-[11px] text-(--text-muted) uppercase">
                {token.value}
              </TableCell>
              <TableCell className="py-2.5 px-3 text-(--text-secondary) hidden md:table-cell max-w-sm">
                {token.description}
              </TableCell>
              <TableCell className="py-2.5 px-3 text-right">
                <span className="text-[11px] uppercase font-mono px-1.5 py-0.5 rounded bg-(--bg-secondary) text-(--text-muted) border border-(--border-subtle)">
                  {token.category}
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
                {token.fontSize} · {token.weight}
              </TableCell>
              <TableCell className="py-3 px-3">
                <CopyVarButton variable={token.variable} copiedVar={copiedVar} title={copyTitle} onCopy={onCopy} />
              </TableCell>
              <TableCell
                className="py-3 px-3 text-(--text-primary) font-sans tracking-tight"
                style={{ fontSize: token.fontSize.split(' ')[0] }}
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
                <CopyVarButton variable={token.variable} copiedVar={copiedVar} title={copyTitle} onCopy={onCopy} />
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
                    style={{ width: `${Math.min(token.px * 2.5, 160)}px` }}
                  />
                </div>
              </TableCell>
              <TableCell className="py-2.5 px-3 font-semibold text-(--text-primary)">{token.name}</TableCell>
              <TableCell className="py-2.5 px-3 font-mono text-[11px] font-bold text-(--atom-color-success)">
                {token.value} ({token.px}px)
              </TableCell>
              <TableCell className="py-2.5 px-3">
                <CopyVarButton variable={token.variable} copiedVar={copiedVar} title={copyTitle} onCopy={onCopy} />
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
                <CopyVarButton variable={token.variable} copiedVar={copiedVar} title={copyTitle} onCopy={onCopy} />
              </TableCell>
              <TableCell className="py-2.5 px-3 font-mono text-[11px] text-(--text-muted) max-w-xs truncate">
                {token.value}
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
              <CopyVarButton variable={token.variable} copiedVar={copiedVar} title={copyTitle} onCopy={onCopy} />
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
