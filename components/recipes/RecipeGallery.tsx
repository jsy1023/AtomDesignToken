'use client';

// Public /recipes gallery + plan playground. Recipe data (plan, generated
// code, commands) is built on the server from atom.manifest.json; the
// playground validates edited plan JSON in the browser against a
// lightweight server-derived manifest (never the full file) and only
// generates code from a valid plan — the same rule the MCP
// generate_code_from_plan tool enforces. Code is available as
// React | HTML | Vue in both the recipe code tab and the playground, and
// a valid edit re-renders the live PlanPreview immediately.

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, RotateCcw, Search, Wrench } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import type { AtomManifest } from '@/lib/services/atomManifest';
import { fixCompositionPlan } from '@/lib/services/planFix';
import {
  runPlanPlayground,
  type PlanCodeFormat,
  type RecipeGalleryEntry,
} from '@/lib/services/recipeGallery';
import { PlanPreview } from './PlanPreview';
import {
  Badge,
  Button,
  Input,
  Nav,
  NavItem,
  NavLink,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
} from '@/components/ui';

const CODE_FORMATS: { id: PlanCodeFormat; label: string }[] = [
  { id: 'react', label: 'React' },
  { id: 'html', label: 'HTML' },
  { id: 'vue', label: 'Vue' },
];

function CodeBlock({ code, testId }: { code: string; testId?: string }) {
  return (
    <pre
      data-testid={testId}
      className="overflow-x-auto border border-(--border-subtle) rounded-(--radius) bg-(--bg-secondary) p-4 font-mono text-xs leading-relaxed text-(--text-primary)"
    >
      {code}
    </pre>
  );
}

function FormatSwitcher({
  value,
  onChange,
  label,
  testId,
}: {
  value: PlanCodeFormat;
  onChange: (format: PlanCodeFormat) => void;
  label: string;
  testId: string;
}) {
  return (
    <div data-testid={testId}>
      <Nav variant="pills" size="sm" aria-label={label}>
        {CODE_FORMATS.map((format) => (
          <NavItem key={format.id}>
            <NavLink
              asButton
              active={value === format.id}
              data-format={format.id}
              aria-pressed={value === format.id}
              onClick={() => onChange(format.id)}
            >
              {format.label}
            </NavLink>
          </NavItem>
        ))}
      </Nav>
    </div>
  );
}

