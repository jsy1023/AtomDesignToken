'use client';

/** Act 1 — Hero: asymmetric 45:55 spec sheet + interactive gateway console. */
import React, { useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { Badge, Button, Checkbox, Input, Switch } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { INITIAL_STUDIO_THEMES } from '@/lib/data/themeData';
import { CopyBar, XRay, type HomeStats } from './spec';

type Scenario = 'login' | 'theme' | 'audit' | 'video';

export function HeroAct({
  stats,
  xray,
  onToggleXray,
}: {
  stats: HomeStats;
  xray: boolean;
  onToggleXray: (on: boolean) => void;
}) {
  const { t } = useI18n();
  const [scenario, setScenario] = useState<Scenario>('login');
  const stripe = INITIAL_STUDIO_THEMES.find((theme) => theme.id === 'stripe');

  const prompts: { id: Scenario; label: string }[] = [
    { id: 'login', label: t('home.spec.promptLogin') },
    { id: 'theme', label: t('home.spec.promptTheme') },
    { id: 'audit', label: t('home.spec.promptAudit') },
  ];

  const toolCall: Record<Exclude<Scenario, 'video'>, string> = {
    login: 'validate_plan({ recipe: "login" }) ✓\ngenerate_code_from_plan(plan) ✓',
    theme: 'search_themes({ q: "stripe" }) ✓\napply_theme({ themeId: "stripe" }) ✓',
    audit: 'run_doctor({}) ✓\ncheck_hardcoding(src/) ✓',
  };
  const ssot: Record<Exclude<Scenario, 'video'>, string> = {
    login: 'atom.manifest.json · components: card, input, button, checkbox\ntokens.json · --atom-color-primary, --atom-space-4',
    theme: 'tokens.json · theme.activeThemeId = "stripe"\ncss/atom-ui.css · recompiled, manifest in sync',
    audit: 'tokens.json · semantic pairs checked\natom.manifest.json · drift 0',
  };

  const specBar = [
    { value: String(stats.components), label: t('home.spec.specComponents') },
    { value: String(stats.themes), label: t('home.spec.specThemes') },
    { value: '0KB', label: t('home.spec.specRuntime') },
    { value: 'W3C DTCG', label: t('home.spec.specTokens') },
  ];

  return (
    <section className="w-full border-b border-(--border-subtle) bg-(--bg-primary)">
      <div className="relative mx-auto w-full max-w-6xl border-x border-(--border-subtle) px-4 pb-10 pt-10 sm:px-8 sm:pb-14 sm:pt-14">
        <span aria-hidden="true" className="pointer-events-none absolute left-1 -top-2.5 select-none font-mono text-sm text-(--border-strong)">+</span>
        <span aria-hidden="true" className="pointer-events-none absolute right-1 -top-2.5 select-none font-mono text-sm text-(--border-strong)">+</span>

        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-8">
          {/* Left: statement + one action line + spec bar */}
          <div className="space-y-6 lg:col-span-5">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <p className="font-mono text-xs font-semibold tracking-widest text-(--text-muted)">
                ATOMSYSTEM v{stats.version} · {t('home.spec.meta')}
              </p>
              <span className="inline-flex items-center gap-2">
                <Switch
                  checked={xray}
                  onCheckedChange={onToggleXray}
                  aria-label={t('home.spec.xrayHint')}
                  data-testid="token-xray-toggle"
                />
                <span className="font-mono text-xs font-semibold text-(--text-secondary)">{t('home.spec.xray')}</span>
              </span>
            </div>

            <XRay on={xray} label="--atom-typography-4xl · <h1>">
              <h1 className="whitespace-pre-line break-keep text-4xl font-bold leading-[1.06] tracking-[-0.035em] text-(--text-primary) sm:text-6xl">
                {t('home.heroTitle')}
              </h1>
            </XRay>

            <p className="max-w-xl break-keep text-base leading-relaxed text-(--text-secondary) sm:text-lg">
              {t('home.heroSubtitle')}
            </p>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <XRay on={xray} label="<Button variant=primary>">
                <Link
                  href="/guide"
                  className="inline-flex items-center gap-2 bg-(--accent-primary) px-5 py-2.5 text-sm font-semibold text-(--atom-text-on-primary) no-underline transition-opacity hover:opacity-90"
                >
                  <span>{t('home.getStarted')}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </XRay>
              <CopyBar command="npx atomsystem init --mcp" testId="hero-init-command" className="min-w-0 flex-1" />
            </div>

            <dl className="grid grid-cols-4 divide-x divide-(--border-subtle) border-y border-(--border-subtle)">
              {specBar.map((spec) => (
                <div key={spec.label} className="px-2.5 py-3 first:pl-0">
                  <dd className="whitespace-nowrap font-mono text-sm font-bold tabular-nums text-(--text-primary) sm:text-base">{spec.value}</dd>
                  <dt className="mt-0.5 text-xs text-(--text-muted)">{spec.label}</dt>
                </div>
              ))}
            </dl>
          </div>

          {/* Right: interactive gateway console */}
          <XRay on={xray} label="--atom-bg-primary · --atom-space-6" className="lg:col-span-7">
            <div data-testid="gateway-console" className="border border-(--border-strong) bg-(--bg-primary)">
              <div className="flex flex-wrap items-center gap-2 border-b border-(--border-subtle) bg-(--bg-secondary) px-3 py-2">
                <span className="mr-1 font-mono text-xs font-semibold uppercase tracking-widest text-(--text-muted)">
                  {t('home.spec.consoleTitle')}
                </span>
                {prompts.map((prompt) => (
                  <Button
                    key={prompt.id}
                    type="button"
                    size="sm"
                    variant={scenario === prompt.id ? 'primary' : 'outline'}
                    aria-pressed={scenario === prompt.id}
                    onClick={() => setScenario(prompt.id)}
                    className="h-auto px-2.5 py-1 text-xs"
                  >
                    {prompt.label}
                  </Button>
                ))}
                <Button
                  type="button"
                  size="sm"
                  variant={scenario === 'video' ? 'primary' : 'ghost'}
                  aria-pressed={scenario === 'video'}
                  onClick={() => setScenario('video')}
                  className="ml-auto h-auto px-2.5 py-1 text-xs"
                >
                  {t('home.spec.videoTab')}
                </Button>
              </div>

              {scenario === 'video' ? (
                <figure className="m-0">
                  <video
                    className="block h-auto w-full max-w-full"
                    autoPlay
                    muted
                    loop
                    playsInline
                    poster="/video/usage-poster.png"
                    aria-label={t('home.usageVideoLabel')}
                  >
                    <source src="/video/usage.webm" type="video/webm" />
                    <source src="/video/usage.mp4" type="video/mp4" />
                  </video>
                  <figcaption className="border-t border-(--border-subtle) px-4 py-2.5 text-xs text-(--text-muted)">
                    {t('home.usageCaption')}
                  </figcaption>
                </figure>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2">
                  <div className="space-y-4 border-b border-(--border-subtle) p-4 sm:border-b-0 sm:border-r">
                    <div>
                      <p className="mb-1.5 font-mono text-xs font-semibold uppercase tracking-widest text-(--text-muted)">
                        {t('home.spec.toolCall')}
                      </p>
                      <pre className="whitespace-pre-wrap break-all font-mono text-xs leading-relaxed text-(--text-primary)">{toolCall[scenario]}</pre>
                    </div>
                    <div>
                      <p className="mb-1.5 font-mono text-xs font-semibold uppercase tracking-widest text-(--text-muted)">
                        {t('home.spec.ssot')}
                      </p>
                      <pre className="whitespace-pre-wrap break-all font-mono text-xs leading-relaxed text-(--text-secondary)">{ssot[scenario]}</pre>
                    </div>
                  </div>
                  <div className="p-4">
                    <p className="mb-3 font-mono text-xs font-semibold uppercase tracking-widest text-(--text-muted)">
                      {t('home.spec.output')}
                    </p>
                    {scenario === 'login' && (
                      <div className="space-y-3 border border-(--border-subtle) p-4">
                        <p className="text-sm font-bold text-(--text-primary)">{t('home.spec.loginTitle')}</p>
                        <Input type="email" label={t('home.spec.email')} placeholder="teammate@company.com" autoComplete="email" />
                        <Input type="password" label={t('home.spec.password')} placeholder="••••••••" autoComplete="current-password" />
                        <Checkbox label={t('home.spec.remember')} defaultChecked />
                        <Button type="button" variant="primary" className="w-full">{t('home.spec.submit')}</Button>
                      </div>
                    )}
                    {scenario === 'theme' && stripe && (
                      <div
                        className="space-y-3 border border-(--border-subtle) p-4"
                        style={{
                          backgroundColor: stripe.colors.bgPrimary,
                          color: stripe.colors.textPrimary,
                          ['--atom-color-primary' as string]: stripe.colors.primary,
                        } as React.CSSProperties}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-bold">{t('home.spec.themeApplied')}</p>
                          <Badge variant="primary">stripe</Badge>
                        </div>
                        <div className="flex gap-1.5" aria-hidden="true">
                          {[stripe.colors.primary, stripe.colors.bgSecondary, stripe.colors.textPrimary, stripe.colors.borderStrong].map((color) => (
                            <span key={color} className="h-6 flex-1 border border-(--border-subtle)" style={{ backgroundColor: color }} />
                          ))}
                        </div>
                        <Button type="button" variant="primary" className="w-full">{t('home.spec.submit')}</Button>
                        <p className="text-xs leading-relaxed opacity-80">{t('home.spec.themeNote')}</p>
                      </div>
                    )}
                    {scenario === 'audit' && (
                      <div className="space-y-3 border border-(--border-subtle) p-4">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-bold text-(--text-primary)">{t('home.spec.auditPass')}</p>
                          <Badge variant="success">PASS</Badge>
                        </div>
                        {[t('home.spec.auditNote')].map((line) => (
                          <p key={line} className="flex items-start gap-2 text-xs leading-relaxed text-(--text-secondary)">
                            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-(--atom-color-success)" aria-hidden="true" />
                            <span>{line}</span>
                          </p>
                        ))}
                        <code className="block border border-(--border-subtle) bg-(--bg-secondary) px-3 py-2 font-mono text-xs text-(--text-primary)">
                          atomsystem check → 0 errors
                        </code>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </XRay>
        </div>
      </div>
    </section>
  );
}
