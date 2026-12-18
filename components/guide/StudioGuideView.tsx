'use client';

import React, { useState } from 'react';
import { Link } from '@/i18n/routing';
import { useLocale } from 'next-intl';
import {
  Terminal,
  Copy,
  Check,
  Sliders,
  Palette,
  Layers,
  Code2,
  ArrowRight,
  Cpu,
  FolderSync,
  Paintbrush,
  RefreshCw,
} from 'lucide-react';
import { CodeHighlight } from '@/components/common/CodeHighlight';
import {
  Badge,
  Button,
  Card,
  Checkbox,
  TabsList,
  TabsTrigger,
  TabsContent,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui';
import { getStudioGuideCopy, mcpConfigSnippetText } from '@/lib/data/studioGuideCopy';

export function StudioGuideView() {
  const locale = useLocale();
  const copy = getStudioGuideCopy(locale);

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeWorkspace, setActiveWorkspace] = useState<'components' | 'themes' | 'palette' | 'brand' | 'export'>('components');

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-14">
      {/* Hero Section */}
      <section className="space-y-5 border-b border-(--border-subtle) pb-10">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="primary">{copy.badgeCli}</Badge>
          <Badge variant="neutral">{copy.badgeSsot}</Badge>
        </div>

        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-(--text-primary)">
          {copy.title}
        </h1>

        <p className="text-sm sm:text-base text-(--text-secondary) max-w-3xl leading-relaxed">
          {copy.subtitleBeforeTokens}
          <code className="px-1.5 py-0.5 rounded-(--radius-sm) bg-(--bg-secondary) border border-(--border-subtle) font-mono text-xs text-(--text-primary)">
            tokens/tokens.json
          </code>
          {copy.subtitleBetween}
          <code className="px-1.5 py-0.5 rounded-(--radius-sm) bg-(--bg-secondary) border border-(--border-subtle) font-mono text-xs text-(--text-primary)">
            components/ui/
          </code>
          {copy.subtitleBeforeCss}
          <code className="px-1.5 py-0.5 rounded-(--radius-sm) bg-(--bg-secondary) border border-(--border-subtle) font-mono text-xs text-(--text-primary)">
            css/atom-ui.css
          </code>
          {copy.subtitleAfterCss}
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <div className="flex items-center gap-2 px-3.5 py-2 rounded-(--radius) bg-(--bg-secondary) border border-(--border-subtle) font-mono text-xs sm:text-sm text-(--text-primary)">
            <Terminal className="w-4 h-4 text-(--accent-primary)" />
            <span>npx atomsystem studio</span>
            <Button
              variant="ghost"
              size="sm"
              isIconOnly
              onClick={() => handleCopy('npx atomsystem studio', 'hero-cmd')}
              title={copy.copyCmdTitle}
            >
              {copiedId === 'hero-cmd' ? (
                <Check className="w-3.5 h-3.5 text-(--atom-color-success)" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </Button>
          </div>

          <Link href="/components/button">
            <Button variant="secondary" size="sm">
              <span>{copy.viewComponentsBtn}</span>
              <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Step 1: How to Run */}
      <section className="space-y-5">
        <div className="space-y-1.5">
          <div className="text-xs font-mono font-semibold uppercase tracking-wider text-(--accent-primary)">
            {copy.step1Label}
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-(--text-primary)">
            {copy.step1Title}
          </h2>
          <p className="text-xs sm:text-sm text-(--text-secondary)">
            {copy.step1Desc}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {copy.runCommands.map((item) => (
            <Card key={item.id} className="p-5 space-y-3 bg-(--bg-primary) border border-(--border-subtle)">
              <div className="text-xs font-semibold text-(--accent-primary)">{item.label}</div>
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-(--radius-sm) bg-(--bg-secondary) border border-(--border-subtle) font-mono text-xs text-(--text-primary)">
                <span className="truncate">{item.command}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  isIconOnly
                  onClick={() => handleCopy(item.command, item.id)}
                  title={copy.copyLabel}
                >
                  {copiedId === item.id ? (
                    <Check className="w-3.5 h-3.5 text-(--atom-color-success)" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </Button>
              </div>
              <p className="text-xs text-(--text-secondary) leading-relaxed">{item.description}</p>
            </Card>
          ))}
        </div>

        <Card className="overflow-hidden border border-(--border-subtle) bg-(--bg-primary)">
          <div className="px-4 py-2.5 bg-(--bg-secondary)/60 border-b border-(--border-subtle) flex items-center justify-between text-xs font-mono text-(--text-secondary)">
            <span>{copy.terminalExampleTitle}</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleCopy(copy.fullWorkflowSnippet, 'full-workflow')}
              className="h-auto py-1 px-2 text-xs"
            >
              {copiedId === 'full-workflow' ? (
                <Check className="w-3.5 h-3.5 mr-1 text-(--atom-color-success)" />
              ) : (
                <Copy className="w-3.5 h-3.5 mr-1" />
              )}
              <span>{copiedId === 'full-workflow' ? copy.copiedLabel : copy.copyLabel}</span>
            </Button>
          </div>
          <CodeHighlight code={copy.fullWorkflowSnippet} language="bash" className="p-4 text-xs font-mono" />
        </Card>
      </section>

      {/* Step 2: Workspace Guide */}
      <section className="space-y-5">
        <div className="space-y-1.5">
          <div className="text-xs font-mono font-semibold uppercase tracking-wider text-(--accent-primary)">
            {copy.step2Label}
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-(--text-primary)">
            {copy.step2Title}
          </h2>
          <p className="text-xs sm:text-sm text-(--text-secondary)">
            {copy.step2DescBefore}
            <code className="font-mono text-xs">http://localhost:4000</code>
            {copy.step2DescAfter}
          </p>
        </div>

        <div className="w-full space-y-4">
          <TabsList className="flex flex-wrap gap-1">
            <TabsTrigger active={activeWorkspace === 'components'} onClick={() => setActiveWorkspace('components')}>
              {copy.tabLabels.components}
            </TabsTrigger>
            <TabsTrigger active={activeWorkspace === 'themes'} onClick={() => setActiveWorkspace('themes')}>
              {copy.tabLabels.themes}
            </TabsTrigger>
            <TabsTrigger active={activeWorkspace === 'palette'} onClick={() => setActiveWorkspace('palette')}>
              {copy.tabLabels.palette}
            </TabsTrigger>
            <TabsTrigger active={activeWorkspace === 'brand'} onClick={() => setActiveWorkspace('brand')}>
              {copy.tabLabels.brand}
            </TabsTrigger>
            <TabsTrigger active={activeWorkspace === 'export'} onClick={() => setActiveWorkspace('export')}>
              {copy.tabLabels.export}
            </TabsTrigger>
          </TabsList>

          <TabsContent active={activeWorkspace === 'components'} className="p-6 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-(--text-primary)">
              <Cpu className="w-4 h-4 text-(--accent-primary)" />
              <span>{copy.workspaces.components.title}</span>
            </div>
            <p className="text-xs sm:text-sm text-(--text-secondary) leading-relaxed">
              {copy.workspaces.components.desc}
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-(--text-secondary)">
              <li>{copy.workspaces.components.bullets[0]}</li>
              <li>{copy.workspaces.components.bullets[1]}</li>
            </ul>
          </TabsContent>

          <TabsContent active={activeWorkspace === 'themes'} className="p-6 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-(--text-primary)">
              <Sliders className="w-4 h-4 text-(--accent-primary)" />
              <span>{copy.workspaces.themes.title}</span>
            </div>
            <p className="text-xs sm:text-sm text-(--text-secondary) leading-relaxed">
              {copy.workspaces.themes.desc}
            </p>
          </TabsContent>

          <TabsContent active={activeWorkspace === 'palette'} className="p-6 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-(--text-primary)">
              <Palette className="w-4 h-4 text-(--accent-primary)" />
              <span>{copy.workspaces.palette.title}</span>
            </div>
            <p className="text-xs sm:text-sm text-(--text-secondary) leading-relaxed">
              {copy.workspaces.palette.desc}
            </p>
          </TabsContent>

          <TabsContent active={activeWorkspace === 'brand'} className="p-6 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-(--text-primary)">
              <Paintbrush className="w-4 h-4 text-(--accent-primary)" />
              <span>{copy.workspaces.brand.title}</span>
            </div>
            <p className="text-xs sm:text-sm text-(--text-secondary) leading-relaxed">
              {copy.workspaces.brand.desc}
            </p>
          </TabsContent>

          <TabsContent active={activeWorkspace === 'export'} className="p-6 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-(--text-primary)">
              <Code2 className="w-4 h-4 text-(--accent-primary)" />
              <span>{copy.workspaces.export.title}</span>
            </div>
            <p className="text-xs sm:text-sm text-(--text-secondary) leading-relaxed">
              {copy.workspaces.export.desc}
            </p>
          </TabsContent>
        </div>
      </section>

      {/* Step 3: Save & Figma Sync */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Card className="p-6 space-y-3 border border-(--border-subtle) bg-(--bg-primary)">
          <div className="flex items-center gap-2 text-sm font-bold text-(--text-primary)">
            <RefreshCw className="w-4 h-4 text-(--accent-primary)" />
            <span>{copy.saveTitle}</span>
          </div>
          <p className="text-xs sm:text-sm text-(--text-secondary) leading-relaxed">
            {copy.saveDescBefore}
            {copy.saveDescMiddle}
            <code className="font-mono text-xs">tokens/tokens.json</code>
            {copy.saveDescAfter}
          </p>
        </Card>

        <Card className="p-6 space-y-3 border border-(--border-subtle) bg-(--bg-primary)">
          <div className="flex items-center gap-2 text-sm font-bold text-(--text-primary)">
            <Layers className="w-4 h-4 text-(--accent-primary)" />
            <span>{copy.figmaTitle}</span>
          </div>
          <p className="text-xs sm:text-sm text-(--text-secondary) leading-relaxed">
            {copy.figmaDescBefore}
            {copy.figmaDescMiddle}
            <code className="font-mono text-xs">localhost:4000</code>
            {copy.figmaDescAfter}
          </p>
        </Card>
      </section>

      {/* Local gateway: Figma <-> Studio <-> Code <-> MCP */}
      <section className="space-y-5" data-testid="studio-gateway">
        <div className="space-y-1.5">
          <h2 className="text-xl sm:text-2xl font-bold text-(--text-primary)">{copy.gatewayTitle}</h2>
          <p className="text-xs sm:text-sm text-(--text-secondary)">{copy.gatewayDesc}</p>
        </div>
        <div
          className="flex flex-col lg:flex-row lg:items-stretch gap-2"
          data-testid="studio-gateway-flow"
        >
          {copy.gatewayNodes.map((node, index) => (
            <React.Fragment key={node.label}>
              {index > 0 ? (
                <div
                  aria-hidden="true"
                  className="flex items-center justify-center text-(--text-secondary) shrink-0"
                >
                  <ArrowRight className="w-4 h-4 rotate-90 lg:rotate-0" />
                </div>
              ) : null}
              <Card className="flex-1 p-5 space-y-2 bg-(--bg-primary) border border-(--border-subtle)">
                <div className="font-mono text-xs text-(--text-secondary)">
                  {String(index + 1).padStart(2, '0')}
                </div>
                <div className="text-sm font-bold text-(--text-primary)">{node.label}</div>
                <p className="text-xs text-(--text-secondary) leading-relaxed">{node.desc}</p>
              </Card>
            </React.Fragment>
          ))}
        </div>
        <h3 className="text-base font-bold text-(--text-primary)">{copy.mcpTitle}</h3>
        <Card className="overflow-hidden border border-(--border-subtle) bg-(--bg-primary)">
          <div className="px-4 py-2.5 bg-(--bg-secondary)/60 border-b border-(--border-subtle) flex items-center justify-between text-xs font-mono text-(--text-secondary)">
            <span>.mcp.json</span>
            <Button
              variant="ghost"
              size="sm"
              data-testid="mcp-config-copy"
              onClick={() => handleCopy(mcpConfigSnippetText, 'mcp-config')}
              className="h-auto py-1 px-2 text-xs"
            >
              {copiedId === 'mcp-config' ? (
                <Check className="w-3.5 h-3.5 mr-1 text-(--atom-color-success)" />
              ) : (
                <Copy className="w-3.5 h-3.5 mr-1" />
              )}
              <span>{copiedId === 'mcp-config' ? copy.copiedLabel : copy.copyLabel}</span>
            </Button>
          </div>
          <div className="px-4 pt-3 text-xs sm:text-sm text-(--text-secondary)">{copy.mcpDesc}</div>
          <CodeHighlight code={mcpConfigSnippetText} language="json" className="p-4 text-xs font-mono" />
        </Card>

        <h3 className="text-base font-bold text-(--text-primary)">{copy.doctorTitle}</h3>
        <p className="text-xs sm:text-sm text-(--text-secondary)">{copy.doctorDesc}</p>
        <Card
          className="p-5 space-y-4 border border-(--border-subtle) bg-(--bg-primary)"
          data-testid="studio-doctor-checklist"
        >
          <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-(--radius-sm) bg-(--bg-secondary) border border-(--border-subtle) font-mono text-xs sm:text-sm text-(--text-primary)">
            <span>npx atomsystem doctor</span>
            <Button
              variant="ghost"
              size="sm"
              isIconOnly
              data-testid="doctor-command-copy"
              onClick={() => handleCopy('npx atomsystem doctor', 'doctor-cmd')}
              title={copy.copyLabel}
            >
              {copiedId === 'doctor-cmd' ? (
                <Check className="w-3.5 h-3.5 text-(--atom-color-success)" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </Button>
          </div>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
            {copy.doctorItems.map((item) => (
              <li key={item.id} data-doctor-check={item.id}>
                <Checkbox label={item.label} description={item.desc} />
              </li>
            ))}
          </ul>
        </Card>
      </section>

      {/* Step 4: CLI Cheatsheet */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <FolderSync className="w-4 h-4 text-(--accent-primary)" />
          <h2 className="text-lg sm:text-xl font-bold text-(--text-primary)">
            {copy.cliTableTitle}
          </h2>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{copy.cliTableCommandHeader}</TableHead>
              <TableHead>{copy.cliTablePurposeHeader}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {copy.cliCheatsheet.map((row) => (
              <TableRow key={row.command}>
                <TableCell className="font-mono text-xs text-(--text-primary)">
                  {row.command}
                </TableCell>
                <TableCell className="text-xs sm:text-sm text-(--text-secondary)">
                  {row.purpose}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </section>
    </div>
  );
}