export function RecipeGallery({
  entries,
  playgroundManifest,
}: {
  entries: RecipeGalleryEntry[];
  /** Lightweight manifest built on the server for playground validation. */
  playgroundManifest: AtomManifest;
}) {
  const { t } = useI18n();
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState(entries[0]?.recipe.id ?? '');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [planText, setPlanText] = useState(entries[0]?.planJson ?? '');
  const [fixNote, setFixNote] = useState<string | null>(null);
  const [codeFormat, setCodeFormat] = useState<PlanCodeFormat>('react');
  const [playgroundFormat, setPlaygroundFormat] = useState<PlanCodeFormat>('react');
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Header Cmd+K links here as /recipes?q=<id>; filter and select it.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('q');
    if (!q) return;
    setQuery(q);
    const match = entries.find((entry) => entry.recipe.id === q);
    if (match) {
      setSelectedId(match.recipe.id);
      setPlanText(match.planJson);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter((entry) => {
      const { recipe } = entry;
      return (
        recipe.id.includes(q) ||
        recipe.templateId.includes(q) ||
        recipe.aliases.some((alias) => alias.toLowerCase().includes(q)) ||
        t(`recipes.items.${recipe.id}.title`).toLowerCase().includes(q) ||
        entry.components.some((id) => id.includes(q))
      );
    });
  }, [entries, query, t]);

  const selected = entries.find((entry) => entry.recipe.id === selectedId) ?? entries[0];
  const playground = useMemo(
    () => runPlanPlayground(planText, playgroundManifest, playgroundFormat),
    [planText, playgroundManifest, playgroundFormat],
  );

  const selectRecipe = (entry: RecipeGalleryEntry) => {
    setSelectedId(entry.recipe.id);
    setPlanText(entry.planJson);
    setFixNote(null);
  };

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      return;
    }
    setCopiedKey(key);
    if (copyTimer.current) clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopiedKey(null), 1600);
  };

  const applyFix = () => {
    let parsed: unknown;
    try {
      parsed = JSON.parse(planText);
    } catch {
      return;
    }
    const result = fixCompositionPlan(parsed, playgroundManifest, { trustedDerivedManifest: true });
    if (result.fixes.length === 0) {
      setFixNote(t('recipes.playground.noFix'));
      return;
    }
    setPlanText(JSON.stringify(result.fixed, null, 2));
    setFixNote(
      t('recipes.playground.fixApplied').replace('{count}', String(result.fixes.length)),
    );
  };

  if (!selected) return null;
  const selectedTitle = t(`recipes.items.${selected.recipe.id}.title`);

  return (
    <section id="recipe-gallery" data-testid="recipe-gallery" className="w-full min-w-0">
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-(--text-primary) mb-2">
          {t('recipes.title')}
        </h1>
        <p className="text-sm text-(--text-secondary) max-w-2xl leading-relaxed">
          {t('recipes.description').replace('{count}', String(entries.length))}
        </p>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-y border-(--border-subtle) py-3 mb-6">
        <p className="text-xs text-(--text-secondary)" role="status">
          {t('recipes.showing').replace('{count}', String(visible.length))}
        </p>
        <div className="shrink-0">
          <Input
            data-testid="recipe-gallery-search"
            type="text"
            leftIcon={<Search className="w-3.5 h-3.5 text-(--text-secondary)" />}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('recipes.searchPlaceholder')}
            aria-label={t('recipes.searchPlaceholder')}
            className="w-full sm:w-64 text-xs py-1.5 h-auto"
          />
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="py-16 text-center rounded-(--radius) border border-dashed border-(--border-subtle)">
          <p className="text-sm font-semibold text-(--text-primary)">{t('recipes.emptyTitle')}</p>
          <p className="text-xs text-(--text-secondary) mt-1">{t('recipes.emptyDescription')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 mb-8">
          {visible.map((entry) => {
            const { recipe } = entry;
            const title = t(`recipes.items.${recipe.id}.title`);
            const isSelected = recipe.id === selected.recipe.id;
            return (
              <article
                key={recipe.id}
                data-recipe-card={recipe.id}
                className="flex flex-col min-w-0 border border-(--border-subtle) rounded-(--radius) bg-(--bg-primary) overflow-hidden"
              >
                <header className="px-4 py-3 border-b border-(--border-subtle)">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-(--text-primary) truncate">{title}</p>
                    <Badge className="shrink-0 whitespace-nowrap">
                      {t('recipes.nodesLabel').replace('{count}', String(entry.nodeCount))}
                    </Badge>
                  </div>
                  <p className="font-mono text-xs text-(--text-secondary) truncate mt-0.5">
                    {recipe.id} · templates/{recipe.templateId}.template.json
                  </p>
                </header>
                <div className="px-4 py-3 flex flex-col gap-2">
                  <p className="text-xs text-(--text-secondary) leading-relaxed">
                    {t(`recipes.items.${recipe.id}.goal`)}
                  </p>
                  <p className="text-xs text-(--text-secondary) leading-relaxed">
                    {t(`recipes.items.${recipe.id}.when`)}
                  </p>
                  <p className="text-xs text-(--text-secondary)">
                    <span className="font-semibold text-(--text-primary)">
                      {t('recipes.componentsLabel')}
                    </span>{' '}
                    <span className="font-mono">{entry.components.join(', ')}</span>
                  </p>
                </div>
                <footer className="flex flex-col gap-2 px-4 py-3 mt-auto border-t border-(--border-subtle)">
                  <code className="font-mono text-xs text-(--text-secondary) break-all">
                    npx atomsystem recipe {recipe.id} --apply
                  </code>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant={isSelected ? 'secondary' : 'primary'}
                      componentType={isSelected ? 'outline' : undefined}
                      size="sm"
                      onClick={() => selectRecipe(entry)}
                      aria-pressed={isSelected}
                    >
                      {isSelected ? t('recipes.viewing') : t('recipes.view')}
                    </Button>
                    <Button
                      variant="secondary"
                      componentType="outline"
                      size="sm"
                      onClick={() =>
                        copyText(`apply-${recipe.id}`, `npx atomsystem recipe ${recipe.id} --apply`)
                      }
                      aria-label={t('recipes.copyLabel').replace('{name}', title)}
                      className="flex items-center gap-1.5"
                    >
                      {copiedKey === `apply-${recipe.id}` ? (
                        <Check className="w-3.5 h-3.5 text-(--atom-color-success)" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      {copiedKey === `apply-${recipe.id}` ? t('recipes.copied') : t('recipes.copy')}
                    </Button>
                  </div>
                </footer>
              </article>
            );
          })}
        </div>
      )}

      <div className="border border-(--border-subtle) rounded-(--radius) bg-(--bg-primary) p-4 sm:p-6 mb-8">
        <h2 className="text-lg font-bold text-(--text-primary) mb-1">{selectedTitle}</h2>
        <p className="text-xs text-(--text-secondary) mb-4">
          {t(`recipes.items.${selected.recipe.id}.goal`)}
        </p>
        <Tabs defaultValue="preview" key={selected.recipe.id}>
          <TabsList aria-label={selectedTitle}>
            <TabsTrigger value="preview">{t('recipes.tabs.preview')}</TabsTrigger>
            <TabsTrigger value="plan">plan.json</TabsTrigger>
            <TabsTrigger value="code">{t('recipes.tabs.code')}</TabsTrigger>
            <TabsTrigger value="run">{t('recipes.tabs.run')}</TabsTrigger>
          </TabsList>
          <TabsContent value="preview" className="pt-4">
            <div data-testid="recipe-preview">
              <PlanPreview root={selected.plan.root} />
            </div>
          </TabsContent>
          <TabsContent value="plan" className="pt-4">
            <CodeBlock code={selected.planJson} testId="recipe-plan-json" />
          </TabsContent>
          <TabsContent value="code" className="pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <FormatSwitcher
                value={codeFormat}
                onChange={setCodeFormat}
                label={t('recipes.formatLabel')}
                testId="recipe-code-format"
              />
              <Button
                variant="secondary"
                componentType="outline"
                size="sm"
                data-testid="recipe-code-copy"
                onClick={() => copyText('recipe-code', selected.codes[codeFormat])}
                aria-label={t('recipes.copyCodeLabel')}
                className="flex items-center gap-1.5"
              >
                {copiedKey === 'recipe-code' ? (
                  <Check className="w-3.5 h-3.5 text-(--atom-color-success)" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copiedKey === 'recipe-code' ? t('recipes.copied') : t('recipes.copy')}
              </Button>
            </div>
            <CodeBlock code={selected.codes[codeFormat]} testId="recipe-generated-code" />
          </TabsContent>
          <TabsContent value="run" className="pt-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div>
                <h3 className="text-sm font-semibold text-(--text-primary) mb-2">
                  {t('recipes.cliTitle')}
                </h3>
                <CodeBlock code={selected.cliCommands.join('\n')} />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-(--text-primary) mb-2">
                  {t('recipes.mcpTitle')}
                </h3>
                <CodeBlock
                  code={['npx atomsystem init --mcp', ...selected.mcpTools].join('\n')}
                />
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      <div className="border border-(--border-subtle) rounded-(--radius) bg-(--bg-primary) p-4 sm:p-6">
        <h2 className="text-lg font-bold text-(--text-primary) mb-1">
          {t('recipes.playground.title')}
        </h2>
        <p className="text-sm text-(--text-secondary) max-w-2xl leading-relaxed mb-4">
          {t('recipes.playground.description')}
        </p>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="flex flex-col gap-3 min-w-0">
            <Textarea
              data-testid="plan-playground-input"
              label={t('recipes.playground.planLabel')}
              value={planText}
              onChange={(e) => {
                setPlanText(e.target.value);
                setFixNote(null);
              }}
              rows={18}
              spellCheck={false}
              className="font-mono text-xs"
            />
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                componentType="outline"
                size="sm"
                onClick={applyFix}
                disabled={Boolean(playground.parseError) || playground.ok}
                className="flex items-center gap-1.5"
              >
                <Wrench className="w-3.5 h-3.5" />
                {t('recipes.playground.fix')}
              </Button>
              <Button
                variant="secondary"
                componentType="ghost"
                size="sm"
                onClick={() => selectRecipe(selected)}
                className="flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {t('recipes.playground.reset')}
              </Button>
              {fixNote ? (
                <span className="text-xs text-(--text-secondary)" role="status">
                  {fixNote}
                </span>
              ) : null}
            </div>
          </div>
          <div className="flex flex-col gap-3 min-w-0" aria-live="polite">
            {playground.ok ? (
              <p data-testid="plan-playground-valid" role="status">
                <Badge variant="success">
                  {t('recipes.playground.valid').replace(
                    '{count}',
                    String(playground.nodeCount),
                  )}
                </Badge>
              </p>
            ) : (
              <div data-testid="plan-playground-errors" role="alert">
                <Badge variant="destructive">{t('recipes.playground.invalid')}</Badge>
                <ul className="mt-2 flex flex-col gap-1 text-xs text-(--text-secondary)">
                  {playground.parseError ? <li className="font-mono">{playground.parseError}</li> : null}
                  {playground.errors.map((error, index) => (
                    <li key={index}>
                      <span className="font-mono">{error.path}</span> — {error.message}
                      {error.suggestion ? <> ({error.suggestion})</> : null}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {playground.ok && playground.plan ? (
              <>
                <h3 className="text-sm font-semibold text-(--text-primary)">
                  {t('recipes.playground.previewTitle')}
                </h3>
                <div data-testid="plan-playground-preview">
                  <PlanPreview root={playground.plan.root} />
                </div>
              </>
            ) : null}
            {playground.code ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-(--text-primary)">
                    {t('recipes.playground.generatedCode')}
                  </h3>
                  <div className="flex flex-wrap items-center gap-2">
                    <FormatSwitcher
                      value={playgroundFormat}
                      onChange={setPlaygroundFormat}
                      label={t('recipes.formatLabel')}
                      testId="plan-playground-format"
                    />
                    <Button
                      variant="secondary"
                      componentType="outline"
                      size="sm"
                      data-testid="plan-playground-copy"
                      onClick={() => copyText('playground-code', playground.code ?? '')}
                      aria-label={t('recipes.copyCodeLabel')}
                      className="flex items-center gap-1.5"
                    >
                      {copiedKey === 'playground-code' ? (
                        <Check className="w-3.5 h-3.5 text-(--atom-color-success)" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      {copiedKey === 'playground-code' ? t('recipes.copied') : t('recipes.copy')}
                    </Button>
                  </div>
                </div>
                <CodeBlock code={playground.code} testId="plan-playground-code" />
              </>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
